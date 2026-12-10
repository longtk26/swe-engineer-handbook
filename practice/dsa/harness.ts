// Runs a TypeScript solution on every case of a tests.json, in the child process the runner starts.
//
//     node harness.ts <tests.json> <solution.ts> <results.json>
//
// It appends one JSON line per case to results.json as soon as the case finishes ({actual, ms} or
// {error}), so a run killed for being too slow still shows the cases before it. tests.json uses Python-style names (two_sum, get_min); here they become
// camelCase (twoSum, getMin). What the solution logs goes to stdout, which the runner shows as is.

import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FROM, TO, expand } from "./adapters.ts";

type Case = { args: any[]; ops?: string[]; expected?: unknown };
type Spec = {
  kind?: "function" | "design" | "roundtrip";
  function?: string;
  functions?: string[];
  class?: string;
  adapters?: (string | null)[];
  result_adapter?: string | null;
  result?: "return" | "arg0";
  cases: Case[];
};

const camel = (name: string) => name.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

function where(err: unknown, solution: string): string {
  if (!(err instanceof Error)) return String(err);
  const file = pathToFileURL(resolve(solution)).href;
  const hit = (err.stack ?? "").split("\n").find((l) => l.includes(file));
  const line = hit?.match(/:(\d+):\d+\)?$/)?.[1];
  return `${line ? `line ${line}: ` : ""}${err.name}: ${err.message}`;
}

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined || value === null) throw new Error(`missing export: ${what}`);
  return value;
}

function convert(value: unknown, adapter: string | null | undefined, table: typeof TO) {
  return adapter ? table[adapter](value) : value;
}

function runCase(mod: Record<string, any>, spec: Spec, c: Case): unknown {
  c = { ...c, args: expand(c.args) };
  const kind = spec.kind ?? "function";
  if (kind === "design") {
    const Cls = need(mod[spec.class!], `class ${spec.class}`);
    const ops = c.ops!;
    const obj = new Cls(...c.args[0]);
    const results: unknown[] = [null];
    for (let i = 1; i < ops.length; i++) {
      const out = need(obj[camel(ops[i])], `method ${camel(ops[i])}`).apply(obj, c.args[i]);
      results.push(out === undefined ? null : out);
    }
    return results;
  }
  if (kind === "roundtrip") {
    const [first, second] = spec.functions!.map((n) => need(mod[camel(n)], `function ${camel(n)}`));
    return second(first(...c.args));
  }
  const adaptersIn = spec.adapters ?? c.args.map(() => null);
  const args = c.args.map((a, i) => convert(a, adaptersIn[i], TO));
  const fn = need(mod[camel(spec.function!)], `function ${camel(spec.function!)}`);
  const result = fn(...args);
  if (spec.result === "arg0") return convert(args[0], adaptersIn[0], FROM);
  return convert(result, spec.result_adapter, FROM);
}

const [testsPath, solution, outPath] = process.argv.slice(2);
const spec: Spec = JSON.parse(readFileSync(testsPath, "utf8"));
let mod: Record<string, any>;
try {
  mod = await import(pathToFileURL(resolve(solution)).href);
} catch (err) {
  appendFileSync(outPath, JSON.stringify({ load_error: where(err, solution) }) + "\n");
  process.exit(0);
}
for (const c of spec.cases) {
  const start = performance.now();
  let line: string;
  try {
    const actual = runCase(mod, spec, c);
    line = JSON.stringify({ actual: actual === undefined ? null : actual, ms: performance.now() - start });
  } catch (err) {
    const deep = err instanceof RangeError && /call stack/i.test(err.message);
    line = JSON.stringify({ error: where(err, solution) + (deep ? " (too deep: check the base case)" : "") });
  }
  appendFileSync(outPath, line + "\n");
}
