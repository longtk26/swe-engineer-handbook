"""The files an explain drill saves next to session.json (F08), rewritten on every save.

inputs.md (the setup), transcript.md, and once the drill is over plan.md (the private brief) and feedback.md.
"""

from pathlib import Path

from .drill_prompts import AREA_NAMES
from .rounds import ENDED


def _mmss(seconds: int) -> str:
    return f"{seconds // 60}:{seconds % 60:02d}"


def _title(s: dict) -> str:
    b = (s.get("plan") or {}).get("brief") or {}
    return f"Drill: {b['title']}" if b.get("title") and s.get("state") in ENDED else s.get("title", "Drill")


def _header(s: dict) -> str:
    return f"# {_title(s)}\n\n{s['created'][:10]} · explain drill · {s.get('brain')} · {s['level']}\n"


def inputs_md(s: dict) -> str:
    return "\n".join([_header(s), f"Problem: {s.get('problem_note', '')}.\n",
                      "Think 1 min, explain 2 min out loud without code, then up to two follow-ups.\n"])


def plan_md(s: dict) -> str:
    b = s["plan"]["brief"]
    a = b["approach"]
    return "\n".join([
        _header(s),
        "## Brief\n\nThe interviewer's private brief, written before the drill and shown only after it.\n",
        f"## The problem, as read aloud\n\n> {b['spoken']}\n",
        f"## Pattern\n\n{b['pattern']}. Key insight: {b['key_insight']}\n",
        f"## Approach\n\n- Brute force: {a['brute_force']}\n- Optimal: {a['optimal']}\n- Time {a['time']}, space {a['space']}\n",
        "## Follow-ups\n\n" + "\n".join(f"- {f['question']} *{f['answer']}*" for f in b["follow_ups"]) + "\n",
        "## Rubric\n\n| Area | Strong looks like |\n|---|---|\n"
        + "\n".join(f"| {AREA_NAMES[k]} | {v} |" for k, v in b["rubric"].items() if k in AREA_NAMES) + "\n",
    ])


def transcript_md(s: dict) -> str:
    lines = [_header(s), "## Transcript\n"]
    for t in s.get("turns", []):
        who = "Interviewer" if t["role"] == "interviewer" else "You"
        lines.append(f"**{who}** ({_mmss(t['at'])}, {t['phase'].replace('_', '-')}): {t['text'] or '(nothing)'}\n")
    return "\n".join(lines)


def feedback_md(s: dict) -> str:
    f, b = s["feedback"], s["plan"]["brief"]
    areas = "\n".join(f"| {AREA_NAMES.get(a['area'], a['area'])} | {a['score']}/4 | {a['did']} | {a['missing']} |"
                      for a in f["areas"])
    fus = "\n".join(f"- **{x['question']}**\n  - You: {x['said']}\n  - Strong: {x['strong_answer']}" for x in f["follow_ups"])
    review = "\n".join(f"- [{Path(p).stem.replace('-', ' ')}](../../{p})" for p in f["review_pages"]) or "- (none)"
    nxt = "\n".join(f"- `make dsa p={x}`" for x in f["next_problems"]) or "- (none)"
    return "\n".join([
        _header(s),
        f"## Verdict: {f['verdict']}\n\n{f['overall']}\n",
        f"## Areas\n\n| Area | Score | What you did | What was missing |\n|---|---|---|---|\n{areas}\n",
        "## Strengths\n\n" + "\n".join(f"- {x}" for x in f["strengths"]) + "\n",
        "## To improve\n\n" + "\n".join(f"- {x}" for x in f["improve"]) + "\n",
        f"## Say it like this\n\n{b['say_it_like_this']}\n",
        f"## Follow-ups\n\n{fus or '- (none asked)'}\n",
        f"## Review\n\n{review}\n",
        f"## Drill next\n\n{nxt}\n",
    ])


def write(d: Path, s: dict) -> None:
    (d / "inputs.md").write_text(inputs_md(s))
    if s.get("turns"):
        (d / "transcript.md").write_text(transcript_md(s))
    if s.get("plan") and s.get("state") in ENDED:
        (d / "plan.md").write_text(plan_md(s))
    if s.get("feedback"):
        (d / "feedback.md").write_text(feedback_md(s))
