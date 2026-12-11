"""Run DSA problems against their tests, locally, in Python or TypeScript (F08).

    python3 -I runner.py run two-sum [--lang py|ts] [--fresh]   one problem (creates the stub the first time)
    python3 -I runner.py section 02 [--lang py|ts]                every problem you've started in a section
    python3 -I runner.py review [-n 3]                            the problems you solved longest ago

Each run starts a child process (harness.py or harness.ts) with a time limit, a CPU limit, a memory limit
and, where the system allows it, no network. When every case passes, the problem is marked
"✅ solved (date)" in its section README and the track's Problems line is counted again.

    python3 -I runner.py check --tests <tests.json> --solution <file> [--lang ts] [--seconds 5] [--cases 0,1]

`check` is for the interview app: it runs any code against any tests file (a problem's, or one the
interviewer wrote for an unseen problem) and prints the result as JSON. It never touches the READMEs.
A case without "expected" is the candidate's own input: the result shows what came back, unjudged.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import re
import resource
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent  # practice/dsa
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT))
from adapters import expand  # noqa: E402

REPO = ROOT.parents[1]
TRACK = REPO / "concepts" / "dsa"
EXT = {"py": "py", "ts": "ts"}
WALL_SECONDS = 10  # the whole run, all cases together
CPU_SECONDS = 10
PY_MEMORY = 1024 * 1024 * 1024  # bytes of address space for Python
SLOW_MS = 1000  # a case slower than this gets a hint about complexity
NODE_HEAP_MB = 512  # V8 reserves a lot of address space, so Node gets a heap limit instead

TODO, ATTEMPTED, SOLVED = "⬜ todo", "🟡 attempted", "✅ solved"


# ---- Finding problems ----------------------------------------------------------------------------


def problem_dir(slug: str) -> Path:
    hits = sorted(ROOT.glob(f"[0-9][0-9]-*/{slug}/tests.json"))
    if not hits:
        raise SystemExit(
            f"no problem folder for '{slug}' yet. Problem folders are added with each section's pages; "
            f"the folder name is the problem's LeetCode slug, as in its link."
        )
    return hits[0].parent


def frontmatter(path: Path) -> dict[str, str]:
    m = re.match(r"---\n(.*?)\n---\n", path.read_text(), re.S)
    meta = {}
    for line in (m.group(1).splitlines() if m else []):
        key, _, value = line.partition(":")
        meta[key.strip()] = value.strip()
    return meta


# ---- Stubs ---------------------------------------------------------------------------------------

NODE_TYPES = ("ListNode", "TreeNode", "RandomListNode", "Node")


def stub(spec: dict, lang: str, title: str) -> str:
    body = spec.get("stub", {}).get(lang)
    if body is None:
        sig = spec["signature"][lang]
        body = f"{sig}:\n    pass\n" if lang == "py" else f"export {sig} {{\n  throw new Error(\"not implemented\");\n}}\n"
    used = [t for t in NODE_TYPES if re.search(rf"\b{t}\b", body)]
    if lang == "py":
        head = f'"""{title}: see problem.md."""\n\n'
        if " | " in body:  # `ListNode | None` in a signature needs this before Python 3.10
            head += "from __future__ import annotations\n\n"
        if used:
            head += f"from adapters import {', '.join(used)}\n\n"
        return head + "\n" + body
    head = f"// {title}: see problem.md.\n\n"
    if used:
        head += f'import {{ {", ".join(used)} }} from "../../adapters.ts";\n\n'
    return head + body


# ---- Running -------------------------------------------------------------------------------------


def _network_isolation() -> list[str]:
    """`unshare -rn` gives the child an empty network namespace, when user namespaces are allowed."""
    if shutil.which("unshare") is None:
        return []
    ok = subprocess.run(["unshare", "-rn", "true"], capture_output=True).returncode == 0
    return ["unshare", "-rn"] if ok else []


def _limits(lang: str, cpu: int = CPU_SECONDS):
    def apply():
        resource.setrlimit(resource.RLIMIT_CPU, (cpu, cpu + 1))
        if lang == "py":
            try:
                resource.setrlimit(resource.RLIMIT_AS, (PY_MEMORY, PY_MEMORY))
            except (ValueError, OSError):  # macOS refuses this limit: run without it, the CPU and time limits still hold
                pass

    return apply


def execute(tests: Path, solution: Path, lang: str, seconds: int = WALL_SECONDS) -> dict:
    """Runs the harness; returns {"results": [...]} or {"load_error"} / {"crash"}, plus "stdout".
    seconds limits both the wall time and the CPU time of the whole run."""
    with tempfile.TemporaryDirectory(prefix="dsa-") as tmp:
        out = Path(tmp) / "results.json"
        if lang == "py":
            cmd = [sys.executable, "-I", "-B", str(ROOT / "harness.py")]  # -B: no __pycache__ in problem folders
        else:
            if shutil.which("node") is None:
                raise SystemExit("node not found: TypeScript solutions need Node 22 or later")
            cmd = ["node", f"--max-old-space-size={NODE_HEAP_MB}", "--disable-warning=ExperimentalWarning",
                   "--stack-size=4000", str(ROOT / "harness.ts")]
        cmd = _network_isolation() + cmd + [str(tests), str(solution), str(out)]
        try:
            proc = subprocess.run(cmd, cwd=tmp, capture_output=True, text=True, timeout=seconds,
                                  preexec_fn=_limits(lang, seconds))
        except subprocess.TimeoutExpired as e:
            return {**_read_results(out), "stdout": _text(e.stdout),
                    "crash": f"time limit: the run took more than {seconds} s (an endless loop, or too slow)"}
        report = _read_results(out)
        report["stdout"] = proc.stdout
        if "load_error" not in report and len(report["results"]) < len(json.loads(tests.read_text())["cases"]):
            reason = proc.stderr.strip().splitlines()[-1:] or [f"exit code {proc.returncode}"]
            if proc.returncode in (-9, -24, 137, 152):  # killed by the CPU limit
                reason = [f"CPU limit: more than {seconds} s of computing"]
            elif "MemoryError" in proc.stderr or "heap out of memory" in proc.stderr:
                reason = ["memory limit: the solution used too much memory"]
            report["crash"] = reason[0]
        return report


def _read_results(path: Path) -> dict:
    lines = [json.loads(line) for line in path.read_text().splitlines() if line.strip()] if path.exists() else []
    if lines and "load_error" in lines[0]:
        return {"load_error": lines[0]["load_error"], "results": []}
    return {"results": lines}


def _text(b) -> str:
    return b.decode(errors="replace") if isinstance(b, bytes) else (b or "")


def _canon(x) -> str:
    return json.dumps(x, sort_keys=True)


def _close(a, b, tol=1e-5) -> bool:
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return math.isclose(a, b, rel_tol=tol, abs_tol=tol)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(_close(x, y, tol) for x, y in zip(a, b))
    return a == b


def same(actual, expected, mode: str) -> bool:
    if mode == "float":
        return _close(actual, expected)
    if mode in ("unordered", "nested_unordered") and isinstance(actual, list) and isinstance(expected, list):
        if mode == "nested_unordered":
            actual = [sorted(x, key=_canon) if isinstance(x, list) else x for x in actual]
            expected = [sorted(x, key=_canon) if isinstance(x, list) else x for x in expected]
        return sorted(map(_canon, actual)) == sorted(map(_canon, expected))
    return actual == expected


def grade(spec: dict, report: dict) -> list[dict]:
    """One row per case: passed, the case, what came back, and the time."""
    mode = spec.get("compare", "exact")
    rows = []
    for case, res in zip(spec["cases"], report.get("results", [])):
        wanted = expand(case.get("expected_any", [case.get("expected")]))
        ok = "error" not in res and any(same(res.get("actual"), w, mode) for w in wanted)
        rows.append({"ok": ok, "case": case, **res})
    return rows


def _short(x, limit: int = 160) -> str:
    s = json.dumps(x)
    return s if len(s) <= limit else s[: limit - 1] + "…"


def show(title: str, lang: str, spec: dict, report: dict, rows: list[dict]) -> None:
    print(f"\n{title} ({'Python' if lang == 'py' else 'TypeScript'})")
    if report.get("stdout", "").strip():
        out = report["stdout"].rstrip()
        print("  your output:\n    " + "\n    ".join(out.splitlines()[:30]) + ("\n    …" if out.count("\n") >= 30 else ""))
    if "load_error" in report:
        print(f"  ✗ the solution didn't load: {report['load_error']}")
        return
    for i, r in enumerate(rows, 1):
        c = r["case"]
        if r["ok"]:
            slow = "   slow: probably worse than the expected complexity" if r["ms"] > SLOW_MS else ""
            print(f"  ✓ case {i:<2} {r['ms']:8.2f} ms{slow}")
            continue
        shown = {"ops": c["ops"], "args": c["args"]} if "ops" in c else c["args"]
        print(f"  ✗ case {i:<2} input    {_short(shown)}")
        wanted = c.get("expected_any") or c.get("expected")
        print(f"            expected {'one of ' if 'expected_any' in c else ''}{_short(wanted)}")
        print(f"            got      {r['error'] if 'error' in r else _short(r.get('actual'))}")
    total = len(spec["cases"])
    if "crash" in report:
        print(f"  ✗ case {len(rows) + 1:<2} stopped: {report['crash']}")
        if total - len(rows) > 1:
            print(f"    ({total - len(rows) - 1} later case(s) not run; the last cases test the largest inputs)")
    passed = sum(r["ok"] for r in rows)
    print(f"  {passed}/{total} passed" + (" — solved!" if passed == total else ""))


# ---- Status in the READMEs -----------------------------------------------------------------------


def _row_pattern(title: str) -> re.Pattern:
    return re.compile(rf"^(\| \d+ \| \[{re.escape(title)}\]\(.*\| )([^|]*?)( \|)$", re.M)


def mark(section: str, title: str, solved: bool) -> str | None:
    """Sets the problem's status in the section README; returns the new status, or None if unchanged."""
    readme = TRACK / section / "README.md"
    text = readme.read_text()
    m = _row_pattern(title).search(text)
    if m is None:
        print(f"  (no row for '{title}' in {readme.relative_to(REPO)}: status not updated)")
        return None
    current = m.group(2).strip()
    if solved:
        new = f"{SOLVED} ({dt.date.today().isoformat()})"
    elif current.startswith(TODO):
        new = ATTEMPTED
    else:
        return None  # a failed run never takes back a solved mark
    readme.write_text(text[: m.start(2)] + new + text[m.end(2):])
    count_problems()
    return new


