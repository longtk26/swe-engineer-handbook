"""The coding interview mode (F08): plan a checked brief → phased turns with a shared editor and Run → debrief.

The brief (reference solution, hints, follow-ups, rubric) stays private: public() strips it from what the page
gets until the interview is over, and plan.md is written only then. Code runs through practice/dsa/runner.py.
"""

import hashlib
import json
import re
import threading
from datetime import datetime
from pathlib import Path

from . import brains, dsa, sessions
from . import coding_prompts as cp
from .config import CLI_HOME, INTERVIEWS, REPO, Settings

PLAN_TIMEOUT = 600
TURN_TIMEOUT = 240
BRIEF_ATTEMPTS = 3  # the first brief, then up to two fixes when the reference and the tests disagree
MAX_CODE = 12_000  # characters of code sent to the interviewer
ENDED = ("feedback", "feedback_failed", "done")


def _model(s: dict, settings: Settings) -> str:
    return settings.claude_model if s["brain"] == "claude" else (s.get("model") or settings.agy_model)


def _background(target, *args) -> None:
    threading.Thread(target=target, args=args, daemon=True).start()


def _elapsed(s: dict) -> int:
    if not s.get("started_at"):
        return 0
    end = datetime.fromisoformat(s["ended_at"]) if s.get("ended_at") else datetime.now()
    return max(0, int((end - datetime.fromisoformat(s["started_at"])).total_seconds()))


def mmss(seconds: int) -> str:
    return f"{seconds // 60}:{seconds % 60:02d}"


# ---- Setting up ----------------------------------------------------------------------------------


def choose(fields: dict) -> tuple[dict, str]:
    """Fills in the problem for a new session, and returns the fields and the session folder's name."""
    source, level = fields["problem_source"], fields["level"]
    if source == "studied":
        p, note = dsa.pick_studied(level)
        fields.update(problem=p["slug"], problem_note=note)
    elif source == "specific":
        p = dsa.find(fields.get("problem", ""))
        if p is None:
            raise ValueError("choose a problem from the list")
        fields["problem_note"] = "the problem you chose"
    else:
        fields.update(problem="", problem_note=f"an unseen {level} problem, written by the interviewer")
    p = dsa.find(fields["problem"]) if fields["problem"] else None
    fields["title"] = f"Coding: {p['title']}" if p else f"Coding: unseen {level} problem"
    return fields, f"coding-{fields['problem'] or 'unseen-' + level}"


def public(s: dict) -> dict:
    """What the page may see. Before the interview ends: no brief, no private notes, no final run."""
    if s.get("mode") != "coding" or s.get("state") in ENDED:
        return s
    out = {k: v for k, v in s.items() if k not in ("notes", "final_run", "brain_session", "code_sent")}
    if s.get("plan"):
        out["plan"] = {k: v for k, v in s["plan"].items() if k != "brief"}
    return out


# ---- Planning: the brief, checked against the tests ----------------------------------------------


class BriefRejected(Exception):
    pass


def _examples(spec: dict, n: int = 5) -> str:
    lines = []
    for i, c in enumerate(spec["cases"][:n], 1):
        want = c.get("expected_any") or c.get("expected")
        lines.append(f"case {i}: args {dsa.short(c.get('args'), 300)} → expected {dsa.short(want, 300)}")
    return "\n".join(lines)


def _reference(code: str, lang: str) -> str:
    """The brief's reference imports the TypeScript adapters by a placeholder name: point it at the real file."""
    return code.replace(f'"{cp.ADAPTERS_IMPORT}"', json.dumps(str(dsa.PRACTICE / "adapters.ts")))


