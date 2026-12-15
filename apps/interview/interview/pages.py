"""One headless page-writing run: the draft or rewrite turn, then its diagrams.

The drafter can't run draw.io (headless shell is read-only), so it writes Mermaid sources (diagrams/<name>.mmd).
After its turn: render them (scripts/diagrams.py), resume the same conversation once with the PNGs and any
missing or broken diagrams so it can fix them, render again, then delete the sources that became SVGs.
"""

import json
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path

from . import brains, prompts
from .config import REPO

DRAFT_TIMEOUT = 1800
CHECK_TIMEOUT = 900
RENDER_TIMEOUT = 900
DIAGRAMS = REPO / "scripts" / "diagrams.py"
EMBED = re.compile(r"!\[[^\]]*\]\((diagrams/[^)\s]+\.(?:drawio\.svg|gif))\)")


@dataclass
class Result:
    path: str
    summary: str
    notes: list[str] = field(default_factory=list)  # what still needs the owner: unrendered or missing diagrams
    data: dict = field(default_factory=dict)  # the whole JSON reply, for callers with their own schema


def write(brain: str, prompt: str, *, model: str = "", timeout: int = DRAFT_TIMEOUT, schema: dict | None = None) -> Result:
    reply = brains.ask(
        brain, prompt, cwd=REPO, model=model, schema=schema or prompts.DRAFT_SCHEMA, tools="edit", timeout=timeout
    )
    data = reply.data or {}
    result = Result(path=data.get("path", ""), summary=data.get("summary", ""), data=data)
    if result.path and (REPO / result.path).is_file():
        result.notes = _diagrams(brain, model, reply.session, REPO / result.path)
    return result


def _render(folder: Path) -> dict | None:
    """Render the diagram sources in a section folder, keeping them. None when there is no draw.io here."""
    proc = subprocess.run(
        [sys.executable, "-I", str(DIAGRAMS), "--keep", "--json", str(folder)],
        capture_output=True,
        text=True,
        timeout=RENDER_TIMEOUT,
        check=False,
    )
    if proc.returncode == 2:
        return None
    try:
        return json.loads(proc.stdout)
    except json.JSONDecodeError:
        return {"rendered": [], "failed": [{"source": "scripts/diagrams.py", "error": proc.stderr.strip()[:300]}]}


def _missing(page: Path) -> list[str]:
    """Diagrams the page (or its section README) embeds that have neither an SVG nor a source."""
    missing = []
    for f in {page, page.parent / "README.md"}:
        if not f.is_file():
            continue
        for rel in EMBED.findall(f.read_text()):
            image = f.parent / rel
            stem = image.name.removesuffix(".drawio.svg").removesuffix(".gif")
            source = image.with_name(stem + (".steps.mmd" if rel.endswith(".gif") else ".mmd"))
            if not image.is_file() and not source.is_file():
                missing.append(str(image.relative_to(REPO)))
    return missing


def _diagrams(brain: str, model: str, session: str | None, page: Path) -> list[str]:
    first = _render(page.parent)
    if first is None:
        return ["diagrams not rendered (no draw.io here): run make diagrams on the host"]
    pngs = [p for r in first["rendered"] for p in r.get("frames", [r["png"]])]
    failed = [f"{f['source']}: {f['error']}" for f in first["failed"]]
    missing = _missing(page)
    notes: list[str] = []
    if session and (pngs or failed or missing):
        try:
            reply = brains.ask(
                brain,
                prompts.check_diagrams(pngs, failed, missing),
                cwd=REPO,
                model=model,
                session=session,
                schema=prompts.CHECK_DIAGRAMS_SCHEMA,
                tools="edit",
                timeout=CHECK_TIMEOUT,
            )
            if (reply.data or {}).get("fixed"):  # it changed sources: render them again
                again = _render(page.parent) or {"failed": []}
                failed = [f"{f['source']}: {f['error']}" for f in again["failed"]]
        except brains.BrainError as e:
            notes.append(f"diagram check skipped: {e}")
    subprocess.run([sys.executable, "-I", str(DIAGRAMS), "--clean", str(page.parent)], capture_output=True, check=False)
    notes += [f"diagram failed to render: {f}" for f in failed]
    notes += [f"diagram missing: {m}" for m in _missing(page)]
    if not EMBED.search(page.read_text()):
        notes.append("the page has no diagram")
    return notes
