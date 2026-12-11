"""The explain drill (F08): hear a problem → think one minute → explain it out loud in two → follow-ups → scores.

No code is written. The brief (pattern, approach, follow-ups, rubric, the "say it like this" script) stays private:
public() strips it from what the page gets until the drill is over, and plan.md is written only then. The app
reads the problem aloud itself and runs the think and explain timers; the interviewer is asked only after the
explanation, for the follow-ups, and at most two of them.
"""

import json
import random

from . import brains, dsa, sessions
from . import drill_prompts as dp
from .config import CLI_HOME, INTERVIEWS, Settings
from .rounds import ENDED, background, elapsed, mmss, model_for, turn_lock

PLAN_TIMEOUT = 600
TURN_TIMEOUT = 240
MAX_FOLLOW_UPS = 2
PHASES = [
    {"id": "think", "label": "Think", "minutes": 1},
    {"id": "explain", "label": "Explain", "minutes": 2},
    {"id": "follow_up", "label": "Follow-ups", "minutes": 3},
]
EVENTS = ("explain_start", "explain", "speech")


# ---- Setting up ----------------------------------------------------------------------------------


def _pick_solved(level: str) -> tuple[dict, str]:
    """A solved problem, to keep it fresh; until one is solved, any problem from a section whose pages are written."""
    all_ = dsa.problems()
    pool = [p for p in all_ if p["status"].startswith("✅")]
    note = "a problem you've solved, to keep it fresh"
    if not pool:
        written = {p["path"].split("/")[2] for p in dsa.pages()}
        pool = [p for p in all_ if p["section"] in written]
        note = "nothing is solved yet, so a problem from a section whose pages are written"
    if not pool:
        raise ValueError("no problem to drill yet: choose Unseen or A specific problem")
    at_level = [p for p in pool if p["level"].lower() == level]
    if pool and not at_level:
        note += f" (none at {level} level, so another level)"
    return random.choice(at_level or pool), note


def choose(fields: dict) -> tuple[dict, str]:
    """Fills in the problem for a new drill; returns the fields and the session folder's name."""
    source, level = fields["problem_source"], fields["level"]
    if level not in dsa.LEVELS:
        raise ValueError("level must be easy, medium or hard")
    if source == "specific":
        p = dsa.find(fields.get("problem", ""))
        if p is None:
            raise ValueError("choose a problem from the list")
        note = "the problem you chose"
    elif source == "unseen":
        p, note = None, f"an unseen {level} problem outside the NeetCode 150, written by the interviewer"
    else:
        p, note = _pick_solved(level)
    fields.update(problem=p["slug"] if p else "", problem_note=note, minutes=sum(x["minutes"] for x in PHASES))
    fields["title"] = f"Drill: {p['title']}" if p else f"Drill: unseen {level} problem"
    return fields, f"drill-{fields['problem'] or 'unseen-' + level}"


def public(s: dict) -> dict:
    """What the page may see. Before the drill ends: no brief, no private notes; the problem only once it's read."""
    if s.get("state") in ENDED:
        return s
    out = {k: v for k, v in s.items() if k not in ("notes", "brain_session")}
    if s.get("plan"):
        plan = {k: v for k, v in s["plan"].items() if k != "brief"}
        if s.get("state") != "interviewing":
            plan.pop("problem", None)
        out["plan"] = plan
    return out


# ---- Planning ------------------------------------------------------------------------------------


def _done_unseen() -> list[str]:
    """Titles of earlier unseen drills, so the interviewer doesn't repeat one."""
    seen = []
    for f in INTERVIEWS.glob("*-drill-unseen-*/session.json"):
        try:
            title = ((json.loads(f.read_text()).get("plan") or {}).get("brief") or {}).get("title")
        except (json.JSONDecodeError, OSError):
            continue
        if title:
            seen.append(title)
    return seen


def _source(s: dict) -> str:
    known = dsa.find(s["problem"]) if s.get("problem") else None
    if known and known["has_tests"]:
        statement = dsa.load_known(known)["statement"]
        return (f'"{known["title"]}" ({known["leetcode"]}), {known["level"]}, pattern: {known["pattern"]}. The '
                f"candidate's own restatement of it, to read aloud in shorter spoken form:\n\n{statement}")
    if known:
        return (f'The LeetCode problem "{known["title"]}" ({known["leetcode"]}), {known["level"]}, pattern: '
                f'{known["pattern"]}. Restate it in your own words.')
    avoid = [p["title"] for p in dsa.problems()] + _done_unseen()
    return (f"Write a new {s['level']} problem, the kind asked in real interviews, that a well-known pattern solves "
            f"(two pointers, sliding window, a stack, binary search, a heap, BFS or DFS, backtracking, dynamic "
            f"programming, and so on). The candidate hasn't seen it, so the drill tests whether they spot the pattern. "
            f"Not one of these: {'; '.join(avoid)}.")