def _new_problem(b: dict, sid: str) -> tuple[dict, Path]:
    """Turns a brief the interviewer wrote into a tests.json in the session folder, and the public problem."""
    cases = []
    for i, c in enumerate(b.get("cases", []), 1):
        try:
            args, expected = json.loads(c["args_json"]), json.loads(c["expected_json"])
        except (json.JSONDecodeError, KeyError, TypeError) as e:
            raise BriefRejected(f"case {i}: args_json and expected_json must be valid JSON ({e})") from None
        if not isinstance(args, list):
            raise BriefRejected(f"case {i}: args_json must be a JSON array of arguments")
        cases.append({"args": args, "expected": expected})
    if len(cases) < 6:
        raise BriefRejected(f"only {len(cases)} test cases: write 10 to 15")
    if not re.fullmatch(r"[a-z_][a-z0-9_]*", b.get("function", "")):
        raise BriefRejected("function must be a snake_case Python name")
    spec = {"function": b["function"], "compare": b.get("compare", "exact"), "signature": b["signature"]}
    adapters = [None if a == "none" else a for a in b.get("adapters", [])]
    if any(adapters):
        spec["adapters"] = adapters
    if b.get("result_adapter", "none") != "none":
        spec["result_adapter"] = b["result_adapter"]
    tests = INTERVIEWS / sid / "tests.json"
    tests.write_text(json.dumps({**spec, "cases": cases}, indent=1) + "\n")
    level = b.get("level", "Medium")
    problem = {
        "title": b["title"],
        "slug": "",
        "section": "",
        "level": level,
        "pattern": b.get("pattern", ""),
        "leetcode": "",
        "statement": dsa.statement_from_brief(b),
        "visible": max(1, min(len(b.get("examples", [])), len(cases))),
        "total": len(cases),
        "tests": str(tests.relative_to(REPO)) if tests.is_relative_to(REPO) else str(tests),
        "spec": spec,
    }
    return problem, tests


def _check(reference: str, lang: str, tests: Path, total: int) -> str:
    """'' when the reference passes every case; otherwise what went wrong, for the retry prompt."""
    if not reference.strip():
        raise BriefRejected("the reference solution is empty")
    r = dsa.run(_reference(reference, lang), lang, tests, seconds=10)
    if r.get("passed") and r.get("judged") == total:
        return ""
    return f"{dsa.summary(r)}\n{dsa.details(r, limit=5)}".strip()


def plan(sid: str, settings: Settings) -> None:
    """Runs in the background; the page polls until state is ready or plan_failed."""
    s = sessions.load(sid)
    lang, level, pages = s["lang"], s["level"], dsa.pages()
    known = dsa.find(s["problem"]) if s.get("problem") else None
    try:
        if known and known["has_tests"]:
            problem = dsa.load_known(known)
            spec = json.loads((REPO / problem["tests"]).read_text())
            prompt, schema = cp.brief_known(problem, _examples(spec), lang, level, pages), cp.BRIEF_SCHEMA
        else:
            if known:
                source = (f'The LeetCode problem "{known["title"]}" ({known["leetcode"]}), {known["level"]}, NeetCode '
                          f'pattern: {known["pattern"]}. Keep its idea and its difficulty; write the statement, examples '
                          "and cases new.")
            else:
                studied = sorted({Path(p["path"]).parent.name for p in pages})
                source = (f"An unseen {level} problem: not from the NeetCode 150, but the kind real interviews ask at "
                          f"this level, solvable in about 20 minutes of coding. Prefer a topic from what the candidate "
                          f"has studied: {', '.join(studied) or 'arrays and hashing'}.")
            avoid = [p["title"] for p in dsa.problems()] if not known else []
            prompt, schema, problem = cp.brief_new(source, lang, level, pages, avoid), cp.NEW_BRIEF_SCHEMA, None
        reply = brains.ask(s["brain"], prompt, cwd=CLI_HOME, model=_model(s, settings), schema=schema,
                           timeout=PLAN_TIMEOUT)
        for attempt in range(1, BRIEF_ATTEMPTS + 1):
            brief = reply.data or {}
            try:
                if schema is cp.NEW_BRIEF_SCHEMA:
                    problem, tests = _new_problem(brief, sid)
                else:
                    tests = REPO / problem["tests"]
                problem_text = _check(brief.get("reference", ""), lang, tests, problem["total"])
            except BriefRejected as e:
                problem_text = str(e)
            if not problem_text:
                break
            if attempt == BRIEF_ATTEMPTS:
                raise brains.BrainError(f"the brief still failed its check after {attempt} tries: {problem_text[:400]}")
            reply = brains.ask(s["brain"], cp.brief_retry(problem_text), cwd=CLI_HOME, model=_model(s, settings),
                               session=reply.session, schema=schema, timeout=PLAN_TIMEOUT)
    except Exception as e:  # a background thread: any failure must reach the page, not leave it planning forever
        with sessions.update(sid) as s:
            s["state"], s["error"] = "plan_failed", str(e) or type(e).__name__
        return
    brief["reference"] = _reference(brief["reference"], lang)
    brief["pages"] = [p for p in brief.get("pages", []) if any(p == x["path"] for x in pages)]
    with sessions.update(sid) as s:
        s["plan"] = {
            "problem": problem,
            "brief": brief,
            "phases": dsa.phase_plan(int(s["minutes"])),
            "checked": {"cases": problem["total"], "attempts": attempt},
        }
        s["title"] = f"Coding: {problem['title']}"
        s["code"] = dsa.stub(problem["spec"], lang)
        s["state"], s["error"] = "ready", ""


