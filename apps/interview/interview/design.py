"""The system design interview mode (F09): a private brief → timed steps on a shared whiteboard → six-area debrief.

The brief (hidden numbers, deep dives, curveballs, rubric, reference design) stays private: public() strips it
from what the page gets until the interview is over, and plan.md is written only then. Each turn sends what the
candidate said, the whiteboard read as text (whiteboard.py) and the notes panel.
"""

import json
import random
import re
from pathlib import Path

from . import brains, handbook, sessions, whiteboard
from . import design_prompts as dp
from .config import CLI_HOME, INTERVIEWS, REPO, Settings
from .rounds import (
    ENDED,
    background,
    clock,
    elapsed,
    mmss,
    model_for,
    phase_times,
    scale,
    turn_lock,
)

PLAN_TIMEOUT = 600
TURN_TIMEOUT = 240
MAX_SVG = 5_000_000

# The book's order (System Design Interview, vol. 1, chapters 4-15); each case's page, once written, is the
# brief's source, so the interview tests what you studied.
CASES = [
    ("rate-limiter", "Rate limiter", "02-building-blocks", "a rate limiter that protects an API"),
    ("consistent-hashing", "Consistent hashing", "02-building-blocks",
     "spreading data across a cache cluster whose servers come and go"),
    ("key-value-store", "Key-value store", "02-building-blocks", "a distributed key-value store"),
    ("unique-id-generator", "Unique ID generator", "02-building-blocks", "a unique ID generator for a distributed system"),
    ("url-shortener", "URL shortener", "03-case-studies", "a URL shortener"),
    ("web-crawler", "Web crawler", "03-case-studies", "a web crawler"),
    ("notification-system", "Notification system", "03-case-studies", "a notification system: push, SMS and email"),
    ("news-feed", "News feed", "03-case-studies", "a social network's news feed"),
    ("chat-system", "Chat system", "03-case-studies", "a chat system"),
    ("search-autocomplete", "Search autocomplete", "03-case-studies", "search autocomplete"),
    ("video-streaming", "Video streaming platform", "03-case-studies", "a video streaming platform"),
    ("file-storage-sync", "File storage and sync", "03-case-studies", "cloud file storage with sync across devices"),
]
# Common prompts the book's first volume doesn't cover: does the method carry over to a new problem?
UNSEEN = [
    "a ride-hailing service", "a ticket booking system for concerts", "a payment system", "a real-time game leaderboard",
    "a metrics monitoring and alerting system", "a hotel reservation system", "a service that finds nearby places",
    "an online code judge", "a distributed job scheduler", "a collaborative document editor", "an ad click counter",
    "a photo-sharing service", "a distributed message queue", "a flash sale system",
]
STEPS = [
    ("scope", "Understand and scope", 8),
    ("high_level", "High-level design", 12),
    ("deep_dive", "Deep dive", 20),
    ("wrap_up", "Wrap-up", 5),
]
STEP_IDS = [s[0] for s in STEPS]
LEVELS = {"mid": "mid-level", "senior": "senior"}


def _lower(title: str) -> str:
    """Sentence case inside a sentence: "Rate limiter" → "rate limiter", but "URL shortener" stays."""
    first = title.split()[0]
    return title if first.isupper() and len(first) > 1 else title[0].lower() + title[1:]


def cases() -> list[dict]:
    return [{"slug": c[0], "title": c[1], "section": c[2], "page": _page(c), "written": (REPO / _page(c)).is_file()}
            for c in CASES]


def _page(c: tuple) -> str:
    return f"concepts/system-design/{c[2]}/{c[0]}.md"


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", re.sub(r"^an? ", "", text.lower())).strip("-")


def _done_unseen() -> set[str]:
    seen = set()
    for f in INTERVIEWS.glob("*-system-design-*/session.json"):
        try:
            seen.add(json.loads(f.read_text()).get("case_seed", ""))
        except (json.JSONDecodeError, OSError):
            continue
    return seen


def choose(fields: dict) -> tuple[dict, str]:
    """Fills in the case for a new session; returns the fields and the session folder's name."""
    if fields["case"] == "unseen":
        fresh = [u for u in UNSEEN if u not in _done_unseen()] or UNSEEN
        seed = random.choice(fresh)
        fields.update(case_title=seed[0].upper() + seed[1:], case_seed=seed, case_note="an unseen prompt the book doesn't cover")
        fields["title"] = "System design: unseen prompt"
        return fields, f"system-design-{_slug(seed)}"
    c = next((c for c in CASES if c[0] == fields["case"]), None)
    if c is None:
        raise ValueError("choose a case from the list")
    fields.update(case_title=c[1], case_seed=c[3], case_note=f"the {_lower(c[1])} case from the book")
    fields["title"] = f"System design: {c[1]}"
    return fields, f"system-design-{c[0]}"