def problem_rows() -> list[dict]:
    rows = []
    for readme in sorted(TRACK.glob("[0-9][0-9]-*/README.md")):
        for m in re.finditer(r"^\| \d+ \| \[(.+?)\]\(https://leetcode\.com/problems/([^/)]+)/?\).*\| (.*?) \| (.*?) \|$",
                             readme.read_text(), re.M):
            cells = [c.strip() for c in m.group(0).strip("|").split("|")]
            rows.append({"section": readme.parent.name, "title": m.group(1), "slug": m.group(2),
                         "core": cells[3] == "●", "status": m.group(4).strip()})
    return rows


def count_problems() -> None:
    rows = problem_rows()
    solved = [r for r in rows if r["status"].startswith(SOLVED)]
    core = [r for r in rows if r["core"]]
    line = f"**Problems:** {len(solved)}/{len(rows)} solved (core {sum(r['core'] for r in solved)}/{len(core)})"
    readme = TRACK / "README.md"
    readme.write_text(re.sub(r"^\*\*Problems:\*\*.*$", line, readme.read_text(), count=1, flags=re.M))


# ---- Commands ------------------------------------------------------------------------------------


def run_one(slug: str, lang: str, fresh: bool = False, solution: Path | None = None, as_json: bool = False,
            no_mark: bool = False) -> bool:
    folder = problem_dir(slug)
    spec = json.loads((folder / "tests.json").read_text())
    title = frontmatter(folder / "problem.md").get("title", slug)
    own = solution is None
    path = solution or folder / f"solution.{EXT[lang]}"
    if own and fresh and path.exists():
        prev = path.with_name(f"solution.prev.{EXT[lang]}")
        path.replace(prev)
        print(f"Moved your last solution to {prev.relative_to(REPO)}.")
    if own and not path.exists():
        path.write_text(stub(spec, lang, title))
        print(f"Created {path.relative_to(REPO)}. Read problem.md, write your solution, then run the same command again.")
        return False
    report = execute(folder / "tests.json", path, lang)
    rows = grade(spec, report)
    passed = bool(rows) and len(rows) == len(spec["cases"]) and all(r["ok"] for r in rows)
    if as_json:
        print(json.dumps({"problem": slug, "lang": lang, "passed": passed, "report": report,
                          "cases": [{k: v for k, v in r.items() if k != "case"} | {"args": r["case"].get("args")} for r in rows]}))
    else:
        show(title, lang, spec, report, rows)
    if own and not no_mark:
        new = mark(folder.parent.name, title, passed)
        if new and not as_json:
            print(f"  status: {new}")
    return passed