def replan(sid: str, settings: Settings) -> None:
    with sessions.update(sid) as s:
        if s["state"] not in ("ready", "plan_failed"):
            raise ValueError("the interview has already started")
        s["state"], s["error"], s["plan"] = "planning", "", None
    _background(plan, sid, settings)


# ---- The interview -------------------------------------------------------------------------------

_busy: dict[str, threading.Lock] = {}
_busy_guard = threading.Lock()


def _turn_lock(sid: str) -> threading.Lock:
    with _busy_guard:
        return _busy.setdefault(sid, threading.Lock())


def _numbered(code: str) -> str:
    code = code if len(code) <= MAX_CODE else code[:MAX_CODE] + "\n… (cut)"
    return "\n".join(f"{i:>3} | {line}" for i, line in enumerate(code.splitlines(), 1)) or "(empty)"


def _digest(code: str) -> str:
    return hashlib.sha1(code.encode()).hexdigest()


def _phase(s: dict) -> dict:
    return next(p for p in s["plan"]["phases"] if p["id"] == s["phase"])


def _clock(s: dict) -> str:
    used = _elapsed(s)
    since = next((e["at"] for e in reversed(s["phase_log"]) if e["phase"] == s["phase"]), 0)
    ph = _phase(s)
    return (f"Time: {mmss(used)} of {s['minutes']}:00 used. Phase: {ph['id']} ({ph['label']}), planned {ph['minutes']} "
            f"min, {mmss(used - since)} so far.")


def _ask(s: dict, settings: Settings, prompt: str) -> dict:
    first = s.get("brain_session") is None
    reply = brains.ask(
        s["brain"],
        prompt,
        cwd=CLI_HOME,
        model=_model(s, settings),
        system=cp.interviewer_system(s["lang"], int(s["minutes"]), bool(s.get("hints")))
        if (first or s["brain"] == "claude") else None,
        session=s.get("brain_session"),
        schema=cp.TURN_SCHEMA,
        timeout=TURN_TIMEOUT,
    )
    data = reply.data or {}
    data["session"] = reply.session or s.get("brain_session")
    return data


def start(sid: str, settings: Settings) -> dict:
    s = sessions.load(sid)
    if s["state"] == "interviewing":
        last = next((t["text"] for t in reversed(s["turns"]) if t["role"] == "interviewer"), "")
        return {"say": last, "action": "reply", "phase": s["phase"], "state": s["state"]}
    if s["state"] != "ready":
        raise ValueError(f"can't start an interview in state {s['state']}")
    lock = _turn_lock(sid)
    if not lock.acquire(blocking=False):
        raise ValueError("the interviewer is still answering")
    try:
        p, brief = s["plan"]["problem"], s["plan"]["brief"]
        data = _ask(s, settings, cp.turn_start(p, brief, s["lang"], int(s["minutes"]), s["plan"]["phases"], s["code"]))
        if not str(data.get("say", "")).strip():
            raise brains.BrainError("the interviewer returned nothing to say")
        with sessions.update(sid) as s:
            s.update(state="interviewing", started_at=sessions.now(), phase="clarify", brain_session=data["session"],
                     phase_log=[{"phase": "clarify", "at": 0}], runs=[], hints_given=[], notes=[],
                     code_sent=_digest(s["code"]), last_turn_at=0)
            s["turns"].append({"role": "interviewer", "text": data["say"], "at": 0, "phase": "clarify",
                               "event": "start"})
        return {"say": data["say"], "action": "reply", "phase": "clarify", "state": "interviewing"}
    finally:
        lock.release()


