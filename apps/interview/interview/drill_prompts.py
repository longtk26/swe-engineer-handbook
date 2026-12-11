"""What the explain drill asks the brain (F08), and the JSON shapes it expects back."""

import json

_STR = {"type": "string"}
_LIST = {"type": "array", "items": _STR}
_QA = {"type": "object", "properties": {"question": _STR, "answer": _STR}, "required": ["question", "answer"]}
AREAS = ["pattern", "correctness", "complexity", "clarity"]
AREA_NAMES = {"pattern": "Pattern", "correctness": "Correctness", "complexity": "Complexity", "clarity": "Clarity"}
VERDICTS = ["interview ready", "almost there", "not yet"]

BRIEF_SCHEMA = {
    "type": "object",
    "properties": {
        "title": _STR,
        "spoken": _STR,
        "pattern": _STR,
        "key_insight": _STR,
        "approach": {
            "type": "object",
            "properties": {"brute_force": _STR, "optimal": _STR, "time": _STR, "space": _STR},
            "required": ["brute_force", "optimal", "time", "space"],
        },
        "follow_ups": {"type": "array", "items": _QA},
        "rubric": {"type": "object", "properties": {a: _STR for a in AREAS}, "required": AREAS},
        "say_it_like_this": _STR,
        "pages": _LIST,
    },
    "required": ["title", "spoken", "pattern", "key_insight", "approach", "follow_ups", "rubric", "say_it_like_this",
                 "pages"],
}

TURN_SCHEMA = {
    "type": "object",
    "properties": {"action": {"type": "string", "enum": ["reply", "end"]}, "say": _STR, "note": _STR},
    "required": ["action", "say", "note"],
}

FEEDBACK_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": VERDICTS},
        "overall": _STR,
        "areas": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"area": {"type": "string", "enum": AREAS},
                               "score": {"type": "integer", "minimum": 1, "maximum": 4}, "did": _STR, "missing": _STR},
                "required": ["area", "score", "did", "missing"],
            },
        },
        "strengths": _LIST,
        "improve": _LIST,
        "follow_ups": {
            "type": "array",
            "items": {"type": "object", "properties": {"question": _STR, "said": _STR, "strong_answer": _STR},
                      "required": ["question", "said", "strong_answer"]},
        },
        "review_pages": _LIST,
        "next_problems": _LIST,
    },
    "required": ["verdict", "overall", "areas", "strengths", "improve", "follow_ups", "review_pages", "next_problems"],
}


def _pages(pages: list[dict]) -> str:
    return "\n".join(f"- {p['path']} | {p['title']} | {p['tldr'][:140]}" for p in pages) or "(none written yet)"


def brief(source: str, level: str, pages: list[dict]) -> str:
    return f"""You are preparing an explain drill for a candidate practising coding interviews. In the drill the
candidate hears a problem, thinks for one minute, then explains their approach and its complexity out loud for
two minutes, without writing code. Then you ask one or two follow-ups. Prepare the interviewer's private brief;
don't run the drill.

## The problem
{source}

## Write the brief
- title: the problem's short name.
- spoken: the problem as the interviewer reads it aloud: three to five plain sentences in your own words, then one
  small example said in words ("For example, given the numbers two, seven, eleven and fifteen and a target of
  nine, the answer is the first two positions."). Never copy LeetCode's text. No markdown, no code, no symbols a
  voice can't read. Don't hint at the pattern or the data structure.
- pattern: the pattern a strong candidate spots, e.g. "sliding window" or "BFS on a grid".
- key_insight: the one observation that unlocks the optimal approach, in one sentence.
- approach: brute_force (one or two sentences with its cost), optimal (three to five sentences: what to keep,
  how each step goes, why it's correct), time and space in Big-O.
- follow_ups: exactly two, each with a short strong answer: first a question that probes the candidate's own
  approach (an edge case, why it's correct, a part that's easy to get wrong), then a variant (a constraint
  change, a stream instead of an array, less memory, a {level} twist).
- rubric: what strong looks like in each area: pattern (names the pattern and why it fits), correctness (an
  approach that works, edge cases named), complexity (time and space, both justified), clarity (a structure the
  listener can follow: restate, brute force, better approach, complexity, edge cases).
- say_it_like_this: a model two-minute explanation as one spoken script, 180-260 words, in the first person, plain
  spoken English with no markdown: restate the problem in a sentence, give the brute force and its cost, the key
  insight, walk through the optimal approach on the example, state time and space with reasons, name two edge cases.
- pages: the handbook pages that teach this pattern, only from this list (paths exactly as given):
{_pages(pages)}

Reply with only the JSON object."""


