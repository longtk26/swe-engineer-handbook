"""Answering and fixing review comments from the website (F10): one background run at a time.

The review bar or a comment card starts a run; it runs claude or agy over one comment or a page's open comments
(review_fix.run), which records the replies through the handbook API and, in fix mode, edits the page. The API
notices the change and the open page reloads. The website polls status() to show progress.
"""

import threading
import time
import uuid

from . import brains, review_fix
from .config import REPO, Settings

_lock = threading.Lock()
_job: dict | None = None


def status() -> dict:
    with _lock:
        return dict(_job) if _job else {"state": "idle"}


def start(path: str, brain: str, model: str, settings: Settings, mode: str = "fix", comment: str = "") -> dict:
    """Start on one page's open comments (or one comment), or on every page with open comments (path empty)."""
    global _job
    brain = brain or settings.brain
    if brain not in brains.BRAINS:
        raise ValueError(f"unknown brain {brain!r}")
    if brain not in brains.available():
        raise ValueError(f"{brain} isn't installed or logged in here")
    if mode not in review_fix.MODES:
        raise ValueError(f"unknown mode {mode!r}")
    if path:
        page = review_fix.resolve_page(path)
        if page is None:
            raise ValueError(f"not a handbook page: {path}")
        targets = [page]
    else:
        targets = review_fix.pages_with_open_comments()
    work = [(p, [c["id"] for c in review_fix.pick(p, comment)]) for p in targets]
    work = [(p, ids) for p, ids in work if ids]
    if not work:
        raise LookupError("no comment to work on")
    model = model or (settings.claude_model if brain == "claude" else settings.agy_model)
    with _lock:
        if _job and _job["state"] == "running":
            raise ValueError(f"{_job['brain']} is still working on {_job['current']}")
        _job = {
            "id": uuid.uuid4().hex[:8],
            "state": "running",
            "mode": mode,
            "brain": brain,
            "model": model,
            "pages": [str(p.relative_to(REPO)) for p, _ in work],
            "current": str(work[0][0].relative_to(REPO)),
            "commentIds": work[0][1],
            "comments": len(work[0][1]),
            "done": [],
            "error": "",
            "startedAt": time.time(),
            "finishedAt": 0,
        }
        job = _job
    threading.Thread(target=_run, args=(job, work, brain, model, mode, comment), daemon=True).start()
    return status()


def _run(job: dict, work: list, brain: str, model: str, mode: str, comment: str) -> None:
    errors = []
    for page, ids in work:
        rel = str(page.relative_to(REPO))
        with _lock:
            job.update(current=rel, commentIds=ids, comments=len(ids))
        try:
            summary, notes, replies = review_fix.run(page, brain, model, mode, comment)
            entry = {"path": rel, "summary": summary, "notes": notes, "replied": len(replies), "stillOpen": review_fix.open_comments(review_fix.review_file(page))}
        except Exception as e:  # BrainError or anything else: keep the app up, report it on the page
            errors.append(f"{rel}: {e}")
            entry = {"path": rel, "summary": "", "notes": [], "replied": 0, "stillOpen": -1, "error": str(e)}
        with _lock:
            job["done"].append(entry)
    with _lock:
        job["state"] = "failed" if errors and len(errors) == len(work) else "done"
        job["error"] = "; ".join(errors)
        job["commentIds"] = []
        job["finishedAt"] = time.time()
