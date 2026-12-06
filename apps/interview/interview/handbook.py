"""Reads the handbook's Markdown: what pages exist, what they say, and what each track still plans to cover."""

import re
from dataclasses import asdict, dataclass

from .config import CONCEPTS, REPO


@dataclass
class Page:
    path: str  # relative to the repository, e.g. concepts/backend/01-relational-databases/n-plus-one-problem.md
    title: str
    track: str
    section: str
    status: str
    tldr: str

    def to_dict(self) -> dict:
        return asdict(self)


def _frontmatter(text: str) -> dict[str, str]:
    if not text.startswith("---"):
        return {}
    end = text.find("\n---", 3)
    meta = {}
    for line in text[3:end].splitlines():
        key, sep, value = line.partition(":")
        if sep:
            meta[key.strip()] = value.strip()
    return meta


def _tldr(text: str) -> str:
    m = re.search(r"^> \*\*TL;DR:\*\*\s*(.+)$", text, re.MULTILINE)
    return m.group(1).strip() if m else ""


def pages() -> list[Page]:
    """Every written concept page, in track and section order."""
    found = []
    for f in sorted(CONCEPTS.glob("*/[0-9][0-9]-*/*.md")):
        if f.name == "README.md":
            continue
        text = f.read_text()
        meta = _frontmatter(text)
        found.append(
            Page(
                path=str(f.relative_to(REPO)),
                title=meta.get("title", f.stem),
                track=meta.get("track", f.parts[-3]),
                section=f.parent.name,
                status=meta.get("status", "draft"),
                tldr=_tldr(text),
            )
        )
    return found


def tracks() -> list[dict]:
    """Tracks with their written sections and pages, for the setup page."""
    out = []
    by_track: dict[str, dict[str, list[dict]]] = {}
    for p in pages():
        by_track.setdefault(p.track, {}).setdefault(p.section, []).append(p.to_dict())
    for track_dir in sorted(d for d in CONCEPTS.iterdir() if d.is_dir()):
        sections = by_track.get(track_dir.name, {})
        out.append({"track": track_dir.name, "sections": [{"section": s, "pages": ps} for s, ps in sections.items()]})
    return out


def page_reference(rel_path: str, limit: int = 4000) -> str:
    """A page's text including its self-check answers, used as the interviewer's private answer key."""
    f = (REPO / rel_path).resolve()
    if not f.is_relative_to(CONCEPTS.resolve()) or not f.is_file():
        return ""
    text = re.sub(r"\A---.*?\n---\n", "", f.read_text(), flags=re.DOTALL)
    text = re.sub(r"\n## References.*", "", text, flags=re.DOTALL)
    return text[:limit]


def index_text() -> str:
    """Compact list of written pages for the planner prompt."""
    lines = []
    for p in pages():
        lines.append(f"- {p.path} | {p.title} | {p.status} | {p.tldr}")
    return "\n".join(lines) or "(no pages written yet)"


def roadmap_text() -> str:
    """Each track README's section and concept tables: what's planned, including pages not written yet."""
    parts = []
    for readme in sorted(CONCEPTS.glob("*/README.md")):
        text = readme.read_text()
        start = text.find("## Sections")
        if start == -1:
            continue
        parts.append(f"### Track: {readme.parent.name} (concepts/{readme.parent.name}/)\n{text[start:]}")
    return "\n\n".join(parts)


def exists(rel_path: str) -> bool:
    f = (REPO / rel_path).resolve()
    return f.is_relative_to(CONCEPTS.resolve()) and f.is_file()