def save_code(sid: str, code: str) -> None:
    with sessions.update(sid) as s:
        if s["state"] in ("ready", "interviewing"):
            s["code"] = code


def turn(sid: str, event: str, said: str, code: str | None, quiet: int, settings: Settings) -> dict:
    if event not in cp.EVENTS:
        raise ValueError(f"unknown event {event!r}")
    lock = _turn_lock(sid)
    if not lock.acquire(blocking=False):
        raise ValueError("the interviewer is still answering")
    try:
        with sessions.update(sid) as s:
            if s["state"] != "interviewing":
                raise ValueError(f"no interview in progress (state {s['state']})")
            if code is not None:
                s["code"] = code
            said = said.strip()
            said_at, said_phase = _elapsed(s), s["phase"]
            snapshot = json.loads(json.dumps(s))
        s = snapshot
        new_code = None if _digest(s["code"]) == s.get("code_sent") else _numbered(s["code"])
        runs = [r for r in s["runs"] if r.get("new", True)]
        run_text = "; ".join(f"{r['kind']} run at {mmss(r['at'])}: {r['summary']}" + (f"\n{r['details']}" if r.get("details") else "")
                             for r in runs[-2:])
        prompt = cp.turn(event, said, new_code, run_text, _clock(s), _phase(s), len(s["hints_given"]),
                         bool(s.get("hints")), quiet)
        data = _ask(s, settings, prompt)
        action, say = data.get("action", "listen"), str(data.get("say", "")).strip()
        if action != "listen" and not say:
            action = "listen"
        if action == "hint" and not s.get("hints"):
            action = "reply"
        order = dsa.PHASE_IDS
        with sessions.update(sid) as s:
            at = _elapsed(s)
            s["brain_session"] = data["session"]
            if said or event == "hint":  # recorded only now, so a failed turn can be sent again without a duplicate
                s["turns"].append({"role": "candidate", "text": said or "(asks for a hint)", "at": said_at,
                                   "phase": said_phase, "event": event})
            s["code_sent"], s["last_turn_at"] = _digest(s["code"]), at
            for r in s["runs"]:
                r["new"] = False
            new_phase = data.get("phase") if data.get("phase") in order else s["phase"]
            if order.index(new_phase) > order.index(s["phase"]):
                s["phase"] = new_phase
                s["phase_log"].append({"phase": new_phase, "at": at})
            if data.get("note", "").strip():
                s["notes"].append({"at": at, "phase": s["phase"], "note": data["note"].strip()})
            if action == "hint":
                s["hints_given"].append({"at": at, "text": say})
            if say:
                s["turns"].append({"role": "interviewer", "text": say, "at": at, "phase": s["phase"],
                                   "event": event, "action": action})
            if action == "end":
                s["state"], s["ended_at"] = "feedback", sessions.now()
            phase, state = s["phase"], s["state"]
        if action == "end":
            _background(make_feedback, sid, settings)
        return {"action": action, "say": say, "phase": phase, "state": state}
    finally:
        lock.release()


def run(sid: str, code: str, own_input: str) -> dict:
    with sessions.update(sid) as s:
        if s["state"] != "interviewing":
            raise ValueError(f"no interview in progress (state {s['state']})")
        s["code"] = code
        problem, lang = s["plan"]["problem"], s["lang"]
    if own_input.strip():
        try:
            args = json.loads(own_input)
        except json.JSONDecodeError as e:
            raise ValueError(f"your input must be a JSON list of arguments, e.g. [[1, 2, 3], 5] ({e.msg})") from None
        if not isinstance(args, list):
            raise ValueError("your input must be a JSON list of arguments, e.g. [[1, 2, 3], 5]")
        r = dsa.run_own(code, lang, problem["spec"], args)
        kind = "own input"
    else:
        r = dsa.run(code, lang, REPO / problem["tests"], cases=list(range(problem["visible"])))
        kind = "examples"
    with sessions.update(sid) as s:
        entry = {"at": _elapsed(s), "kind": kind, "summary": dsa.summary(r), "details": dsa.details(r), "new": True}
        if kind == "own input":
            entry["input"] = own_input.strip()
        s["runs"].append(entry)
    return r


