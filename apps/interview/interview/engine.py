"""The interview flow: plan → (draft missing pages) → question turns → feedback."""

import threading
from urllib.parse import urlparse

from . import brains, handbook, prompts, sessions
from .config import CLI_HOME, REPO, Settings

INTERVIEW_TIMEOUT = 240
PLAN_TIMEOUT = 600
DRAFT_TIMEOUT = 1800


def _model(s: dict, settings: Settings) -> str:
    """claude is pinned to CLAUDE_MODEL; agy uses the interview's model, else AGY_MODEL, else agy's default."""
    if s["brain"] == "claude":
        return settings.claude_model
    return s.get("model") or settings.agy_model


def _background(target, *args) -> None:
    threading.Thread(target=target, args=args, daemon=True).start()


def _references(paths: list[str], per_page: int = 2500, max_pages: int = 2) -> str:
    parts = []
    for p in paths:
        if len(parts) == max_pages:
            break
        text = handbook.page_reference(p, per_page)
        if text:
            parts.append(f"[{p}]\n{text}")
    return "\n\n".join(parts)


# ---- Import a job posting ------------------------------------------------------------------------

NO_FETCH_HOSTS = ("linkedin.com",)  # their terms forbid automated access: paste the text instead


def extract(url: str, text: str, brain: str, model: str, settings: Settings) -> dict:
    """Role, company and job description from a posting's URL or pasted text, plus a company briefing."""
    url, text = url.strip(), text.strip()
    host = (urlparse(url).hostname or "") if url else ""
    blocked = any(host == h or host.endswith("." + h) for h in NO_FETCH_HOSTS)
    if url and not url.startswith(("http://", "https://")):
        raise ValueError("the link must start with http:// or https://")
    if blocked and not text:
        raise ValueError(
            "LinkedIn doesn't allow automated access, so the app won't open LinkedIn links. "
            "Open the job yourself, select all (Ctrl+A), copy, and paste the text here."
        )
    if not url and not text:
        raise ValueError("give a link or paste the job posting")
    reply = brains.ask(
        brain,
        prompts.extract(url, text, fetch_url=bool(url) and not blocked),
        cwd=CLI_HOME,
        model=settings.claude_model if brain == "claude" else (model or settings.agy_model),
        schema=prompts.EXTRACT_SCHEMA,
        tools="web",
        timeout=PLAN_TIMEOUT,
    )
    d = reply.data or {}
    if not str(d.get("job_description", "")).strip():
        raise brains.BrainError("no job description found: paste the posting's text instead")
    interests = "\n".join(f"- {x}" for x in d.get("interests", []))
    sources = "\n".join(f"- {x}" for x in d.get("sources", []))
    company = d.get("company", "").strip()
    if interests:
        company += f"\n\nWhat to show interest in:\n{interests}"
    if sources:
        company += f"\n\nSources:\n{sources}"
    return {
        "title": d.get("title", ""),
        "company_name": d.get("company_name", ""),
        "company": company,
        "job_description": d["job_description"].strip(),
        "source_url": url,
    }


# ---- Plan -----------------------------------------------------------------------------------------


def plan(sid: str, settings: Settings) -> None:
    """Runs in the background; the page polls the session until state is ready or plan_failed."""
    s = sessions.load(sid)
    n = int(s.get("num_questions") or 8)
    if s["mode"] == "job":
        prompt = prompts.plan_job(
            s.get("title", ""), s.get("company", ""), s["job_description"], n, handbook.index_text(), handbook.roadmap_text()
        )
    elif not s.get("focus"):  # only a focus typed: the planner picks the pages from the whole handbook
        prompt = prompts.plan_focus(s["title"], n, handbook.index_text(), handbook.roadmap_text())
    else:
        refs ="\n\n".join(f"### {p}\n{handbook.page_reference(p, 3500)}" for p in s.get("focus", []))
        prompt = prompts.plan_handbook(s.get("title", ""), n, refs)
    try:
        reply = brains.ask(
            s["brain"], prompt, cwd=CLI_HOME, model=_model(s, settings), schema=prompts.PLAN_SCHEMA, timeout=PLAN_TIMEOUT
        )
        result = reply.data or {}
        if not result.get("questions"):
            raise brains.BrainError("the plan has no questions")
    except brains.BrainError as e:
        with sessions.update(sid) as s:
            s["state"], s["error"] = "plan_failed", str(e)
        return
    for g in result.get("gaps", []):
        g["status"] = "drafted" if handbook.exists(g["path"]) else "suggested"
    with sessions.update(sid) as s:
        s["plan"], s["state"], s["error"] = result, "ready", ""