def check(tests: Path, solution: Path, lang: str, seconds: int, only: list[int] | None) -> bool:
    """Runs a solution against a tests file (all cases, or the ones listed) and prints JSON."""
    spec = json.loads(tests.read_text())
    if only is not None:
        spec["cases"] = [spec["cases"][i] for i in only if 0 <= i < len(spec["cases"])]
    with tempfile.TemporaryDirectory(prefix="dsa-check-") as tmp:
        subset = Path(tmp) / "tests.json"
        subset.write_text(json.dumps(spec))
        report = execute(subset, solution, lang, seconds)
    rows = grade(spec, report)
    judged = [r for r in rows if "expected" in r["case"] or "expected_any" in r["case"]]
    total = sum("expected" in c or "expected_any" in c for c in spec["cases"])
    passed = len(judged) == total and all(r["ok"] for r in judged) and "load_error" not in report and "crash" not in report
    cases = []
    for r in rows:
        c = r["case"]
        row = {"args": c.get("args"), "ms": r.get("ms")}  # large inputs stay in their short $range form
        if "ops" in c:
            row["ops"] = c["ops"]
        if "error" in r:
            row["error"] = r["error"]
        else:
            row["actual"] = r.get("actual")
        if "expected" in c or "expected_any" in c:
            row["ok"] = r["ok"]
            row["expected"] = c.get("expected_any") or c.get("expected")
        cases.append(row)
    print(json.dumps({"passed": passed, "judged": total, "ok": sum(r["ok"] for r in judged), "cases": cases,
                      "stdout": report.get("stdout", "")[-4000:], "load_error": report.get("load_error"),
                      "crash": report.get("crash"), "not_run": len(spec["cases"]) - len(rows)}))
    return passed


