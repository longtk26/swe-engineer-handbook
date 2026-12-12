"""Rewrite an existing handbook page headless with claude or agy, diagrams included (make redraft).

    uv run python -m interview.redraft /abs/or/repo/relative/page.md --brain agy [--notes "..."] [--model ...]
"""

import argparse
import sys
from pathlib import Path

from . import brains, pages, prompts
from .config import REPO, load


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("page", help="the page to rewrite")
    ap.add_argument("--brain", choices=brains.BRAINS, default="claude")
    ap.add_argument("--model", default="", help="default: CLAUDE_MODEL for claude, AGY_MODEL or agy's own for agy")
    ap.add_argument("--notes", default="", help="what the owner wants changed")
    args = ap.parse_args()

    page = Path(args.page)
    page = (page if page.is_absolute() else REPO / page).resolve()
    if not page.is_file() or not page.is_relative_to(REPO / "concepts"):
        print(f"not a handbook page: {args.page}", file=sys.stderr)
        return 1
    if "status: approved" in page.read_text().split("\n---", 2)[0]:
        print("refusing: the page is approved; set it to needs-rewrite first (F03)", file=sys.stderr)
        return 1
    settings = load()
    model = args.model or (settings.claude_model if args.brain == "claude" else settings.agy_model)
    rel = str(page.relative_to(REPO))
    print(f"rewriting {rel} with {args.brain}{f' ({model})' if model else ''}…", flush=True)
    try:
        result = pages.write(args.brain, prompts.rewrite_page(rel, args.notes), model=model)
    except brains.BrainError as e:
        print(f"failed: {e}", file=sys.stderr)
        return 1
    print(result.summary)
    for n in result.notes:
        print(f"to do: {n}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