def plan(sid: str, settings: Settings) -> None:
    """Runs in the background; the page polls until state is ready or plan_failed."""
    s = sessions.load(sid)
    pages = dsa.pages()
    try:
        reply = brains.ask(
            s["brain"],
            dp.brief(_source(s), s["level"], pages),
            cwd=CLI_HOME,
            model=model_for(s, settings),
            schema=dp.BRIEF_SCHEMA,
            timeout=PLAN_TIMEOUT,
        )
        brief = reply.data or {}
        if not str(brief.get("spoken", "")).strip() or len(brief.get("follow_ups", [])) < 1:
            raise brains.BrainError("the brief has no problem to read or no follow-ups")
    except Exception as e:  # a background thread: any failure must reach the page, not leave it planning forever
        with sessions.update(sid) as s:
            s["state"], s["error"] = "plan_failed", str(e) or type(e).__name__
        return
    brief["pages"] = [p for p in brief.get("pages", []) if any(p == x["path"] for x in pages)]
    with sessions.update(sid) as s:
        s["plan"] = {"brief": brief, "phases": PHASES, "problem": {"title": brief["title"], "spoken": brief["spoken"]}}
        s["state"], s["error"] = "ready", ""


def replan(sid: str, settings: Settings) -> None:
    with sessions.update(sid) as s:
        if s["state"] not in ("ready", "plan_failed"):
            raise ValueError("the drill has already started")
        s["state"], s["error"], s["plan"] = "planning", "", None
    background(plan, sid, settings)


# ---- The drill -----------------------------------------------------------------------------------


def start(sid: str, settings: Settings) -> dict:
    """The app reads the problem itself: no interviewer call until the explanation is in."""
    with sessions.update(sid) as s:
        if s["state"] == "interviewing":
            last = next((t["text"] for t in reversed(s["turns"]) if t["role"] == "interviewer"), "")
            return {"say": last, "action": "reply", "phase": s["phase"], "state": s["state"]}
        if s["state"] != "ready":
            raise ValueError(f"can't start a drill in state {s['state']}")
        say = (f"Hi, I'm Alex. Here's your problem. {s['plan']['brief']['spoken']} Take a minute to think, then explain "
               f"your approach and its complexity in about two minutes.")
        s.update(state="interviewing", started_at=sessions.now(), phase="think", phase_log=[{"phase": "think", "at": 0}],
                 notes=[], asked=0)
        s["turns"].append({"role": "interviewer", "text": say, "at": 0, "phase": "think", "event": "start"})
    return {"say": say, "action": "reply", "phase": "think", "state": "interviewing"}


def _ask(s: dict, settings: Settings, prompt: str) -> dict:
    first = s.get("brain_session") is None
    reply = brains.ask(
        s["brain"],
        prompt,
        cwd=CLI_HOME,
        model=model_for(s, settings),
        system=dp.interviewer_system() if (first or s["brain"] == "claude") else None,
        session=s.get("brain_session"),
        schema=dp.TURN_SCHEMA,
        timeout=TURN_TIMEOUT,
    )
    data = reply.data or {}
    data["session"] = reply.session or s.get("brain_session")
    return data


def _move(s: dict, phase: str, at: int) -> None:
    if s["phase"] != phase:
        s["phase"] = phase
        s["phase_log"].append({"phase": phase, "at": at})


