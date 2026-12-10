"""What the timed interview rounds share (coding, F08; system design, F09): the clock, the phases, one turn at a time.

A round's session keeps started_at and ended_at, the current phase, and phase_log: when each phase began, in
seconds from the start. plan["phases"] lists each phase's id, label and planned minutes.
"""

import threading
from datetime import datetime

from .config import Settings

ENDED = ("feedback", "feedback_failed", "done")


def model_for(s: dict, settings: Settings) -> str:
    """claude is pinned to CLAUDE_MODEL; agy uses the interview's model, else AGY_MODEL, else agy's default."""
    return settings.claude_model if s["brain"] == "claude" else (s.get("model") or settings.agy_model)


def background(target, *args) -> None:
    threading.Thread(target=target, args=args, daemon=True).start()


def elapsed(s: dict) -> int:
    """Seconds since the round started, up to when it ended."""
    if not s.get("started_at"):
        return 0
    end = datetime.fromisoformat(s["ended_at"]) if s.get("ended_at") else datetime.now()
    return max(0, int((end - datetime.fromisoformat(s["started_at"])).total_seconds()))


def mmss(seconds: int) -> str:
    return f"{seconds // 60}:{seconds % 60:02d}"


def scale(phases: list[tuple[str, str, int]], minutes: int, base: int = 45) -> list[dict]:
    """Minutes per phase, scaled from a plan for `base` minutes; the last phase takes what rounding leaves."""
    out, used = [], 0
    for i, (pid, label, mins) in enumerate(phases):
        m = minutes - used if i == len(phases) - 1 else max(1, round(mins * minutes / base))
        out.append({"id": pid, "label": label, "minutes": m})
        used += m
    return out


def phase_times(s: dict) -> list[dict]:
    """Time spent in each planned phase, against its plan."""
    log, end = s.get("phase_log", []), elapsed(s)
    out = []
    for p in s["plan"]["phases"]:
        spent = 0
        for i, e in enumerate(log):
            if e["phase"] == p["id"]:
                spent += (log[i + 1]["at"] if i + 1 < len(log) else end) - e["at"]
        out.append({"id": p["id"], "label": p["label"], "planned": p["minutes"] * 60, "spent": spent})
    return out


def clock(s: dict, word: str = "Phase") -> str:
    """The time line sent with every turn."""
    used = elapsed(s)
    since = next((e["at"] for e in reversed(s.get("phase_log", [])) if e["phase"] == s["phase"]), 0)
    ph = next(p for p in s["plan"]["phases"] if p["id"] == s["phase"])
    return (f"Time: {mmss(used)} of {s['minutes']}:00 used. {word}: {ph['id']} ({ph['label']}), planned {ph['minutes']} "
            f"min, {mmss(used - since)} so far.")


_busy: dict[str, threading.Lock] = {}
_busy_guard = threading.Lock()


def turn_lock(sid: str) -> threading.Lock:
    """One interviewer turn at a time per session; the session file itself isn't locked during the brain call."""
    with _busy_guard:
        return _busy.setdefault(sid, threading.Lock())
