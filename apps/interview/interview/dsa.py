"""The DSA track for coding interviews (F08): the problem catalogue, problem folders, and running code.

Problems come from the section READMEs' problem tables; a problem has tests when practice/dsa/ has a folder
for it. Code always runs through practice/dsa/runner.py (`check`), in a child process with a time limit, a
memory limit and, where the system allows it, no network. Nothing here ever marks a problem solved.
"""

import json
import random
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from . import handbook
from .config import REPO

TRACK = REPO / "concepts" / "dsa"
PRACTICE = REPO / "practice" / "dsa"
RUNNER = PRACTICE / "runner.py"
RUN_SECONDS = 5  # an interview run: all cases together
EXT = {"py": "py", "ts": "ts"}
LANGS = {"py": "Python", "ts": "TypeScript"}
LEVELS = ("easy", "medium", "hard")

# The phases of a coding interview and their share of a 45-minute interview (F08).
PHASES = [
    ("clarify", "Problem and clarify", 4),
    ("approach", "Approach", 8),
    ("code", "Code", 20),
    ("test", "Test", 5),
    ("follow_up", "Follow-up", 5),
    ("wrap_up", "Wrap-up", 3),
]
PHASE_IDS = [p[0] for p in PHASES]

# The title cell can end with a "([free version](…))" link for LeetCode Premium problems.
_ROW = re.compile(r"^\| (\d+) \| \[(.+?)\]\((https://leetcode\.com/problems/([^/)]+)/?)\)[^|]*\|(.*)\|$", re.MULTILINE)


def phase_plan(minutes: int) -> list[dict]:
    """Minutes per phase, scaled from the 45-minute plan; the last phase takes what rounding leaves."""
    out, used = [], 0
    for i, (pid, label, base) in enumerate(PHASES):
        m = minutes - used if i == len(PHASES) - 1 else max(1, round(base * minutes / 45))
        out.append({"id": pid, "label": label, "minutes": m})
        used += m
    return out


# ---- The catalogue -------------------------------------------------------------------------------


def problems() -> list[dict]:
    """Every problem in the track's section READMEs, in order, with whether it has tests."""
    out = []
    for readme in sorted(TRACK.glob("[0-9][0-9]-*/README.md")):
        section = readme.parent.name
        for m in _ROW.finditer(readme.read_text()):
            cells = [c.strip() for c in m.group(5).split("|")]
            if len(cells) < 5:
                continue
            level, core, pattern, key_idea, status = cells[:5]
            folder = PRACTICE / section / m.group(4)
            out.append(
                {
                    "section": section,
                    "title": m.group(2),
                    "slug": m.group(4),
                    "leetcode": m.group(3),
                    "level": level,
                    "core": core == "●",
                    "pattern": pattern,
                    "key_idea": key_idea,
                    "status": status,
                    "has_tests": (folder / "tests.json").is_file(),
                }
            )
    return out


def find(slug: str) -> dict | None:
    return next((p for p in problems() if p["slug"] == slug), None)


def pick_studied(level: str) -> tuple[dict, str]:
    """An unsolved problem with tests from a section where you've solved at least one problem.

    When nothing is solved yet, any unsolved problem with tests from a section whose pages are written.
    Returns the problem and a note on how it was chosen."""
    all_ = problems()
    solved_sections = {p["section"] for p in all_ if p["status"].startswith("✅")}
    written = {Path(p.path).parent.name for p in handbook.pages() if p.track == "dsa"}
    pool = [p for p in all_ if p["has_tests"] and not p["status"].startswith("✅") and p["section"] in solved_sections]
    note = "an unsolved problem from a section where you've solved at least one"
    if not pool:
        pool = [p for p in all_ if p["has_tests"] and not p["status"].startswith("✅") and p["section"] in written]
        note = "nothing is solved yet, so an unsolved problem from a section whose pages are written"
    if not pool:
        raise ValueError("no unsolved problem with tests yet: choose Unseen or A specific problem")
    at_level = [p for p in pool if p["level"].lower() == level]
    if not at_level:
        note += f" (none at {level} level, so another level)"
    return random.choice(at_level or pool), note


def pages() -> list[dict]:
    """The DSA track's written pages, for the brief and the debrief's pages to review."""
    return [{"path": p.path, "title": p.title, "tldr": p.tldr} for p in handbook.pages() if p.track == "dsa"]


# ---- A problem folder ----------------------------------------------------------------------------


def folder(p: dict) -> Path:
    return PRACTICE / p["section"] / p["slug"]


def statement(md: str) -> str:
    """problem.md without its front matter, title, Follow-up (the interviewer asks it) and Notes."""
    text = re.sub(r"\A---.*?\n---\n", "", md, flags=re.DOTALL)
    text = re.sub(r"^# .*\n", "", text, count=1, flags=re.MULTILINE)
    text = re.sub(r"\n## (Follow-up|Notes)\b.*?(?=\n## |\Z)", "", text, flags=re.DOTALL)
    return text.strip()


def example_count(md: str) -> int:
    """The examples in problem.md are the first cases in tests.json, in the same order."""
    return len(re.findall(r"^\d+\. Input:", md, re.MULTILINE))