def finish(sid: str, settings: Settings) -> None:
    """The candidate ends the interview, or asks for the feedback again."""
    with sessions.update(sid) as s:
        if s["state"] not in ("interviewing", "feedback_failed", "done"):
            raise ValueError("start the interview first")
        if not s.get("ended_at"):
            s["ended_at"] = sessions.now()
        s["state"], s["error"] = "feedback", ""
    _background(make_feedback, sid, settings)


# ---- The debrief ---------------------------------------------------------------------------------


def phase_times(s: dict) -> list[dict]:
    log, end = s.get("phase_log", []), _elapsed(s)
    out = []
    for p in s["plan"]["phases"]:
        spent = 0
        for i, e in enumerate(log):
            if e["phase"] == p["id"]:
                spent += (log[i + 1]["at"] if i + 1 < len(log) else end) - e["at"]
        out.append({"id": p["id"], "label": p["label"], "planned": p["minutes"] * 60, "spent": spent})
    return out


def _next_options(s: dict) -> str:
    me = s["plan"]["problem"]
    words = {w for w in re.findall(r"[a-z]+", me.get("pattern", "").lower()) if len(w) > 3}
    rows = [p for p in dsa.problems() if p["slug"] != me.get("slug")]
    rows.sort(key=lambda p: (p["section"] != me.get("section"),
                             not words & set(re.findall(r"[a-z]+", p["pattern"].lower())), p["section"]))
    return "\n".join(f"- {p['slug']} | {p['title']} | {p['level']} | {p['pattern']} | {p['status']}" for p in rows[:30])


def make_feedback(sid: str, settings: Settings) -> None:
    s = sessions.load(sid)
    problem, brief, lang = s["plan"]["problem"], s["plan"]["brief"], s["lang"]
    final = dsa.run(s.get("code", ""), lang, REPO / problem["tests"])
    final_run = {"ok": final.get("ok", 0), "judged": final.get("judged", 0), "passed": bool(final.get("passed")),
                 "summary": dsa.summary(final), "details": dsa.details(final)}
    times = phase_times(s)
    facts = [f"Length: {s['minutes']} min planned, {mmss(_elapsed(s))} used."]
    facts += [f"- {t['label']}: {mmss(t['spent'])} (planned {mmss(t['planned'])})" for t in times]
    facts.append(f"Hints given: {len(s.get('hints_given', []))} ({'allowed' if s.get('hints') else 'off'})")
    facts += [f"- at {mmss(h['at'])}: {h['text']}" for h in s.get("hints_given", [])]
    facts.append(f"Runs: {len(s.get('runs', []))}")
    facts += [f"- at {mmss(r['at'])}, {r['kind']}: {r['summary']}" for r in s.get("runs", [])]
    facts.append(f"Final code against all {final_run['judged']} test cases (the hidden ones included): {final_run['summary']}")
    if final_run["details"]:
        facts.append(final_run["details"])
    transcript = "\n".join(
        f"[{mmss(t['at'])} · {t['phase']}] {'Interviewer' if t['role'] == 'interviewer' else 'Candidate'}: {t['text']}"
        for t in s["turns"]
    )
    notes = "\n".join(f"[{mmss(n['at'])} · {n['phase']}] {n['note']}" for n in s.get("notes", []))
    pages = dsa.pages()
    try:
        reply = brains.ask(
            s["brain"],
            cp.feedback(problem, brief, lang, transcript, notes, "\n".join(facts), _numbered(s.get("code", "")), pages,
                        _next_options(s)),
            cwd=CLI_HOME,
            model=_model(s, settings),
            schema=cp.FEEDBACK_SCHEMA,
            timeout=PLAN_TIMEOUT,
        )
    except brains.BrainError as e:
        with sessions.update(sid) as s:
            s["state"], s["error"], s["final_run"] = "feedback_failed", str(e), final_run
        return
    f = reply.data or {}
    slugs = {p["slug"] for p in dsa.problems()}
    f["review_pages"] = [p for p in f.get("review_pages", []) if any(p == x["path"] for x in pages)]
    f["next_problems"] = [p for p in f.get("next_problems", []) if p in slugs]
    order = {k: i for i, k in enumerate(cp.SKILLS)}
    f["skills"] = sorted(f.get("skills", []), key=lambda x: order.get(x.get("skill"), 9))
    with sessions.update(sid) as s:
        s["feedback"], s["final_run"], s["phase_times"] = f, final_run, times
        s["state"], s["error"] = "done", ""
