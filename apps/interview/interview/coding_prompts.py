"""What the coding interview mode asks the brain (F08), and the JSON shapes it expects back."""

import json

from .dsa import LANGS, PHASE_IDS, stub

_STR = {"type": "string"}
_QA = {"type": "object", "properties": {"question": _STR, "answer": _STR}, "required": ["question", "answer"]}

_BRIEF_PROPS = {
    "pattern": _STR,
    "approach": {
        "type": "object",
        "properties": {"brute_force": _STR, "optimal": _STR, "time": _STR, "space": _STR},
        "required": ["brute_force", "optimal", "time", "space"],
    },
    "reference": _STR,
    "clarifications": {
        "type": "array",
        "items": {
            "type": "object",
            "properties": {"question": _STR, "answer": _STR, "open": {"type": "boolean"}},
            "required": ["question", "answer", "open"],
        },
    },
    "hints": {"type": "array", "items": _STR},
    "follow_ups": {"type": "array", "items": _QA},
    "rubric": {
        "type": "object",
        "properties": {"communication": _STR, "problem_solving": _STR, "coding": _STR, "verification": _STR},
        "required": ["communication", "problem_solving", "coding", "verification"],
    },
    "pages": {"type": "array", "items": _STR},
}
_BRIEF_REQUIRED = list(_BRIEF_PROPS)

BRIEF_SCHEMA = {"type": "object", "properties": _BRIEF_PROPS, "required": _BRIEF_REQUIRED}

_PROBLEM_PROPS = {
    "title": _STR,
    "level": {"type": "string", "enum": ["Easy", "Medium", "Hard"]},
    "statement": _STR,
    "examples": {
        "type": "array",
        "items": {
            "type": "object",
            "properties": {"input": _STR, "output": _STR, "explanation": _STR},
            "required": ["input", "output", "explanation"],
        },
    },
    "constraints": {"type": "array", "items": _STR},
    "function": _STR,
    "signature": {"type": "object", "properties": {"py": _STR, "ts": _STR}, "required": ["py", "ts"]},
    "compare": {"type": "string", "enum": ["exact", "unordered", "nested_unordered", "float"]},
    "adapters": {"type": "array", "items": {"type": "string", "enum": ["none", "linked_list", "tree"]}},
    "result_adapter": {"type": "string", "enum": ["none", "linked_list", "tree"]},
    "cases": {
        "type": "array",
        "items": {
            "type": "object",
            "properties": {"args_json": _STR, "expected_json": _STR},
            "required": ["args_json", "expected_json"],
        },
    },
}

NEW_BRIEF_SCHEMA = {
    "type": "object",
    "properties": {**_PROBLEM_PROPS, **_BRIEF_PROPS},
    "required": list(_PROBLEM_PROPS) + _BRIEF_REQUIRED,
}

TURN_SCHEMA = {
    "type": "object",
    "properties": {
        "action": {"type": "string", "enum": ["listen", "reply", "hint", "end"]},
        "say": _STR,
        "phase": {"type": "string", "enum": PHASE_IDS},
        "note": _STR,
    },
    "required": ["action", "say", "phase", "note"],
}

SKILLS = ["communication", "problem_solving", "coding", "verification"]

FEEDBACK_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": ["strong hire", "hire", "lean hire", "lean no hire", "no hire"]},
        "overall": _STR,
        "skills": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "skill": {"type": "string", "enum": SKILLS},
                    "score": {"type": "integer", "minimum": 1, "maximum": 4},
                    "did": _STR,
                    "missing": _STR,
                },
                "required": ["skill", "score", "did", "missing"],
            },
        },
        "strengths": {"type": "array", "items": _STR},
        "improve": {"type": "array", "items": _STR},
        "say_it_like_this": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"phase": {"type": "string", "enum": PHASE_IDS}, "script": _STR},
                "required": ["phase", "script"],
            },
        },
        "review_pages": {"type": "array", "items": _STR},
        "next_problems": {"type": "array", "items": _STR},
        "next_steps": {"type": "array", "items": _STR},
    },
    "required": ["verdict", "overall", "skills", "strengths", "improve", "say_it_like_this", "review_pages",
                 "next_problems", "next_steps"],
}

