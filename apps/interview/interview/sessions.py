"""Interview sessions on disk: interviews/<yyyy-mm-dd>-<slug>/.

session.json holds the full state; the Markdown files next to it are rewritten on every save so a
session reads well in an editor or on GitHub: inputs.md, plan.md, transcript.md, feedback.md.
"""

import json
import re
import threading
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path

from .config import INTERVIEWS

_locks: dict[str, threading.RLock] = {}
_locks_guard = threading.Lock()


def _lock(sid: str) -> threading.RLock:
    with _locks_guard:
        return _locks.setdefault(sid, threading.RLock())


def _slug(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return "-".join(s.split("-")[:6]) or "interview"


def _dir(sid: str) -> Path:
    if not re.fullmatch(r"[a-z0-9-]+", sid):
        raise KeyError(sid)
    return INTERVIEWS / sid


def now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def create(fields: dict, slug: str = "") -> dict:
    INTERVIEWS.mkdir(exist_ok=True)
    # slug: a folder name chosen by the caller (coding-two-sum); otherwise one from the company or the role
    name = re.sub(r"[^a-z0-9-]+", "-", slug.lower()).strip("-") if slug else ""
    name = name or _slug(fields.get("company_name") or fields.get("title") or fields["mode"])
    base = f"{datetime.now():%Y-%m-%d}-{name}"
    sid, n = base, 2
    while (INTERVIEWS / sid).exists():
        sid, n = f"{base}-{n}", n + 1
    (INTERVIEWS / sid).mkdir()
    session = {
        "id": sid,
        "created": now(),
        "updated": now(),
        "state": "planning",
        "error": "",
        "plan": None,
        "brain_session": None,
        "q_index": 0,
        "follow_ups": 0,
        "turns": [],
        "assessments": {},
        "feedback": None,
        **fields,
    }
    save(session)
    return session


def load(sid: str) -> dict:
    f = _dir(sid) / "session.json"
    if not f.is_file():
        raise KeyError(sid)
    return json.loads(f.read_text())


@contextmanager
def update(sid: str):
    """Load, change and save one session, one writer at a time."""
    with _lock(sid):
        s = load(sid)
        yield s
        save(s)


def save(s: dict) -> None:
    s["updated"] = now()
    d = _dir(s["id"])
    (d / "session.json").write_text(json.dumps(s, indent=2, ensure_ascii=False) + "\n")
    if s.get("mode") == "coding":
        from . import coding_views  # the coding interview's own files (F08)

        coding_views.write(d, s)
        return
    if s.get("mode") == "design":
        from . import design_views  # the system design interview's own files (F09)

        design_views.write(d, s)
        return
    if s.get("mode") == "drill":
        from . import drill_views  # the explain drill's own files (F08)

        drill_views.write(d, s)
        return
    (d / "inputs.md").write_text(_inputs_md(s))
    if s.get("plan"):
        (d / "plan.md").write_text(_plan_md(s))
    if s.get("turns"):
        (d / "transcript.md").write_text(transcript_md(s))
    if s.get("feedback"):
        (d / "feedback.md").write_text(_feedback_md(s))


def list_all() -> list[dict]:
    out = []
    for f in sorted(INTERVIEWS.glob("*/session.json"), reverse=True):
        try:
            s = json.loads(f.read_text())
        except json.JSONDecodeError:
            continue
        out.append(
            {
                "id": s["id"],
                "title": s.get("title", ""),
                "company_name": s.get("company_name", ""),
                "mode": s.get("mode"),
                "state": s.get("state"),
                "created": s.get("created"),
                "verdict": (s.get("feedback") or {}).get("verdict"),
            }
        )
    return out


# ---- Markdown views -------------------------------------------------------------------------------


def _page_link(path: str) -> str:
    return f"[{Path(path).stem.replace('-', ' ')}](../../{path})"


def _header(s: dict) -> str:
    what = s.get("title") or "Interview"
    at = f" at {s['company_name']}" if s.get("company_name") else ""
    return f"# {what}{at}\n\n{s['created'][:10]} · {s['mode']} mode · {s.get('brain')}\n"


def _inputs_md(s: dict) -> str:
    parts = [_header(s)]
    if s.get("source_url"):
        parts.append(f"Posting: <{s['source_url']}>\n")
    if s.get("company"):
        parts.append(f"## Company information\n\n{s['company'].strip()}\n")
    if s.get("job_description"):
        parts.append(f"## Job description\n\n{s['job_description'].strip()}\n")
    if s.get("focus"):
        parts.append("## Handbook pages in focus\n\n" + "\n".join(f"- {_page_link(p)}" for p in s["focus"]) + "\n")
    return "\n".join(parts)


def _plan_md(s: dict) -> str:
    p = s["plan"]
    parts = [_header(s), f"## Plan\n\n{p.get('role_summary', '')}\n"]
    if p.get("topics"):
        rows = [
            f"| {t['name']} | {t['coverage']} | {', '.join(_page_link(x) for x in t.get('pages', [])) or '–'} |"
            for t in p["topics"]
        ]
        parts.append("## Topics\n\n| Topic | Handbook coverage | Pages |\n|---|---|---|\n" + "\n".join(rows) + "\n")
    if p.get("gaps"):
        rows = [f"| {g['title']} | `{g['path']}` | {g.get('status', 'suggested')} | {g['why']} |" for g in p["gaps"]]
        parts.append(
            "## Knowledge gaps\n\n| Page to create | Path | Status | Why |\n|---|---|---|---|\n" + "\n".join(rows) + "\n"
        )
    qs = "\n".join(
        f"{i + 1}. **[{q['kind']}]** {q['question']}\n   - Expected: {'; '.join(q.get('expected_points', []))}"
        for i, q in enumerate(p.get("questions", []))
    )
    parts.append(f"## Questions\n\n{qs}\n")
    return "\n".join(parts)


def transcript_md(s: dict) -> str:
    lines = [_header(s), "## Transcript\n"]
    for t in s.get("turns", []):
        who = f"Interviewer (Q{t['q'] + 1})" if t["role"] == "interviewer" else "You"
        lines.append(f"**{who}:** {t['text']}\n")
    return "\n".join(lines)


def _feedback_md(s: dict) -> str:
    f = s["feedback"]
    qs = s["plan"].get("questions", [])
    parts = [_header(s), f"## Verdict: {f['verdict']}\n\n{f['overall']}\n"]
    parts.append("## Strengths\n\n" + "\n".join(f"- {x}" for x in f.get("strengths", [])) + "\n")
    parts.append("## To improve\n\n" + "\n".join(f"- {x}" for x in f.get("improve", [])) + "\n")
    for item in f.get("questions", []):
        n = item["number"]
        q = qs[n - 1]["question"] if 0 < n <= len(qs) else ""
        review = ", ".join(_page_link(p) for p in item.get("review_pages", []))
        parts.append(
            f"### Q{n} · {item['score']}/5\n\n> {q}\n\n**Good:** {item['good']}\n\n**Missing:** {item['missing']}\n\n"
            f"**Model answer:** {item['model_answer']}\n" + (f"\n**Review:** {review}\n" if review else "")
        )
    parts.append("## Next steps\n\n" + "\n".join(f"1. {x}" for x in f.get("next_steps", [])) + "\n")
    return "\n".join(parts)
