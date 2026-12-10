"""The files a system design interview saves next to session.json (F09), rewritten on every save.

inputs.md (the setup), transcript.md (with the notes panel), whiteboard.excalidraw (opens again in Excalidraw),
and once the interview is over plan.md (the private brief) and feedback.md. whiteboard.svg, an image of the
final drawing, is written by design.save_board when the page sends it.
"""

import json
from pathlib import Path

from . import whiteboard
from .design_prompts import AREA_NAMES
from .rounds import ENDED

LEVELS = {"mid": "mid-level", "senior": "senior"}


def _mmss(seconds: int) -> str:
    return f"{seconds // 60}:{seconds % 60:02d}"


def _title(s: dict) -> str:
    b = (s.get("plan") or {}).get("brief") or {}
    return f"System design: {b.get('title') or s.get('case_title') or 'interview'}"


def _header(s: dict) -> str:
    return f"# {_title(s)}\n\n{s['created'][:10]} · system design mode · {s.get('brain')} · {LEVELS[s['level']]} · " \
           f"{s['minutes']} min\n"


def inputs_md(s: dict) -> str:
    parts = [_header(s), f"Case: {s.get('case_note', '')}.\n"]
    if s.get("opening"):
        parts.append(f"## Opening prompt\n\n> {s['opening']}\n")
    return "\n".join(parts)


def plan_md(s: dict) -> str:
    b = s["plan"]["brief"]
    li = lambda xs: "\n".join(f"- {x}" for x in xs) or "- (none)"
    steps = ", ".join(f"{x['label']} {x['minutes']} min" for x in s["plan"]["phases"])
    source = f"Based on [{Path(s['plan']['page']).stem.replace('-', ' ')}](../../{s['plan']['page']})." if s["plan"].get("page") \
        else "Written from the interviewer's own knowledge (no handbook page for this design yet)."
    return "\n".join([
        _header(s),
        (f"## Brief\n\nThe interviewer's private brief, written before the interview and shown only after it. {source} "
         f"Steps: {steps}.\n"),
        f"Opening: \"{b['prompt']}\"\n",
        f"## Scope\n\nIn:\n\n{li(b['scope_in'])}\n\nOut:\n\n{li(b['scope_out'])}\n",
        "## Numbers, given only when asked\n\n| Fact | Value |\n|---|---|\n"
        + "\n".join(f"| {n['name']} | {n['value']} |" for n in b["numbers"]) + "\n",
        f"## Non-functional requirements\n\n{li(b['non_functional'])}\n",
        f"## Estimates\n\n{li(b['estimates'])}\n",
        f"## A sound high-level design\n\nParts:\n\n{li(b['components'])}\n\nFlows:\n\n{li(b['flows'])}\n",
        "## Deep dives\n\n" + "\n".join(f"- **{d['area']}:** {d['good']}" for d in b["deep_dives"]) + "\n",
        f"## Curveballs\n\n{li(b['curveballs'])}\n",
        "## Rubric\n\n| Area | Strong looks like |\n|---|---|\n"
        + "\n".join(f"| {AREA_NAMES[k]} | {v} |" for k, v in b["rubric"].items() if k in AREA_NAMES) + "\n",
        f"## Reference design\n\n{b['reference_design']}\n",
    ])


def transcript_md(s: dict) -> str:
    lines = [_header(s), "## Transcript\n"]
    for t in s.get("turns", []):
        who = "Interviewer" if t["role"] == "interviewer" else "You"
        lines.append(f"**{who}** ({_mmss(t['at'])}, {t['phase'].replace('_', '-')}): {t['text']}\n")
    if s.get("scratch", "").strip():
        lines.append(f"## Your notes\n\n```\n{s['scratch'].rstrip()}\n```\n")
    if s.get("board"):
        lines.append(f"## Your whiteboard, read as text\n\n{whiteboard.text(whiteboard.describe(s['board']))}\n")
    return "\n".join(lines)


def feedback_md(s: dict) -> str:
    f = s["feedback"]
    areas = "\n".join(f"| {AREA_NAMES.get(a['area'], a['area'])} | {a['score']}/4 | {a['did']} | {a['missing']} |"
                      for a in f["areas"])
    times = "\n".join(f"| {t['label']} | {_mmss(t['spent'])} | {_mmss(t['planned'])} |" for t in s.get("phase_times", []))
    review = "\n".join(f"- [{Path(p).stem.replace('-', ' ')}](../../{p})" for p in f["review_pages"]) or "- (none)"
    board = "![Your final whiteboard](whiteboard.svg)\n" if (Path(s.get("_dir", "")) / "whiteboard.svg").is_file() else ""
    return "\n".join([
        _header(s),
        f"## Verdict: {f['verdict']}\n\n{f['overall']}\n",
        f"## Areas\n\n| Area | Score | What you did | What was missing |\n|---|---|---|---|\n{areas}\n",
        f"## Time per step\n\n| Step | Spent | Planned |\n|---|---|---|\n{times}\n",
        "## Strengths\n\n" + "\n".join(f"- {x}" for x in f["strengths"]) + "\n",
        "## To improve\n\n" + "\n".join(f"- {x}" for x in f["improve"]) + "\n",
        "## What a strong design had that yours didn't\n\n" + "\n".join(f"- {x}" for x in f["missing_from_design"]) + "\n",
        board,
        f"## Reference design\n\n{s['plan']['brief']['reference_design']}\n",
        f"## Review\n\n{review}\n",
        "## Next steps\n\n" + "\n".join(f"1. {x}" for x in f["next_steps"]) + "\n",
    ])


def write(d: Path, s: dict) -> None:
    (d / "inputs.md").write_text(inputs_md(s))
    if s.get("turns"):
        (d / "transcript.md").write_text(transcript_md(s))
    if s.get("board"):
        scene = {"type": "excalidraw", "version": 2, "source": "handbook-interview", "elements": s["board"],
                 "appState": {"viewBackgroundColor": "#ffffff"}, "files": {}}
        (d / "whiteboard.excalidraw").write_text(json.dumps(scene, ensure_ascii=False) + "\n")
    if s.get("plan") and s.get("state") in ENDED:
        (d / "plan.md").write_text(plan_md(s))
    if s.get("feedback"):
        (d / "feedback.md").write_text(feedback_md({**s, "_dir": str(d)}))