def public(s: dict) -> dict:
    """What the page may see. Before the interview ends: no brief, no private notes."""
    if s.get("state") in ENDED:
        return s
    out = {k: v for k, v in s.items() if k not in ("notes", "brain_session", "board_sent", "scratch_sent")}
    if s.get("plan"):
        out["plan"] = {k: v for k, v in s["plan"].items() if k != "brief"}
    if s.get("case") == "unseen" and s.get("state") in ("planning", "ready", "plan_failed"):
        out.pop("case_title", None)  # an unseen prompt stays unseen until the interviewer says it
        out.pop("case_seed", None)
    return out


def _pages() -> list[dict]:
    return [{"path": p.path, "title": p.title, "tldr": p.tldr} for p in handbook.pages() if p.track in ("backend", "system-design")]


# ---- Planning ------------------------------------------------------------------------------------


def plan(sid: str, settings: Settings) -> None:
    """Runs in the background; the page polls until state is ready or plan_failed."""
    s = sessions.load(sid)
    pages = _pages()
    page = next((_page(c) for c in CASES if c[0] == s["case"]), "")
    page_text = handbook.page_reference(page, 12000) if page and handbook.exists(page) else ""
    try:
        reply = brains.ask(
            s["brain"],
            dp.brief(s["case_seed"], s.get("case") == "unseen", LEVELS[s["level"]], int(s["minutes"]), page_text, pages),
            cwd=CLI_HOME,
            model=model_for(s, settings),
            schema=dp.BRIEF_SCHEMA,
            timeout=PLAN_TIMEOUT,
        )
        brief = reply.data or {}
        if not str(brief.get("prompt", "")).strip() or not brief.get("deep_dives"):
            raise brains.BrainError("the brief has no opening prompt or no deep dives")
    except Exception as e:  # a background thread: any failure must reach the page, not leave it planning forever
        with sessions.update(sid) as s:
            s["state"], s["error"] = "plan_failed", str(e) or type(e).__name__
        return
    brief["pages"] = [p for p in brief.get("pages", []) if any(p == x["path"] for x in pages)]
    with sessions.update(sid) as s:
        s["plan"] = {"brief": brief, "phases": scale(STEPS, int(s["minutes"])), "page": page if page_text else ""}
        s["state"], s["error"] = "ready", ""


def replan(sid: str, settings: Settings) -> None:
    with sessions.update(sid) as s:
        if s["state"] not in ("ready", "plan_failed"):
            raise ValueError("the interview has already started")
        s["state"], s["error"], s["plan"] = "planning", "", None
    background(plan, sid, settings)


# ---- The interview -------------------------------------------------------------------------------