def load_known(p: dict) -> dict:
    """The public part of a problem that has a folder: statement, signature, how many cases are examples."""
    d = folder(p)
    md = (d / "problem.md").read_text()
    spec = json.loads((d / "tests.json").read_text())
    return {
        "title": p["title"],
        "slug": p["slug"],
        "section": p["section"],
        "level": p["level"],
        "pattern": p["pattern"],
        "leetcode": p["leetcode"],
        "statement": statement(md),
        "visible": max(1, example_count(md)),
        "total": len(spec["cases"]),
        "tests": str((d / "tests.json").relative_to(REPO)),
        "spec": {k: v for k, v in spec.items() if k != "cases"},
    }


def statement_from_brief(b: dict) -> str:
    """The problem as shown to the candidate, for a problem the interviewer wrote."""
    ex = []
    for i, e in enumerate(b.get("examples", []), 1):
        lines = [f"{i}. Input: `{e['input']}`", f"   Output: `{e['output']}`"]
        if e.get("explanation"):
            lines.append(f"   {e['explanation']}")
        ex.append("\n".join(lines))
    cons = "\n".join(f"- {c}" for c in b.get("constraints", []))
    parts = [f"## Problem\n\n{b['statement'].strip()}", "## Examples\n\n" + "\n\n".join(ex)]
    if cons:
        parts.append(f"## Constraints\n\n{cons}")
    return "\n\n".join(parts)


NODE_TYPES = ("ListNode", "TreeNode", "RandomListNode", "Node")


def stub(spec: dict, lang: str) -> str:
    """The starting code: the function signature, as on an interview pad."""
    body = spec.get("stub", {}).get(lang)
    if body is None:
        sigs = spec["signature"][lang]
        sigs = sigs if isinstance(sigs, list) else [sigs]
        if lang == "py":
            body = "\n\n".join(f"{s}:\n    pass\n" for s in sigs)
        else:
            body = "\n".join(f'export {s} {{\n  throw new Error("not implemented");\n}}\n' for s in sigs)
    used = [t for t in NODE_TYPES if re.search(rf"\b{t}\b", body)]
    if not used:
        return body
    if lang == "py":
        return f"from adapters import {', '.join(used)}\n\n\n{body}"
    return f'import {{ {", ".join(used)} }} from "{PRACTICE / "adapters.ts"}";\n\n{body}'


# ---- Running code --------------------------------------------------------------------------------


def run(code: str, lang: str, tests: Path, cases: list[int] | None = None, seconds: int = RUN_SECONDS) -> dict:
    """Runs code against a tests file (all cases, or the indexes given) through runner.py check."""
    with tempfile.TemporaryDirectory(prefix="interview-run-") as tmp:
        sol = Path(tmp) / f"solution.{EXT[lang]}"
        sol.write_text(code)
        cmd = [sys.executable, "-I", str(RUNNER), "check", "--tests", str(tests), "--solution", str(sol),
               "--lang", lang, "--seconds", str(seconds)]
        if cases is not None:
            cmd += ["--cases", ",".join(map(str, cases))]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=seconds + 20, check=False)
    try:
        return json.loads(proc.stdout.strip().splitlines()[-1])
    except (json.JSONDecodeError, IndexError):
        return {"passed": False, "judged": 0, "ok": 0, "cases": [], "stdout": "", "load_error": None, "not_run": 0,
                "crash": (proc.stderr.strip().splitlines() or ["the runner failed"])[-1][:300]}


def run_own(code: str, lang: str, spec: dict, args: list) -> dict:
    """Runs code on the candidate's own input: no expected value, so the result shows what came back."""
    with tempfile.TemporaryDirectory(prefix="interview-own-") as tmp:
        tests = Path(tmp) / "tests.json"
        tests.write_text(json.dumps({**{k: v for k, v in spec.items() if k != "cases"}, "cases": [{"args": args}]}))
        return run(code, lang, tests)


def summary(r: dict) -> str:
    """One line about a run, for the interviewer and runs.md."""
    if r.get("load_error"):
        return f"the code didn't load: {r['load_error']}"
    judged = r.get("judged", 0)
    text = f"{r.get('ok', 0)}/{judged} cases passed" if judged else "ran on the candidate's own input"
    if r.get("crash"):
        text += f"; stopped: {r['crash']}"
    return text


def short(x, limit: int = 200) -> str:
    s = json.dumps(x)
    return s if len(s) <= limit else s[: limit - 1] + "…"


def details(r: dict, limit: int = 4) -> str:
    """The cases that failed (or, for own input, what came back), compactly, for the interviewer."""
    lines = []
    for i, c in enumerate(r.get("cases", []), 1):
        if c.get("ok") is True:
            continue
        got = c.get("error") or short(c.get("actual"))
        want = f" expected {short(c['expected'])}" if "expected" in c else ""
        lines.append(f"case {i}: input {short(c.get('args'))}{want}, got {got}")
        if len(lines) == limit:
            break
    if r.get("stdout", "").strip():
        lines.append("printed: " + r["stdout"].strip()[-400:])
    return "\n".join(lines)