def run_section(number: str, lang: str) -> None:
    folders = sorted(ROOT.glob(f"{number}-*/*/tests.json"))
    if not folders:
        raise SystemExit(f"no problem folders in section {number} yet")
    started = [f.parent for f in folders if (f.parent / f"solution.{EXT[lang]}").exists()]
    if not started:
        print(f"No {lang} solutions in section {number} yet. Start one with: make dsa p={folders[0].parent.name}")
        return
    results = {f.name: run_one(f.name, lang) for f in started}
    print(f"\nSection {number}: {sum(results.values())}/{len(results)} of your solutions pass "
          f"({len(folders)} problems in the section have tests).")


def review(n: int) -> None:
    solved = [r for r in problem_rows() if r["status"].startswith(SOLVED)]
    if not solved:
        print("Nothing solved yet.")
        return
    date = lambda r: (re.search(r"\d{4}-\d{2}-\d{2}", r["status"]) or [""])[0]  # noqa: E731
    print("Solved longest ago; solve them again from a blank stub:")
    for r in sorted(solved, key=date)[:n]:
        print(f"  {date(r)}  {r['title']:<45} make dsa p={r['slug']} fresh=1")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("run")
    r.add_argument("slug")
    r.add_argument("--lang", choices=EXT, default="py")
    r.add_argument("--fresh", action="store_true", help="move your solution aside and start from a blank stub")
    r.add_argument("--solution", type=Path, help="run this file instead of the problem's solution (never marks)")
    r.add_argument("--json", action="store_true")
    r.add_argument("--no-mark", action="store_true")
    c = sub.add_parser("check", help="run any code against any tests file and print JSON (the interview app)")
    c.add_argument("--tests", type=Path, required=True)
    c.add_argument("--solution", type=Path, required=True)
    c.add_argument("--lang", choices=EXT, default="py")
    c.add_argument("--seconds", type=int, default=WALL_SECONDS)
    c.add_argument("--cases", help="comma-separated case indexes, counted from 0")
    s = sub.add_parser("section")
    s.add_argument("number")
    s.add_argument("--lang", choices=EXT, default="py")
    v = sub.add_parser("review")
    v.add_argument("-n", type=int, default=3)
    a = ap.parse_args()
    if a.cmd == "run":
        ok = run_one(a.slug, a.lang, a.fresh, a.solution.resolve() if a.solution else None, a.json, a.no_mark)
        sys.exit(0 if ok or not a.json else 1)
    if a.cmd == "check":
        only = [int(x) for x in a.cases.split(",") if x.strip()] if a.cases else None
        sys.exit(0 if check(a.tests.resolve(), a.solution.resolve(), a.lang, a.seconds, only) else 1)
    if a.cmd == "section":
        run_section(a.number.zfill(2), a.lang)
    else:
        review(a.n)


if __name__ == "__main__":
    main()