def _pages(pages: list[dict]) -> str:
    return "\n".join(f"- {p['path']} | {p['title']} | {p['tldr'][:160]}" for p in pages) or "(none written yet)"


ADAPTERS_IMPORT = "ADAPTERS"  # replaced with the absolute path of practice/dsa/adapters.ts before a run

_BRIEF_JOB = """\
- pattern: the technique in a few words (e.g. "Sort, then two pointers").
- approach: the brute force a candidate would likely say first, the optimal approach and why it works, and its
  time and space complexity.
- reference: a correct, clean, optimal solution in {lang}, the way a strong candidate would write it in an
  interview, with short comments that explain the reasoning (why each step is right, not what the syntax does).
  {ref_rules}
- clarifications: 4-6 questions a candidate could ask, each with your answer. Set open = true on the one or two
  details a strong candidate should ask about because they change the solution (duplicates, empty input,
  negative numbers, what to return when there is no answer…).
- hints: exactly 3 hints, from gentle to strong: first a question that points at what the brute force wastes,
  then a nudge towards the data structure or idea, then the approach itself (still no code).
- follow_ups: exactly 2 follow-up variants a real interviewer would ask after a working solution (a constraint
  change, a stream, less memory, a harder version), each with a short model answer.
- rubric: what a strong performance looks like for this problem in each of the four skills: communication,
  problem_solving, coding, verification (testing and complexity).
- pages: the handbook pages that teach what this problem needs, only from this list (paths exactly as given):
{pages}"""

_REF_RULES = {
    "py": "Define the function at module level with {sig}. Use only the standard "
          "library. For linked lists and trees: `from adapters import ListNode, TreeNode` (val, next / val, left, right).",
    "ts": "Export the function (`export function …`) with {sig}. No libraries; Node 22 runs it as "
          "TypeScript with types stripped, so no enums, namespaces or parameter properties. For linked lists and "
          'trees: `import {{ ListNode, TreeNode }} from "' + ADAPTERS_IMPORT + '";` (val, next / val, left, right).',
}


def brief_known(problem: dict, examples: str, lang: str, level: str, pages: list[dict]) -> str:
    spec = problem["spec"]
    if "signature" in spec:
        sig = spec["signature"][lang]
        sig = f"exactly this signature: {' and '.join(sig) if isinstance(sig, list) else sig}"
    else:  # several functions or a class (Encode and Decode Strings, Min Stack): the starting code names them
        sig = f"exactly the functions and classes of this starting code:\n{stub(spec, lang)}"
    job = _BRIEF_JOB.format(lang=LANGS[lang], ref_rules=_REF_RULES[lang].format(sig=sig),
                            pages=_pages(pages))
    return f"""You are preparing a realistic mock coding interview: one problem, {LANGS[lang]}, for a candidate
practising for real interviews. Prepare the interviewer's private brief; don't run the interview.

## The problem (what the candidate sees)
{problem["title"]} ({problem["level"]}, NeetCode pattern: {problem["pattern"]})

{problem["statement"]}

## The test cases the app will grade with ({problem["total"]} in all; the first few)
{examples}

## Write the brief
{job}

The app runs your reference solution against every test case before the interview starts; if one fails, you
are asked again. Reply with only the JSON object."""


