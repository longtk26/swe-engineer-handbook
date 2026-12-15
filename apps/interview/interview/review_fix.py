"""Answer or fix the owner's review comments with claude or agy (F10): from the review bar, or make review-fix.

    uv run python -m interview.review_fix [concepts/<track>/<section>/<page>.md] --brain agy [--model ...] [--answer]

With no page, it fixes every page that has open comments in reviews/, one at a time. The CLI returns its replies as
JSON; this module records them through the handbook API (the one writer of reviews/), or straight into the file when
the API isn't running.
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from . import brains, pages, prompts
from .config import REPO, load

REVIEWS = REPO / "reviews"
API_URL = os.environ.get("HANDBOOK_API_URL", "http://127.0.0.1:8090").rstrip("/")
ANSWER_TIMEOUT = 600
MODES = ("answer", "fix")


def review_file(page: Path) -> Path:
    """reviews/<track>/<section>/<name>.json for concepts/<track>/<section>/<name>.md"""
    return REVIEWS / page.relative_to(REPO / "concepts").with_suffix(".json")


def load_comments(page: Path) -> list[dict]:
    try:
        return json.loads(review_file(page).read_text()).get("comments", [])
    except (OSError, json.JSONDecodeError):
        return []


def open_comments(review: Path) -> int:
    try:
        data = json.loads(review.read_text())
    except (OSError, json.JSONDecodeError):
        return 0
    return sum(1 for c in data.get("comments", []) if c.get("status", "open") == "open")


def pages_with_open_comments() -> list[Path]:
    found = []
    for review in sorted(REVIEWS.rglob("*.json")):
        page = (REPO / "concepts" / review.relative_to(REVIEWS)).with_suffix(".md")
        if page.is_file() and open_comments(review):
            found.append(page)
    return found


def resolve_page(arg: str) -> Path | None:
    """A page path from the command line or the website; None when it isn't a handbook page."""
    page = Path(arg)
    page = (page if page.is_absolute() or page.exists() else REPO / page).resolve()
    return page if page.is_file() and page.is_relative_to(REPO / "concepts") else None


def pick(page: Path, comment_id: str = "") -> list[dict]:
    """The conversations to work on: one comment by id, or every open one."""
    comments = load_comments(page)
    if comment_id:
        return [c for c in comments if c.get("id") == comment_id]
    return [c for c in comments if c.get("status", "open") == "open"]


def _conversation(c: dict) -> str:
    lines = [f'Comment {c["id"]} under "{c.get("heading") or "the top of the page"}"', f'  quoted text: "{c["quote"]}"']
    lines.append(f"  owner: {c['body']}")
    for m in c.get("thread") or []:
        who = "owner" if m.get("by") == "owner" else f"you ({m.get('by')})"
        lines.append(f"  {who}: {m.get('text', '')}")
    return "\n".join(lines)


def run(page: Path, brain: str, model: str, mode: str = "fix", comment_id: str = "") -> tuple[str, list[str], list[dict]]:
    """One turn over a page's conversations: (summary, notes for the owner, replies recorded)."""
    if mode not in MODES:
        raise ValueError(f"unknown mode {mode!r}")
    chosen = pick(page, comment_id)
    if not chosen:
        raise LookupError("no comment to work on")
    rel = str(page.relative_to(REPO))
    conversations = "\n\n".join(_conversation(c) for c in chosen)
    if mode == "answer":
        reply = brains.ask(
            brain,
            prompts.review_turn(rel, conversations, "answer", page.read_text()),
            cwd=REPO,
            model=model,
            schema=prompts.REVIEW_SCHEMA,
            tools="web",
            timeout=ANSWER_TIMEOUT,
        )
        data, notes = reply.data or {}, []
    else:
        result = pages.write(brain, prompts.review_turn(rel, conversations, "fix"), model=model, schema=prompts.REVIEW_SCHEMA)
        data, notes = result.data, [n for n in result.notes if n != "the page has no diagram"]
    ids = {c["id"] for c in chosen}
    replies = [r for r in data.get("replies", []) if r.get("id") in ids and str(r.get("text", "")).strip()]
    record(page, brain, replies)
    return data.get("summary", ""), notes, replies


# Recording replies: through the API when it runs, so there is one writer of reviews/; else into the file.


def _api(method: str, path: str, body: dict) -> None:
    req = urllib.request.Request(
        f"{API_URL}/api/v1/review{path}",
        data=json.dumps(body).encode(),
        method=method,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        resp.read()


def record(page: Path, brain: str, replies: list[dict]) -> None:
    rel = str(page.relative_to(REPO))
    try:
        for r in replies:
            _api("POST", f"/comments/{r['id']}/messages", {"path": rel, "by": brain, "text": r["text"].strip()})
            if r.get("resolved"):
                _api("PATCH", f"/comments/{r['id']}", {"path": rel, "status": "resolved"})
        return
    except (urllib.error.URLError, OSError):
        pass  # no API here: write the file ourselves
    review = review_file(page)
    data = json.loads(review.read_text())
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    by_id = {r["id"]: r for r in replies}
    for c in data.get("comments", []):
        r = by_id.get(c.get("id"))
        if not r:
            continue
        c.setdefault("thread", []).append({"by": brain, "text": r["text"].strip(), "at": now})
        if r.get("resolved"):
            c["status"], c["resolvedAt"] = "resolved", now
    tmp = review.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    tmp.replace(review)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("page", nargs="?", help="the page whose comments to work on (default: every page with open comments)")
    ap.add_argument("--brain", choices=brains.BRAINS, default="claude")
    ap.add_argument("--model", default="", help="default: CLAUDE_MODEL for claude, AGY_MODEL or agy's own for agy")
    ap.add_argument("--answer", action="store_true", help="only answer in the comments; don't change the page")
    args = ap.parse_args()

    if args.page:
        page = resolve_page(args.page)
        if page is None:
            print(f"not a handbook page: {args.page}", file=sys.stderr)
            return 1
        targets = [page]
    else:
        targets = pages_with_open_comments()
    targets = [p for p in targets if open_comments(review_file(p))]
    if not targets:
        print("no open review comments" + (f" on {args.page}" if args.page else ""))
        return 0

    settings = load()
    model = args.model or (settings.claude_model if args.brain == "claude" else settings.agy_model)
    mode = "answer" if args.answer else "fix"
    failed = 0
    for page in targets:
        rel = str(page.relative_to(REPO))
        print(f"{mode}: {open_comments(review_file(page))} open comment(s) on {rel} with {args.brain}…", flush=True)
        try:
            summary, notes, replies = run(page, args.brain, model, mode)
        except brains.BrainError as e:
            print(f"failed: {e}", file=sys.stderr)
            failed += 1
            continue
        print(summary)
        for r in replies:
            print(f"  {r['id']}: {r['text']}")
        for n in notes:
            print(f"to do: {n}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
