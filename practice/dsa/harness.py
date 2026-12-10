"""Runs a Python solution on every case of a tests.json, in the child process the runner starts.

    python -I harness.py <tests.json> <solution.py> <results.json>

It appends one JSON line per case to results.json as soon as the case finishes ({"actual", "ms"} or
{"error"}), so a run killed for being too slow still shows the cases before it. The runner compares the
results with the expected values. What the solution prints goes to stdout, which the runner shows as is.
"""

import importlib.util
import json
import sys
import time
import traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))  # so solutions can `from adapters import ListNode`

import adapters  # noqa: E402


def load(path: str):
    spec = importlib.util.spec_from_file_location("solution", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def where(exc: BaseException, solution: str) -> str:
    """The error, with the last line of the solution it went through."""
    frames = [f for f in traceback.extract_tb(exc.__traceback__) if Path(f.filename).resolve() == Path(solution).resolve()]
    line = f"line {frames[-1].lineno}: " if frames else ""
    return f"{line}{type(exc).__name__}: {exc}"


def convert(value, adapter, table):
    return table[adapter](value) if adapter else value


def run_case(module, spec: dict, case: dict):
    case = {**case, "args": adapters.expand(case["args"])}
    kind = spec.get("kind", "function")
    if kind == "design":
        ops, args = case["ops"], case["args"]
        obj = getattr(module, spec["class"])(*args[0])
        results = [None]
        for op, a in zip(ops[1:], args[1:]):
            results.append(getattr(obj, op)(*a))
        return results
    if kind == "roundtrip":
        first, second = (getattr(module, name) for name in spec["functions"])
        return second(first(*case["args"]))
    adapters_in = spec.get("adapters") or [None] * len(case["args"])
    args = [convert(a, ad, adapters.TO) for a, ad in zip(case["args"], adapters_in)]
    result = getattr(module, spec["function"])(*args)
    if spec.get("result") == "arg0":  # the solution changes its first argument in place
        return convert(args[0], adapters_in[0], adapters.FROM)
    return convert(result, spec.get("result_adapter"), adapters.FROM)


def main() -> None:
    tests_path, solution, out_path = sys.argv[1:4]
    spec = json.loads(Path(tests_path).read_text())
    with open(out_path, "a") as out:
        try:
            module = load(solution)
        except BaseException as e:  # a syntax error or a crash at import time
            out.write(json.dumps({"load_error": where(e, solution) or repr(e)}) + "\n")
            return
        for case in spec["cases"]:
            start = time.perf_counter()
            try:
                actual = run_case(module, spec, case)
                line = json.dumps({"actual": actual, "ms": (time.perf_counter() - start) * 1000})
            except RecursionError as e:
                line = json.dumps({"error": where(e, solution) + " (too deep: check the base case)"})
            except MemoryError as e:
                line = json.dumps({"error": where(e, solution) + " (memory limit)"})
            except Exception as e:  # includes a result that isn't plain data (json.dumps fails)
                line = json.dumps({"error": where(e, solution)})
            sys.stdout.flush()
            out.write(line + "\n")
            out.flush()


if __name__ == "__main__":
    main()