def interviewer_system() -> str:
    return """You are Alex, a senior engineer running a short explain drill: the candidate explains how they would
solve a coding problem, out loud and without code, and you ask follow-ups. The candidate is practising for real
interviews, so behave like a real interviewer.

Everything you put in "say" is read aloud by a text-to-speech voice:
- plain spoken English: no markdown, lists, code or emoji; say Big-O as "O of n log n"
- at most three short sentences, about 50 words; one question at a time

How you run it:
- Never teach, never say whether the approach is right, never describe the brief's solution.
- Ask the follow-ups from your brief, in order. You may reword the first so it fits what the candidate said, or,
  if their approach has a clear gap, ask about that gap instead.
- The candidate's words come from speech-to-text and can contain recognition errors: read past them and never
  comment on them.

Every message from the drill app is an instruction in square brackets. Reply with only one JSON object:
{"action": ..., "say": ..., "note": ...}"""


def turn_explained(b: dict, explanation: str, think: int, spoke: int) -> str:
    private = {k: b[k] for k in ("pattern", "key_insight", "approach", "follow_ups", "rubric")}
    return f"""[The candidate has explained their approach]
The problem, as you read it: "{b["spoken"]}"

Your private brief, never read out:
{json.dumps(private, indent=1, ensure_ascii=False)}

They thought for {think} seconds, then spoke for {spoke} seconds (two minutes were allowed). What they said:
"{explanation or "(nothing)"}"

Ask your first follow-up now, with action "reply". If they said nothing useful, ask them to walk you through how
they would start instead. "note" is your private note on what the explanation showed about the pattern,
correctness, complexity and clarity."""


def turn_answer(said: str, last: bool) -> str:
    what = ("That was the answer to your last follow-up. Thank them in one sentence, say the written feedback is on "
            "its way, and reply with action \"end\"." if last else
            "Ask your second follow-up with action \"reply\", or, if the drill has shown enough, thank them and end.")
    return f"""[The candidate answered your follow-up]
They said: "{said or "(nothing)"}"

{what} "note" is your private note on what the answer showed."""


def feedback(b: dict, facts: str, transcript: str, notes: str, pages: list[dict], problems: list[str]) -> str:
    private = {k: b[k] for k in ("title", "pattern", "key_insight", "approach", "follow_ups", "rubric")}
    return f"""You ran an explain drill: the candidate heard a problem, thought for a minute, explained their approach
out loud in two minutes without code, then answered follow-ups. Score the explanation honestly and usefully.

## Your brief
{json.dumps(private, indent=1, ensure_ascii=False)}

## What happened (measured by the app)
{facts}

## Transcript (the candidate's words come from speech-to-text and may contain recognition errors)
{transcript}

## Your private notes
{notes or "(none)"}

## Write
- areas: exactly four entries: pattern (spotted and named the pattern, said why it fits), correctness (an approach
  that works, edge cases), complexity (time and space, justified), clarity (a structure a listener can follow,
  within the two minutes). score 1-4: 1 = strong no, 2 = no, 3 = yes, 4 = strong yes. "did": what they did, with
  specifics; "missing": what a strong explanation had that theirs didn't.
- verdict: "interview ready", "almost there" or "not yet". overall: two or three sentences.
- strengths and improve: one to three items each.
- follow_ups: each follow-up you asked, a one-sentence summary of what they said, and a strong answer.
- review_pages: handbook pages to study, only from this list: {json.dumps([p["path"] for p in pages])}.
- next_problems: one to three problem slugs to drill next on the same pattern, only from this list:
  {json.dumps(problems)}.
Base everything only on what actually happened. Reply with only the JSON object."""