def turn(sid: str, event: str, said: str, settings: Settings) -> dict:
    if event not in EVENTS:
        raise ValueError(f"unknown event {event!r}")
    if event == "explain_start":  # the think minute is over: only the clock moves
        with sessions.update(sid) as s:
            if s["state"] != "interviewing":
                raise ValueError(f"no drill in progress (state {s['state']})")
            if s["phase"] == "think":
                _move(s, "explain", elapsed(s))
            return {"action": "listen", "say": "", "phase": s["phase"], "state": s["state"]}
    lock = turn_lock(sid)
    if not lock.acquire(blocking=False):
        raise ValueError("the interviewer is still answering")
    try:
        with sessions.update(sid) as s:
            if s["state"] != "interviewing":
                raise ValueError(f"no drill in progress (state {s['state']})")
            if event == "explain" and s["phase"] == "follow_up":
                raise ValueError("the explanation is already in")
            if event == "speech" and s["phase"] != "follow_up":
                raise ValueError("explain your approach first")
            said, said_at = said.strip(), elapsed(s)
            if event == "explain" and s["phase"] == "think":
                _move(s, "explain", said_at)
            said_phase = s["phase"]
            snapshot = json.loads(json.dumps(s))
        s = snapshot
        b = s["plan"]["brief"]
        if event == "explain":
            began = next(e["at"] for e in s["phase_log"] if e["phase"] == "explain")
            data = _ask(s, settings, dp.turn_explained(b, said, began, said_at - began))
            action = "reply"
        else:
            last = s["asked"] >= MAX_FOLLOW_UPS
            data = _ask(s, settings, dp.turn_answer(said, last))
            action = "end" if last or data.get("action") == "end" else "reply"
        say = str(data.get("say", "")).strip()
        if action == "reply" and not say:
            raise brains.BrainError("the interviewer returned nothing to say")
        with sessions.update(sid) as s:
            at = elapsed(s)
            s["brain_session"] = data["session"]
            if said or event == "explain":  # recorded only now, so a failed turn can be sent again
                s["turns"].append({"role": "candidate", "text": said, "at": said_at, "phase": said_phase, "event": event})
            if event == "explain":
                s["explanation"] = said
            _move(s, "follow_up", at)
            if str(data.get("note", "")).strip():
                s["notes"].append({"at": at, "phase": s["phase"], "note": data["note"].strip()})
            if say:
                s["turns"].append({"role": "interviewer", "text": say, "at": at, "phase": s["phase"], "event": event,
                                   "action": action})
            if action == "reply":
                s["asked"] += 1
            else:
                s["state"], s["ended_at"] = "feedback", sessions.now()
            phase, state = s["phase"], s["state"]
        if action == "end":
            background(make_feedback, sid, settings)
        return {"action": action, "say": say, "phase": phase, "state": state}
    finally:
        lock.release()


def finish(sid: str, settings: Settings) -> None:
    """The candidate ends the drill, or asks for the feedback again."""
    with sessions.update(sid) as s:
        if s["state"] not in ("interviewing", "feedback_failed", "done"):
            raise ValueError("start the drill first")
        if not s.get("ended_at"):
            s["ended_at"] = sessions.now()
        s["state"], s["error"] = "feedback", ""
    background(make_feedback, sid, settings)


# ---- The scores ----------------------------------------------------------------------------------


def _facts(s: dict) -> str:
    log = {e["phase"]: e["at"] for e in s.get("phase_log", [])}
    explain_at = log.get("explain")
    said = next((t for t in s["turns"] if t["role"] == "candidate" and t.get("event") == "explain"), None)
    lines = [f"Level: {s['level']}. Problem: {s['problem_note']}."]
    if explain_at is None:
        lines.append("The candidate ended the drill before explaining.")
    else:
        lines.append(f"Thinking: {explain_at} s of 60 allowed.")
        if said:
            words = len(said["text"].split())
            lines.append(f"Explanation: {said['at'] - explain_at} s of 120 allowed, {words} words.")
    lines.append(f"Follow-ups asked: {s.get('asked', 0)}. Whole drill: {mmss(elapsed(s))}.")
    return "\n".join(lines)


def make_feedback(sid: str, settings: Settings) -> None:
    s = sessions.load(sid)
    transcript = "\n".join(
        f"[{mmss(t['at'])} · {t['phase']}] {'Interviewer' if t['role'] == 'interviewer' else 'Candidate'}: {t['text']}"
        for t in s["turns"]
    )
    notes = "\n".join(f"[{mmss(n['at'])}] {n['note']}" for n in s.get("notes", []))
    pages = dsa.pages()
    slugs = [p["slug"] for p in dsa.problems() if p["slug"] != s.get("problem")]
    try:
        reply = brains.ask(
            s["brain"],
            dp.feedback(s["plan"]["brief"], _facts(s), transcript, notes, pages, slugs),
            cwd=CLI_HOME,
            model=model_for(s, settings),
            schema=dp.FEEDBACK_SCHEMA,
            timeout=PLAN_TIMEOUT,
        )
    except brains.BrainError as e:
        with sessions.update(sid) as s:
            s["state"], s["error"] = "feedback_failed", str(e)
        return
    f = reply.data or {}
    f["review_pages"] = [p for p in f.get("review_pages", []) if any(p == x["path"] for x in pages)]
    f["next_problems"] = [p for p in f.get("next_problems", []) if p in slugs]
    order = {k: i for i, k in enumerate(dp.AREAS)}
    f["areas"] = sorted(f.get("areas", []), key=lambda x: order.get(x.get("area"), 9))
    with sessions.update(sid) as s:
        s["feedback"], s["state"], s["error"] = f, "done", ""
