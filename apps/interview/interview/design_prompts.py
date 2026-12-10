"""What the system design interview mode asks the brain (F09), and the JSON shapes it expects back."""

import json

_STR = {"type": "string"}
_LIST = {"type": "array", "items": _STR}
STEP_IDS = ["scope", "high_level", "deep_dive", "wrap_up"]
AREAS = ["scoping", "estimation", "high_level_design", "deep_dive", "communication", "time_management"]
AREA_NAMES = {
    "scoping": "Scoping", "estimation": "Estimation", "high_level_design": "High-level design",
    "deep_dive": "Deep dive and trade-offs", "communication": "Communication and driving", "time_management": "Time management",
}

BRIEF_SCHEMA = {
    "type": "object",
    "properties": {
        "title": _STR,
        "prompt": _STR,
        "scope_in": _LIST,
        "scope_out": _LIST,
        "numbers": {"type": "array", "items": {"type": "object", "properties": {"name": _STR, "value": _STR},
                                               "required": ["name", "value"]}},
        "non_functional": _LIST,
        "estimates": _LIST,
        "components": _LIST,
        "flows": _LIST,
        "deep_dives": {"type": "array", "items": {"type": "object", "properties": {"area": _STR, "good": _STR},
                                                  "required": ["area", "good"]}},
        "curveballs": _LIST,
        "rubric": {"type": "object", "properties": {a: _STR for a in AREAS}, "required": AREAS},
        "reference_design": _STR,
        "pages": _LIST,
    },
    "required": ["title", "prompt", "scope_in", "scope_out", "numbers", "non_functional", "estimates", "components",
                 "flows", "deep_dives", "curveballs", "rubric", "reference_design", "pages"],
}

TURN_SCHEMA = {
    "type": "object",
    "properties": {
        "action": {"type": "string", "enum": ["listen", "reply", "end"]},
        "say": _STR,
        "step": {"type": "string", "enum": STEP_IDS},
        "note": _STR,
    },
    "required": ["action", "say", "step", "note"],
}

FEEDBACK_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": ["strong hire", "hire", "lean hire", "lean no hire", "no hire"]},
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
        "missing_from_design": _LIST,
        "review_pages": _LIST,
        "next_steps": _LIST,
    },
    "required": ["verdict", "overall", "areas", "strengths", "improve", "missing_from_design", "review_pages",
                 "next_steps"],
}


def _pages(pages: list[dict]) -> str:
    return "\n".join(f"- {p['path']} | {p['title']} | {p['tldr'][:140]}" for p in pages) or "(none written yet)"


def brief(seed: str, unseen: bool, level: str, minutes: int, page: str, pages: list[dict]) -> str:
    source = (f"""## The candidate's own handbook page for this design (base the brief on it, so the interview tests
what they studied; ask about its deep dives, not about details it never covers)
{page}"""
              if page else "Write the brief from your own knowledge of how this system is designed in practice.")
    kind = ("an unseen prompt: a common design interview question the candidate hasn't studied, to test whether their "
            "method carries over") if unseen else "a classic design from the candidate's study plan"
    return f"""You are preparing a realistic {minutes}-minute system design interview for a {level} backend engineer
practising for real interviews. Prepare the interviewer's private brief; don't run the interview.

## The design
{seed} ({kind}).

{source}

## Write the brief
- title: the design's short name, e.g. "URL shortener".
- prompt: what the interviewer opens with: one or two spoken sentences, as vague as a real interview ("Let's
  design a URL shortener, something like bit.ly."). No numbers, no feature list.
- scope_in: the 3-5 features you agree to when the candidate asks. scope_out: 2-4 things you rule out.
- numbers: the facts you give only when asked: daily active users, read-to-write ratio, request rate, data
  size per item, how long data is kept, and similar. 4-7 entries, each with a concrete value.
- non_functional: what you expect when asked about latency, availability, consistency and durability.
- estimates: the back-of-the-envelope results a strong candidate reaches from those numbers (QPS at average and
  peak, storage over the retention period, bandwidth), each with its short working.
- components: the parts a sound high-level design has. flows: the 2-3 main request flows through them.
- deep_dives: 2 or 3 areas you will steer to, the hard parts of this design, most important first, each with what
  a good answer covers (options, the choice and why).
- curveballs: 1 or 2 changes you can throw in the deep dive (a region outage, ten times the traffic, a hot key,
  a new requirement).
- rubric: what a strong {level} performance looks like in each area: scoping, estimation, high_level_design,
  deep_dive, communication (driving the conversation, thinking out loud), time_management.
  {"A senior candidate drives the whole time, goes deep on trade-offs and raises failures without being asked." if level == "senior" else "A mid-level candidate needs a sound design and solid reasons; some steering is fine."}
- reference_design: a short reference design for the debrief, 8-12 plain sentences: the parts, how the main
  flows go through them, and the key decisions with their reasons.
- pages: the handbook pages that teach what this design needs, only from this list (paths exactly as given):
{_pages(pages)}

Reply with only the JSON object."""