def replan(sid: str, settings: Settings) -> None:
    with sessions.update(sid) as s:
        if s["state"] not in ("ready", "plan_failed"):
            raise ValueError("the interview has already started")
        s["state"], s["error"], s["plan"] = "planning", "", None
    _background(plan, sid, settings)


# ---- Knowledge gaps -------------------------------------------------------------------------------


# One draft at a time: drafts edit shared files (the track README's tables and progress line), and two
# drafts running together would each count statuses from what they saw. The others wait as "queued".
_draft_lock = threading.Lock()


def draft_gap(sid: str, i: int, settings: Settings) -> None:
    with sessions.update(sid) as s:
        gap = s["plan"]["gaps"][i]
        if gap.get("status") in ("queued", "drafting"):
            return
        gap["status"], gap["error"] = "queued", ""
    _background(_draft, sid, i, settings)


def _draft(sid: str, i: int, settings: Settings) -> None:
    with _draft_lock:
        with sessions.update(sid) as s:
            if s["plan"]["gaps"][i].get("status") != "queued":  # skipped while waiting
                return
            s["plan"]["gaps"][i]["status"] = "drafting"
        _draft_now(sid, i, settings)


def recover_interrupted() -> None:
    """At startup: plans, feedback and drafts that were running when the server stopped will never finish."""
    for item in sessions.list_all():
        s = sessions.load(item["id"])
        if s.get("state") in ("planning", "feedback"):
            with sessions.update(s["id"]) as s:
                failed = "plan_failed" if s["state"] == "planning" else "feedback_failed"
                s["state"], s["error"] = failed, "interrupted: the server stopped; try again"
        gaps = (s.get("plan") or {}).get("gaps", [])
        if any(g.get("status") in ("queued", "drafting") for g in gaps):
            with sessions.update(s["id"]) as s:
                for g in s["plan"]["gaps"]:
                    if g.get("status") in ("queued", "drafting"):
                        g.update(status="failed", error="interrupted: the server stopped; check git status, then draft again")


def _draft_now(sid: str, i: int, settings: Settings) -> None:
    s = sessions.load(sid)
    gap = s["plan"]["gaps"][i]
    try:
        reply = brains.ask(
            s["brain"],
            prompts.draft_page(gap, s.get("title", ""), s.get("company_name", "")),
            cwd=REPO,
            model=_model(s, settings),
            schema=prompts.DRAFT_SCHEMA,
            tools="edit",
            timeout=DRAFT_TIMEOUT,
        )
        path = (reply.data or {}).get("path") or gap["path"]
        if not handbook.exists(path):
            raise brains.BrainError(f"no page was written at {path}")
    except brains.BrainError as e:
        with sessions.update(sid) as s:
            s["plan"]["gaps"][i].update(status="failed", error=str(e))
        return
    with sessions.update(sid) as s:
        g = s["plan"]["gaps"][i]
        old = g["path"]
        g.update(status="drafted", path=path, summary=(reply.data or {}).get("summary", ""))
        for q in s["plan"]["questions"]:  # questions on this topic now use the new page as their reference
            q["pages"] = [path if p == old else p for p in q.get("pages", [])]


def skip_gap(sid: str, i: int) -> None:
    with sessions.update(sid) as s:
        s["plan"]["gaps"][i]["status"] = "skipped"


# ---- Interview turns ------------------------------------------------------------------------------


def _turn(s: dict, settings: Settings, prompt: str) -> dict:
    first = s.get("brain_session") is None
    reply = brains.ask(
        s["brain"],
        prompt,
        cwd=CLI_HOME,
        model=_model(s, settings),
        # claude needs the system prompt on every call; agy gets it once, on the first turn
        system=prompts.interviewer_system(s.get("title", ""), s.get("company_name", ""))
        if (first or s["brain"] == "claude")
        else None,
        session=s.get("brain_session"),
        schema=prompts.TURN_SCHEMA,
        timeout=INTERVIEW_TIMEOUT,
    )
    data = reply.data or {}
    if not str(data.get("say", "")).strip():
        raise brains.BrainError("the interviewer returned nothing to say")
    s["brain_session"] = reply.session or s.get("brain_session")
    return data