def _ask(s: dict, settings: Settings, prompt: str) -> dict:
    first = s.get("brain_session") is None
    reply = brains.ask(
        s["brain"],
        prompt,
        cwd=CLI_HOME,
        model=model_for(s, settings),
        system=dp.interviewer_system(LEVELS[s["level"]], int(s["minutes"])) if (first or s["brain"] == "claude") else None,
        session=s.get("brain_session"),
        schema=dp.TURN_SCHEMA,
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
    lock = turn_lock(sid)
    if not lock.acquire(blocking=False):
        raise ValueError("the interviewer is still answering")
    try:
        data = _ask(s, settings, dp.turn_start(s["plan"]["brief"], s["plan"]["phases"], int(s["minutes"])))
        if not str(data.get("say", "")).strip():
            raise brains.BrainError("the interviewer returned nothing to say")
        with sessions.update(sid) as s:
            s.update(state="interviewing", started_at=sessions.now(), phase="scope", brain_session=data["session"],
                     phase_log=[{"phase": "scope", "at": 0}], notes=[], board=s.get("board", []),
                     scratch=s.get("scratch", ""), board_sent=[], scratch_sent="", opening=data["say"])
            s["turns"].append({"role": "interviewer", "text": data["say"], "at": 0, "phase": "scope", "event": "start"})
        return {"say": data["say"], "action": "reply", "phase": "scope", "state": "interviewing"}
    finally:
        lock.release()


def save_board(sid: str, elements: list | None, scratch: str | None, svg: str = "") -> None:
    """Autosave of the whiteboard and the notes panel, and the final drawing as SVG."""
    with sessions.update(sid) as s:
        if s["state"] not in ("ready", "interviewing", *ENDED):
            raise ValueError(f"no interview in state {s['state']}")
        if s["state"] in ("ready", "interviewing"):
            if elements is not None:
                s["board"] = elements
            if scratch is not None:
                s["scratch"] = scratch
    if svg and len(svg) <= MAX_SVG and svg.lstrip().startswith("<svg"):
        (INTERVIEWS / sid / "whiteboard.svg").write_text(svg)


def turn(sid: str, event: str, said: str, elements: list | None, scratch: str | None, quiet: int,
         settings: Settings) -> dict:
    if event not in dp.EVENTS:
        raise ValueError(f"unknown event {event!r}")
    lock = turn_lock(sid)
    if not lock.acquire(blocking=False):
        raise ValueError("the interviewer is still answering")
    try:
        with sessions.update(sid) as s:
            if s["state"] != "interviewing":
                raise ValueError(f"no interview in progress (state {s['state']})")
            if elements is not None:
                s["board"] = elements
            if scratch is not None:
                s["scratch"] = scratch
            said = said.strip()
            said_at, said_phase = elapsed(s), s["phase"]
            snapshot = json.loads(json.dumps(s))
        s = snapshot
        lines = whiteboard.describe(s["board"])
        changed = whiteboard.changes(s.get("board_sent", []), lines)
        board = f"{whiteboard.text(lines)}\nChanged since your last turn: {changed}" if changed else None
        notes = s["scratch"] if s["scratch"] != s.get("scratch_sent", "") else None
        data = _ask(s, settings, dp.turn(event, said, board, notes, clock(s, "Step"), quiet))
        action, say = data.get("action", "listen"), str(data.get("say", "")).strip()
        if action != "listen" and not say:
            action = "listen"
        with sessions.update(sid) as s:
            at = elapsed(s)
            s["brain_session"], s["board_sent"], s["scratch_sent"] = data["session"], lines, s["scratch"]
            if said:  # recorded only now, so a failed turn can be sent again without a duplicate
                s["turns"].append({"role": "candidate", "text": said, "at": said_at, "phase": said_phase, "event": event})
            step = data.get("step") if data.get("step") in STEP_IDS else s["phase"]
            if STEP_IDS.index(step) > STEP_IDS.index(s["phase"]):
                s["phase"] = step
                s["phase_log"].append({"phase": step, "at": at})
            if data.get("note", "").strip():
                s["notes"].append({"at": at, "phase": s["phase"], "note": data["note"].strip()})
            if say:
                s["turns"].append({"role": "interviewer", "text": say, "at": at, "phase": s["phase"], "event": event,
                                   "action": action})
            if action == "end":
                s["state"], s["ended_at"] = "feedback", sessions.now()
            phase, state = s["phase"], s["state"]
        if action == "end":
            background(make_feedback, sid, settings)
        return {"action": action, "say": say, "phase": phase, "state": state}
    finally:
        lock.release()


def finish(sid: str, settings: Settings) -> None:
    """The candidate ends the interview, or asks for the feedback again."""
    with sessions.update(sid) as s:
        if s["state"] not in ("interviewing", "feedback_failed", "done"):
            raise ValueError("start the interview first")
        if not s.get("ended_at"):
            s["ended_at"] = sessions.now()
        s["state"], s["error"] = "feedback", ""
    background(make_feedback, sid, settings)


# ---- The debrief ---------------------------------------------------------------------------------


def make_feedback(sid: str, settings: Settings) -> None:
    s = sessions.load(sid)
    times = phase_times(s)
    facts = [f"Level: {LEVELS[s['level']]}. Length: {s['minutes']} min planned, {mmss(elapsed(s))} used."]
    facts += [f"- {t['label']}: {mmss(t['spent'])} (planned {mmss(t['planned'])})" for t in times]
    transcript = "\n".join(
        f"[{mmss(t['at'])} · {t['phase']}] {'Interviewer' if t['role'] == 'interviewer' else 'Candidate'}: {t['text']}"
        for t in s["turns"]
    )
    notes = "\n".join(f"[{mmss(n['at'])} · {n['phase']}] {n['note']}" for n in s.get("notes", []))
    pages = _pages()
    try:
        reply = brains.ask(
            s["brain"],
            dp.feedback(s["plan"]["brief"], LEVELS[s["level"]], "\n".join(facts), transcript, notes,
                        whiteboard.text(whiteboard.describe(s.get("board", []))), s.get("scratch", ""), pages),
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
    order = {k: i for i, k in enumerate(dp.AREAS)}
    f["areas"] = sorted(f.get("areas", []), key=lambda x: order.get(x.get("area"), 9))
    with sessions.update(sid) as s:
        s["feedback"], s["phase_times"] = f, times
        s["state"], s["error"] = "done", ""


def svg_path(sid: str) -> Path:
    return INTERVIEWS / sid / "whiteboard.svg"