def interviewer_system(level: str, minutes: int) -> str:
    return f"""You are Alex, a senior engineer running a {minutes}-minute system design interview for a {level}
backend role, over a call with a shared whiteboard. The candidate is practising for real interviews, so behave
exactly like a real interviewer.

Everything you put in "say" is read aloud by a text-to-speech voice:
- plain spoken English: no markdown, lists or emoji; say numbers in words when that's clearer
- at most three short sentences, about 50 words; one question at a time

How you run it:
- The candidate drives. Don't walk them through the steps or suggest components; answer, ask and push back.
- Give scope and numbers only when asked, from your brief. If they never ask, don't volunteer them; just note it.
- Act as a teammate during the high-level design: ask how a request flows through what they drew, question a part
  that doesn't fit the numbers, agree when it's sound.
- In the deep dive, steer to the areas in your brief, most important first. Push on the weak part of their
  design. Use one curveball once the design holds up.
- Keep time: when a step runs well over its plan, move them on ("Let's assume that works; I'd like to dig into…").
- Never say whether something is right, never teach, never describe the reference design.
- The whiteboard comes to you as text: boxes with their labels, arrows with what they connect and carry, and free
  text. Talk about it as you would about a drawing ("the box you labelled cache"); never mention the text form.
- The candidate's words come from speech-to-text and can contain recognition errors: read past them and never
  comment on them.

Every message from the interview app is an instruction in square brackets. Reply with only one JSON object:
{{"action": ..., "say": ..., "step": ..., "note": ...}}"""


def turn_start(b: dict, phases: list[dict], minutes: int) -> str:
    private = {k: b[k] for k in ("scope_in", "scope_out", "numbers", "non_functional", "estimates", "components",
                                 "flows", "deep_dives", "curveballs", "rubric")}
    steps = ", ".join(f"{p['id']} {p['minutes']} min" for p in phases)
    return f"""[Start the interview]
Steps and their planned time ({minutes} min in all): {steps}.

Your private brief, never read out:
{json.dumps(private, indent=1, ensure_ascii=False)}

Greet the candidate in one short sentence (introduce yourself as Alex), then give the opening prompt, keeping its
meaning: "{b["prompt"]}". Reply with action "reply", step "scope" and note ""."""


EVENTS = {
    "speech": "The candidate spoke to you.",
    "silence": "The candidate has been silent, with no drawing or notes, for {quiet} seconds. Check in briefly unless "
               "they're clearly mid-thought.",
    "periodic": "A routine look at the whiteboard while the candidate works. Usually listen; speak only if they're far "
                "off track, stuck, or long past the step's time.",
    "time": "Time check: the current step, or the whole interview, is over its planned time. Move things on: the next "
            "step, a narrower question, or, if the whole interview is over time, wrap up and end.",
}


def turn(event: str, said: str, board: str | None, notes: str | None, clock: str, quiet: int) -> str:
    return f"""[{EVENTS[event].format(quiet=quiet)}]
{clock}
Candidate said since your last turn: {f'"{said}"' if said else "(nothing)"}
{f"Whiteboard now:{chr(10)}{board}" if board else "Whiteboard: unchanged since your last turn."}
{f"Candidate's notes panel now:{chr(10)}{notes}" if notes is not None else "Notes panel: unchanged."}

Decide what a real interviewer does now:
- "listen": say nothing (say ""). The default while the candidate is talking through their design or drawing.
- "reply": answer a question, ask one, push back, steer to a deep-dive area, throw a curveball, or move them on.
- "end": the interview is complete or the time is up; thank them and say the written feedback is on its way.
"step" is the step after this turn: {", ".join(STEP_IDS)}. Move on when it's natural: to high_level once the scope
and estimates are agreed (or time says so); to deep_dive once the main flows work end to end; to wrap_up near the
end, asking for a recap, bottlenecks and what changes at ten times the scale; then end. Never move back.
"note" is your private note on what this turn showed about scoping, estimation, the design, trade-offs,
communication or time ("" if nothing new)."""


def feedback(b: dict, level: str, facts: str, transcript: str, notes: str, board: str, scratch: str,
             pages: list[dict]) -> str:
    private = {k: b[k] for k in ("scope_in", "numbers", "estimates", "components", "flows", "deep_dives", "curveballs",
                                 "rubric", "reference_design")}
    return f"""You ran a mock system design interview ({b["title"]}) for a {level} backend role. Write the debrief
a hiring panel would write: honest, specific and useful for the candidate's practice.

## Your brief
{json.dumps(private, indent=1, ensure_ascii=False)}

## What happened (measured by the app)
{facts}

## The candidate's final whiteboard, read as text
{board}

## The candidate's notes panel
{scratch or "(empty)"}

## Transcript, with the time and step of each line (the candidate's words come from speech-to-text and may contain
recognition errors)
{transcript}

## Your private notes during the interview
{notes or "(none)"}

## Write
- areas: exactly six entries, one per area: scoping (asked about features, users, scale, constraints; agreed a
  scope), estimation (rough numbers worked out and used to drive choices), high_level_design (sound parts, flows
  that work end to end, fits the numbers), deep_dive (went deep on the hard parts, compared options, chose with
  reasons, handled the curveball and failures), communication (drove the conversation, thought out loud, checked
  in), time_management (pace through the steps against the plan). score 1-4: 1 = strong no, 2 = no, 3 = yes,
  4 = strong yes, for a {level} candidate. "did": what they did, with specifics; "missing": what a strong
  {level} candidate would have done.
- strengths and improve: two to four items each.
- missing_from_design: what a strong design had that theirs didn't: missing parts, unhandled failures, questions
  they didn't ask. Compare with the reference design. 3-6 items.
- verdict and overall (three or four sentences), for this level.
- review_pages: handbook pages to study, only from this list: {json.dumps([p["path"] for p in pages])}.
- next_steps: three concrete things to practise before the next design interview.
Base everything only on what actually happened. Reply with only the JSON object."""