def start(sid: str, settings: Settings) -> dict:
    with sessions.update(sid) as s:
        if s["state"] == "interviewing" and s["turns"]:
            return {"say": s["turns"][-1]["text"], "action": "ask", "state": s["state"], "q_index": s["q_index"]}
        if s["state"] != "ready":
            raise ValueError(f"can't start an interview in state {s['state']}")
        qs = s["plan"]["questions"]
        data = _turn(s, settings, prompts.turn_start(qs[0], len(qs), _references(qs[0]["pages"]), s.get("company_name", "")))
        s.update(state="interviewing", q_index=0, follow_ups=0)
        s["turns"].append({"role": "interviewer", "text": data["say"], "q": 0, "at": sessions.now(), "action": "ask"})
        return {"say": data["say"], "action": "ask", "state": s["state"], "q_index": 0}


def answer(sid: str, text: str, settings: Settings) -> dict:
    text = text.strip() or "(the candidate said nothing / skipped this question)"
    with sessions.update(sid) as s:
        if s["state"] != "interviewing":
            raise ValueError(f"no interview in progress (state {s['state']})")
        qs, i = s["plan"]["questions"], s["q_index"]
        nxt = qs[i + 1] if i + 1 < len(qs) else None
        prompt = prompts.turn_answer(
            text,
            i,
            len(qs),
            qs[i],
            s["follow_ups"],
            int(s.get("max_follow_ups", 2)),
            nxt,
            _references(nxt["pages"]) if nxt else "",
        )
        data = _turn(s, settings, prompt)
        action = data.get("action")
        if action == "next" and nxt is None:
            action = "end"
        s["turns"].append({"role": "candidate", "text": text, "q": i, "at": sessions.now()})
        if action != "clarify":
            s["assessments"][str(i)] = {"note": data.get("note", ""), "score": data.get("score", 0)}
        if action == "follow_up":
            s["follow_ups"] += 1
        elif action == "next":
            s["q_index"], s["follow_ups"] = i + 1, 0
        q_of_say = s["q_index"]
        s["turns"].append({"role": "interviewer", "text": data["say"], "q": q_of_say, "at": sessions.now(), "action": action})
        if action == "end":
            s["state"] = "feedback"
    if action == "end":
        _background(make_feedback, sid, settings)
    return {"say": data["say"], "action": action, "state": "feedback" if action == "end" else "interviewing", "q_index": q_of_say}


def finish(sid: str, settings: Settings) -> None:
    """The candidate ends early (or asks for feedback again)."""
    with sessions.update(sid) as s:
        if not any(t["role"] == "candidate" for t in s["turns"]):
            raise ValueError("answer at least one question first")
        s["state"], s["error"] = "feedback", ""
    _background(make_feedback, sid, settings)


def make_feedback(sid: str, settings: Settings) -> None:
    s = sessions.load(sid)
    notes = "\n".join(
        f"Q{int(k) + 1}: {v['score']}/5. {v['note']}" for k, v in sorted(s["assessments"].items(), key=lambda kv: int(kv[0]))
    )
    transcript = "\n".join(
        f"{'Interviewer' if t['role'] == 'interviewer' else 'Candidate'} (Q{t['q'] + 1}): {t['text']}" for t in s["turns"]
    )
    try:
        reply = brains.ask(
            s["brain"],
            prompts.feedback(s.get("title", ""), s.get("company_name", ""), s["plan"], transcript, notes),
            cwd=CLI_HOME,
            model=_model(s, settings),
            schema=prompts.FEEDBACK_SCHEMA,
            timeout=PLAN_TIMEOUT,
        )
    except brains.BrainError as e:
        with sessions.update(sid) as s:
            s["state"], s["error"] = "feedback_failed", str(e)
        return
    with sessions.update(sid) as s:
        s["feedback"], s["state"], s["error"] = reply.data, "done", ""