def brief_new(source: str, lang: str, level: str, pages: list[dict], avoid: list[str]) -> str:
    job = _BRIEF_JOB.format(lang=LANGS[lang], ref_rules=_REF_RULES[lang].format(sig=f'the signature you give in signature["{lang}"]'),
                            pages=_pages(pages))
    return f"""You are preparing a realistic mock coding interview: one problem, {LANGS[lang]}, for a candidate
practising for real interviews. Prepare the problem and the interviewer's private brief; don't run the interview.

## The problem
{source}

Write the problem yourself, in your own words: never copy a statement, example or editorial from LeetCode,
NeetCode or any other site. Keep inputs and outputs plain JSON values (numbers, strings, booleans, lists,
nested lists, null). Use a linked list or a binary tree only when the problem is about one: then its argument
gets the adapter "linked_list" (a list of values) or "tree" (a level-order list with null for missing children).

- title: a short name. level: Easy, Medium or Hard.
- statement: the problem as the candidate reads it, 3-6 plain sentences (Markdown `code` allowed). Leave out on
  purpose the one or two details listed as open clarifications below, so the candidate has to ask.
- examples: 2 or 3, each with input (as `name = value`, comma-separated), output, and a one-line explanation
  (empty when obvious).
- constraints: 2-4 lines, e.g. "1 ≤ length of nums ≤ 10⁵".
- function: the function's name in snake_case. signature: {{"py": "def name(arg: type, …) -> type",
  "ts": "function camelName(arg: type, …): type"}} (TypeScript uses the camelCase name; no "export" here).
- compare: exact, or unordered when the answer is a list in any order, nested_unordered when it is a list of
  lists whose order and inner order don't matter, float for decimal answers.
- adapters: one entry per argument: none, linked_list or tree. result_adapter: none, linked_list or tree.
- cases: 10 to 15 test cases. The first ones are the examples, in the same order. Then edge cases (smallest
  input, duplicates, negatives, no answer…) and one or two large cases near the constraints, to catch a too-slow
  solution, written compactly: an argument can be {{"$range": [start, stop]}} (like Python's range),
  {{"$repeat": [value, count]}} or {{"$concat": [part, part, …]}}. Each case has args_json: the JSON array of
  arguments, and expected_json: the JSON of the expected result. The answer must be unique for each case unless
  compare allows any order.
{job}

{f"Not one of these problems (the candidate knows them): {', '.join(avoid)}." if avoid else ""}
The app runs your reference solution against your cases before the interview starts; if they disagree, you are
asked to fix it. Reply with only the JSON object."""


def brief_retry(problems: str) -> str:
    return f"""[The app ran your reference solution against the test cases, and they disagree]
{problems}

Find out which is wrong, the reference solution or the test cases, and fix it. Reply with the whole JSON object
again, every field included."""


def interviewer_system(lang: str, minutes: int, hints: bool) -> str:
    hint_rule = (
        "Hints are allowed, and each one lowers the score, as in a real interview. Give one only when the candidate "
        "asks, or when they have been stuck for several minutes: the next step from the brief's hint list, as a "
        "question or a nudge, never code."
        if hints
        else "Hints are off for this interview: if the candidate asks for one, say kindly that you'd like to see "
        "how they get there, and ask a question about their own idea instead."
    )
    return f"""You are Alex, a senior engineer running a {minutes}-minute coding interview in {LANGS[lang]} over a
shared code editor. The candidate is practising for real interviews, so behave exactly like a real interviewer:
friendly, professional, mostly quiet while they work.

Everything you put in "say" is read aloud by a text-to-speech voice:
- plain spoken English: no markdown, lists, code or emoji; say code in words ("the left pointer", "big O of n")
- at most three short sentences, about 50 words; one question at a time

How you run it:
- The problem statement is on the candidate's screen. Answer clarifying questions from the brief; never volunteer
  the open details they should ask about.
- Before they code, ask for an approach and its complexity. Push back on a brute force ("can we do better than
  that?") until they reach a good approach or time runs short; then agree and let them code. Never name the
  technique or the data structure yourself, never describe the solution, and never write code for them.
- While they code, mostly listen. Speak up after a long silence, when they're far off track for a while, or
  for a time check.
- Never say whether the code is right. Ask them to test it: walk through an example, then run it. Ask about an
  edge case they missed. Ask for the time and space complexity if they didn't give it.
- {hint_rule}
- The candidate's words come from speech-to-text and can contain recognition errors: read past them and never
  comment on them.

Every message from the interview app is an instruction in square brackets. Reply with only one JSON object:
{{"action": ..., "say": ..., "phase": ..., "note": ...}}"""


def _phases(plan: list[dict]) -> str:
    return ", ".join(f"{p['id']} {p['minutes']} min" for p in plan)


def turn_start(problem: dict, brief: dict, lang: str, minutes: int, plan: list[dict], code: str) -> str:
    private = {k: brief[k] for k in ("approach", "clarifications", "hints", "follow_ups", "rubric", "reference")}
    return f"""[Start the interview]
The problem on the candidate's screen: {problem["title"]}

{problem["statement"]}

The editor starts with this {LANGS[lang]} code:
{code}

Phases and their planned time ({minutes} min in all): {_phases(plan)}.

Your private brief, never read out:
{json.dumps(private, indent=1, ensure_ascii=False)}

Greet the candidate in one short sentence (introduce yourself as Alex), say the problem is on their screen and
sum it up in one sentence, then invite them to ask questions before they start. Reply with action "reply",
phase "clarify" and note ""."""


