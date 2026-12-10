"""The files a coding interview saves next to session.json (F08), rewritten on every save.

inputs.md (the setup and the problem), transcript.md, solution.py or solution.ts (the candidate's final code),
runs.md, and once the interview is over plan.md (the private brief) and feedback.md.
"""

from pathlib import Path

from .dsa import EXT, LANGS

ENDED = ("feedback", "feedback_failed", "done")
FENCE = {"py": "python", "ts": "typescript"}


def _mmss(seconds: int) -> str:
    return f"{seconds // 60}:{seconds % 60:02d}"


def _header(s: dict) -> str:
    hints = "hints allowed" if s.get("hints") else "hints off"
    return f"# {s.get('title') or 'Coding interview'}\n\n{s['created'][:10]} · coding mode · {s.get('brain')} · " \
           f"{LANGS[s['lang']]} · {s['minutes']} min · {hints}\n"


def _problem(s: dict) -> dict | None:
    return (s.get("plan") or {}).get("problem")


def inputs_md(s: dict) -> str:
    parts = [_header(s), f"Problem: {s.get('problem_note', '')}, {s['level']} level.\n"]
    p = _problem(s)
    if p:
        link = f" ([LeetCode]({p['leetcode']}))" if p.get("leetcode") else ""
        parts.append(f"## {p['title']}{link}\n\n{p['level']} · {p['pattern']}\n\n{p['statement']}\n")
    return "\n".join(parts)


def plan_md(s: dict) -> str:
    p, b = s["plan"]["problem"], s["plan"]["brief"]
    lang = s["lang"]
    a = b["approach"]
    clar = "\n".join(f"- {'**(open)** ' if c.get('open') else ''}{c['question']} {c['answer']}" for c in b["clarifications"])
    hints = "\n".join(f"{i}. {h}" for i, h in enumerate(b["hints"], 1))
    fups = "\n".join(f"- {f['question']} {f['answer']}" for f in b["follow_ups"])
    rubric = "\n".join(f"| {k.replace('_', ' ')} | {v} |" for k, v in b["rubric"].items())
    phases = ", ".join(f"{x['label']} {x['minutes']} min" for x in s["plan"]["phases"])
    checked = s["plan"].get("checked", {})
    return "\n".join([
        _header(s),
        "## Brief\n\nThe interviewer's private brief, written before the interview and shown only after it.\n",
        (f"Pattern: {b['pattern']}. Phases: {phases}. Tests: `{p['tests']}`, {p['total']} cases, the first "
         f"{p['visible']} shown as examples; the reference solution passed all of them "
         f"(attempt {checked.get('attempts', 1)}).\n"),
        (f"## Approach\n\n- **Brute force:** {a['brute_force']}\n- **Optimal:** {a['optimal']}\n"
         f"- **Complexity:** {a['time']} time, {a['space']} space\n"),
        f"## Clarifications\n\n{clar}\n",
        f"## Hints\n\n{hints}\n",
        f"## Follow-ups\n\n{fups}\n",
        f"## Rubric\n\n| Skill | Strong looks like |\n|---|---|\n{rubric}\n",
        f"## Reference solution\n\n```{FENCE[lang]}\n{b['reference'].rstrip()}\n```\n",
    ])


def transcript_md(s: dict) -> str:
    lines = [_header(s), "## Transcript\n"]
    for t in s.get("turns", []):
        who = "Interviewer" if t["role"] == "interviewer" else "You"
        lines.append(f"**{who}** ({_mmss(t['at'])}, {t['phase'].replace('_', '-')}): {t['text']}\n")
    return "\n".join(lines)


def runs_md(s: dict) -> str:
    lines = [_header(s), "## Runs\n"]
    for r in s.get("runs", []):
        own = f" `{r['input']}`" if r.get("input") else ""
        lines.append(f"- **{_mmss(r['at'])}**, {r['kind']}{own}: {r['summary']}")
        if r.get("details"):
            lines.append("  ```\n  " + r["details"].replace("\n", "\n  ") + "\n  ```")
    fr = s.get("final_run")
    if fr:
        lines.append(f"\n## Final code against every test case\n\n{fr['summary']}\n")
        if fr.get("details"):
            lines.append(f"```\n{fr['details']}\n```\n")
    return "\n".join(lines) + "\n"


def feedback_md(s: dict) -> str:
    f, lang = s["feedback"], s["lang"]
    skills = "\n".join(f"| {k['skill'].replace('_', ' ')} | {k['score']}/4 | {k['did']} | {k['missing']} |"
                       for k in f["skills"])
    times = "\n".join(f"| {t['label']} | {_mmss(t['spent'])} | {_mmss(t['planned'])} |" for t in s.get("phase_times", []))
    fr = s.get("final_run") or {}
    say = "\n\n".join(f"**{x['phase'].replace('_', '-')}:** {x['script']}" for x in f["say_it_like_this"])
    review = "\n".join(f"- [{Path(p).stem.replace('-', ' ')}](../../{p})" for p in f["review_pages"]) or "- (none)"
    nxt = "\n".join(f"- `make dsa p={x}`" for x in f["next_problems"]) or "- (none)"
    return "\n".join([
        _header(s),
        f"## Verdict: {f['verdict']}\n\n{f['overall']}\n",
        f"Hidden tests: {fr.get('ok', 0)}/{fr.get('judged', 0)} passed · hints used: {len(s.get('hints_given', []))}\n",
        f"## Skills\n\n| Skill | Score | What you did | What was missing |\n|---|---|---|---|\n{skills}\n",
        f"## Time per phase\n\n| Phase | Spent | Planned |\n|---|---|---|\n{times}\n",
        "## Strengths\n\n" + "\n".join(f"- {x}" for x in f["strengths"]) + "\n",
        "## To improve\n\n" + "\n".join(f"- {x}" for x in f["improve"]) + "\n",
        f"## Say it like this\n\n{say}\n",
        f"## Your final code\n\n```{FENCE[lang]}\n{s.get('code', '').rstrip()}\n```\n",
        f"## Model solution\n\n```{FENCE[lang]}\n{s['plan']['brief']['reference'].rstrip()}\n```\n",
        f"## Review\n\n{review}\n",
        f"## Problems to try next\n\n{nxt}\n",
        "## Next steps\n\n" + "\n".join(f"1. {x}" for x in f["next_steps"]) + "\n",
    ])


def write(d: Path, s: dict) -> None:
    (d / "inputs.md").write_text(inputs_md(s))
    if s.get("started_at"):
        (d / f"solution.{EXT[s['lang']]}").write_text(s.get("code", ""))
    if s.get("turns"):
        (d / "transcript.md").write_text(transcript_md(s))
    if s.get("runs") or s.get("final_run"):
        (d / "runs.md").write_text(runs_md(s))
    if s.get("plan") and s.get("state") in ENDED:
        (d / "plan.md").write_text(plan_md(s))
    if s.get("feedback"):
        (d / "feedback.md").write_text(feedback_md(s))