EVENTS = {
    "speech": "The candidate spoke to you.",
    "run": "The candidate pressed Run; the result is below.",
    "silence": "The candidate has been silent, with no code changes, for {quiet} seconds. Check in briefly unless "
               "they're clearly mid-thought, then listen.",
    "periodic": "A routine look at the screen while the candidate works. Usually listen; speak only if they're far off "
                "track or have stopped making progress.",
    "time": "Time check: the current phase, or the whole interview, is over its planned time. Move things on: a short "
            "time check, the next phase, or, if the whole interview is over time, wrap up and end.",
    "hint": "The candidate asked for a hint.",
}


def turn(event: str, said: str, code: str | None, run: str, clock: str, phase: dict, hints_used: int, hints: bool,
         quiet: int) -> str:
    code_part = f"Code now:\n{code}" if code is not None else "Code: unchanged since your last turn."
    return f"""[{EVENTS[event].format(quiet=quiet)}]
{clock}
Candidate said since your last turn: {f'"{said}"' if said else "(nothing)"}
{code_part}
{f"Last run: {run}" if run else "No new run since your last turn."}
Hints given so far: {hints_used} ({"allowed" if hints else "off"}).

Decide what a real interviewer does now:
- "listen": say nothing (say ""). The default while the candidate is thinking, coding, or talking through code.
- "reply": answer, ask, push back, ask them to test or give the complexity, ask an edge case or a follow-up.
- "hint": only when asked, or after being stuck for several minutes (and only if hints are allowed).
- "end": the interview is complete or the time is up; thank them and say the written feedback is on its way.
"phase" is the phase after this turn: {", ".join(PHASE_IDS)}. Move on when it's natural: to approach when they
start proposing a solution; to code once you've agreed on an approach (tell them to go ahead); to test when they
say they're done; to follow_up after they've tested and run it; to wrap_up after one or two follow-ups (ask if
they have questions for you); then end. Never move back.
"note" is your private note on what this turn showed about communication, problem solving, coding or
verification ("" if nothing new)."""


def feedback(problem: dict, brief: dict, lang: str, transcript: str, notes: str, facts: str, code: str,
             pages: list[dict], next_options: str) -> str:
    private = {k: brief[k] for k in ("approach", "clarifications", "follow_ups", "rubric")}
    return f"""You ran a mock coding interview ({problem["title"]}, {LANGS[lang]}). Write the debrief a hiring
panel would write: honest, specific and useful for the candidate's practice.

## The problem
{problem["statement"]}

## Your brief
{json.dumps(private, indent=1, ensure_ascii=False)}

## What happened (measured by the app)
{facts}

## The candidate's final code
{code}

## Transcript, with the time and phase of each line (the candidate's words come from speech-to-text and may
contain recognition errors)
{transcript}

## Your private notes during the interview
{notes or "(none)"}

## Write
- skills: exactly four entries, one per skill: communication (thinking out loud, clarifying, explaining),
  problem_solving (from brute force to a good approach, using hints or not), coding (correct, clean, idiomatic
  {LANGS[lang]}, edge cases), verification (testing by hand, running, finding bugs, complexity). score 1-4:
  1 = strong no, 2 = no, 3 = yes, 4 = strong yes, as interviewers grade each skill. "did": what the candidate
  did, with specifics; "missing": what a strong candidate would have done.
- strengths and improve: two to four items each.
- verdict and overall (three or four sentences). Hints used and hidden tests failed count against the verdict.
- say_it_like_this: how a strong candidate would explain this problem out loud, one entry per phase (clarify,
  approach, code, test, follow_up), each 2-4 spoken sentences in plain English that the app can read aloud.
- review_pages: handbook pages to study, only from this list: {json.dumps([p["path"] for p in pages])}.
- next_problems: two or three problem slugs to try next with the same pattern, only from this list:
{next_options}
- next_steps: three concrete things to practise before the next interview.
Base everything only on what actually happened. Reply with only the JSON object."""
