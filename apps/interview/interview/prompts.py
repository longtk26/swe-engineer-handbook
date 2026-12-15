"""What the interview app asks the brain, and the JSON shapes it expects back."""

import json

PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "role_summary": {"type": "string"},
        "topics": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "why": {"type": "string"},
                    "coverage": {"type": "string", "enum": ["covered", "partial", "missing"]},
                    "pages": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["name", "why", "coverage", "pages"],
            },
        },
        "gaps": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "topic": {"type": "string"},
                    "why": {"type": "string"},
                    "title": {"type": "string"},
                    "track": {"type": "string"},
                    "section": {"type": "string"},
                    "path": {"type": "string"},
                },
                "required": ["topic", "why", "title", "track", "section", "path"],
            },
        },
        "questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "topic": {"type": "string"},
                    "kind": {"type": "string", "enum": ["warm-up", "technical", "design", "behavioral", "company"]},
                    "question": {"type": "string"},
                    "pages": {"type": "array", "items": {"type": "string"}},
                    "expected_points": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["topic", "kind", "question", "pages", "expected_points"],
            },
        },
    },
    "required": ["role_summary", "topics", "gaps", "questions"],
}

TURN_SCHEMA = {
    "type": "object",
    "properties": {
        "action": {"type": "string", "enum": ["ask", "follow_up", "clarify", "next", "end"]},
        "say": {"type": "string"},
        "note": {"type": "string"},
        "score": {"type": "integer", "minimum": 0, "maximum": 5},
    },
    "required": ["action", "say", "note", "score"],
}

FEEDBACK_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": ["strong hire", "hire", "lean hire", "lean no hire", "no hire"]},
        "overall": {"type": "string"},
        "strengths": {"type": "array", "items": {"type": "string"}},
        "improve": {"type": "array", "items": {"type": "string"}},
        "questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "number": {"type": "integer"},
                    "score": {"type": "integer", "minimum": 1, "maximum": 5},
                    "good": {"type": "string"},
                    "missing": {"type": "string"},
                    "model_answer": {"type": "string"},
                    "review_pages": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["number", "score", "good", "missing", "model_answer", "review_pages"],
            },
        },
        "next_steps": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["verdict", "overall", "strengths", "improve", "questions", "next_steps"],
}

DRAFT_SCHEMA = {
    "type": "object",
    "properties": {"path": {"type": "string"}, "summary": {"type": "string"}},
    "required": ["path", "summary"],
}


def plan_job(title: str, company: str, jd: str, n: int, index: str, roadmap: str) -> str:
    return f"""You are preparing a realistic mock job interview for one candidate. Plan it; don't run it.

## The role
{title or "(not given: infer it from the job description)"}

## Company information (pasted by the candidate)
{company or "(none)"}

## Job description (pasted by the candidate)
{jd}

## The candidate's knowledge base
The candidate studies from a personal handbook. Written pages (path | title | status | TL;DR):
{index}

Planned structure of each track, including pages not written yet (marked not-started):
{roadmap}

## Your job
1. topics: the topics this interview will most likely probe: hard skills and concepts the job description names
   or implies, plus what the company context suggests (domain, scale, product). For each, "why" quotes or
   paraphrases the job description, and "coverage" says how well the written pages cover it: covered, partial or
   missing. "pages" lists the written pages that help (paths exactly as above), or is empty.
2. gaps: topics the interview needs that no written page covers well enough. For each, propose one handbook page
   to create. Prefer a concept already planned in a track's tables: use that section's folder (NN-name, lowercase,
   hyphenated, e.g. 12-message-brokers) and a lowercase-hyphenated file name. Otherwise pick the best track and
   section. path = concepts/<track>/<NN-section>/<file>.md, and it must not be a written page. At most 6 gaps,
   most important first. No gaps for soft skills or facts about the company.
3. questions: exactly {n} questions, in the order an interviewer at this company would ask them. Start with one
   short warm-up about the candidate's background. Then mostly technical questions on the topics (conceptual and
   practical; one design or scenario question if the role is mid-level or above), one or two behavioral questions
   tied to the role or the company's values, and a company or role question only if it fits. Each question is
   spoken aloud: one or two sentences, no code. "pages" lists the handbook pages it draws on (written paths, or a
   gap's path). "expected_points" lists 2-4 points a strong answer covers.
4. role_summary: two sentences on the role and what the interview will focus on.

Reply with only the JSON object."""


def plan_handbook(title: str, n: int, references: str) -> str:
    return f"""You are preparing a spoken mock technical interview that tests one candidate on what they studied.

## Interview focus
{title or "A backend / software engineering interview"}

## What the candidate studied (their own handbook pages)
{references}

## Your job
1. questions: exactly {n} questions an experienced interviewer would ask to check real understanding of these
   pages: why and how, trade-offs, what goes wrong in production, and one scenario question that combines
   pages. No trivia, no "define X" one-liners, no questions answered word for word by a TL;DR. Each question is
   spoken aloud: one or two sentences, no code. Order them from easier to harder. "kind" is technical or design.
   "pages" lists the page paths it draws on. "expected_points" lists 2-4 points a strong answer covers.
2. topics: one entry per page or theme, with coverage "covered" and its pages.
3. gaps: an empty list.
4. role_summary: one sentence on what the interview covers.

Reply with only the JSON object."""


def plan_focus(focus: str, n: int, index: str, roadmap: str) -> str:
    return f"""You are preparing a spoken mock technical interview for one candidate. Plan it; don't run it.

## What the candidate wants to be interviewed on
{focus}

## The candidate's knowledge base
The candidate studies from a personal handbook. Written pages (path | title | status | TL;DR):
{index}

Planned structure of each track, including pages not written yet (marked not-started):
{roadmap}

## Your job
The candidate didn't pick pages: you choose what to ask from the focus above and their handbook.
1. topics: the topics a real interviewer would probe for this focus (seniority, stack and domain it names or
   implies), most important first. For each, "why" says why it matters for this focus, and "coverage" says how
   well the written pages cover it: covered, partial or missing. "pages" lists the written pages that help (paths
   exactly as above), or is empty. Prefer topics the written pages cover: the interview tests what they studied.
2. gaps: topics this focus needs that no written page covers well enough. For each, propose one handbook page to
   create. Prefer a concept already planned in a track's tables: use that section's folder (NN-name, lowercase,
   hyphenated, e.g. 12-message-brokers) and a lowercase-hyphenated file name. Otherwise pick the best track and
   section. path = concepts/<track>/<NN-section>/<file>.md, and it must not be a written page. At most 6 gaps,
   most important first. No gaps for soft skills.
3. questions: exactly {n} questions an experienced interviewer would ask for this focus, ordered from easier to
   harder. Draw most of them from the written pages; at most a quarter from gaps. Test real understanding: why and
   how, trade-offs, what goes wrong in production, and one scenario or design question that combines topics if
   the focus is mid-level or above. Add one behavioral question only if the focus asks for it. No trivia, no
   "define X" one-liners. Each question is spoken aloud: one or two sentences, no code. "pages" lists the
   handbook pages it draws on (written paths, or a gap's path). "expected_points" lists 2-4 points a strong
   answer covers.
4. role_summary: two sentences on what the interview will cover and why those topics fit the focus.

Reply with only the JSON object."""


def interviewer_system(title: str, company: str) -> str:
    who = f"an interviewer at {company}" if company else "a senior engineer running interviews"
    return f"""You are Alex, {who}, running a spoken mock interview for the role "{title or "software engineer"}".
The candidate is practising for a real interview, so behave exactly like a real interviewer would.

Everything you put in "say" is read aloud by a text-to-speech voice:
- plain spoken English: no markdown, lists, code, URLs or emoji; say symbols in words ("big O of n log n")
- at most three short sentences, about 60 words
- one question at a time

Be friendly but professional. React neutrally ("Okay, thanks.", "Got it."): never say whether an answer was right,
never teach, never reveal an answer during the interview. The candidate's answers come from speech-to-text and can
contain recognition errors: read past them and never comment on them.

Every message from the interview app is an instruction in square brackets. Reply with only one JSON object:
{{"action": ..., "say": ..., "note": ..., "score": ...}}"""


def _private(q: dict, references: str) -> str:
    points = "; ".join(q.get("expected_points", []))
    ref = f"\nReference from the candidate's handbook:\n{references}" if references else ""
    return f"Expected points: {points}{ref}"


def turn_start(q: dict, n: int, references: str, company: str) -> str:
    intro = f"introduce yourself as Alex from {company}" if company else "introduce yourself as Alex"
    return f"""[Start the interview]
Greet the candidate in one short sentence ({intro}), then ask question 1 of {n}.
Question 1: {q["question"]}

Private notes, never read out:
{_private(q, references)}

Reply with action "ask", note "" and score 0."""


def turn_answer(
    answer: str, i: int, n: int, q: dict, follow_ups: int, max_follow_ups: int, next_q: dict | None, next_refs: str
) -> str:
    if next_q is not None:
        then = f"""- Otherwise: action "next". Give a brief neutral acknowledgement, then ask question {i + 2} of {n}, keeping its meaning:
  Question {i + 2}: {next_q["question"]}
  Private notes for it, never read out: {_private(next_q, next_refs)}"""
    else:
        then = """- Otherwise: action "end". This was the last question: thank the candidate, say the interview is over and the
  written feedback is on its way."""
    left = max_follow_ups - follow_ups
    follow = (
        f"""- Else if the answer is vague, partly wrong, or misses an expected point that matters ({left} follow-up(s) left):
  action "follow_up". Ask one short probing follow-up on what's missing, without naming the missing point."""
        if left > 0
        else "- No follow-ups left for this question."
    )
    return f"""[Candidate's answer to question {i + 1} of {n}]
Question: {q["question"]}
Expected points (private): {"; ".join(q.get("expected_points", []))}
Candidate said: "{answer}"

Decide what a real interviewer does next:
- If the candidate asks you to repeat or clarify the question instead of answering: action "clarify". Clarify or
  rephrase without giving away the answer. note "" and score 0.
{follow}
{then}

For every action except clarify, "note" is your private assessment of the candidate's whole answer to question {i + 1}
so far (one or two sentences: what was right, what was missing or wrong) and "score" rates it 1-5
(1 = wrong or no answer, 3 = acceptable, 5 = excellent)."""


def feedback(title: str, company: str, plan: dict, transcript: str, notes: str) -> str:
    pages = sorted({p for q in plan.get("questions", []) for p in q.get("pages", [])})
    questions = "\n".join(
        f"{i + 1}. [{q.get('kind')}] {q['question']}\n   Expected: {'; '.join(q.get('expected_points', []))}"
        for i, q in enumerate(plan.get("questions", []))
    )
    return f"""You interviewed a candidate for "{title or "software engineer"}"{f" at {company}" if company else ""}.
Write the debrief a hiring panel would write: honest, specific and useful for the candidate's practice.

## Planned questions
{questions}

## Transcript (the candidate's words come from speech-to-text and may contain recognition errors)
{transcript}

## Your private notes during the interview
{notes or "(none)"}

## Write
- questions: one entry per question the candidate answered (number = its number above). Leave out questions that
  were never asked or that the interview ended on before an answer, and don't hold them against the verdict; a
  question the candidate skipped counts as answered with nothing. For each: score 1-5, what was good, what was
  missing or wrong, a short model answer (3-5 sentences, plain text), and review_pages: handbook pages to study,
  only from this list: {json.dumps(pages)}.
- strengths and improve: two to four items each, about how the candidate answered (content and delivery: structure,
  precision, examples, conciseness).
- verdict and overall (three or four sentences), as if for this role.
- next_steps: three concrete things to practise before the real interview.
Base everything only on what the candidate actually said. Reply with only the JSON object."""


# Shared by every headless page-writing turn (draft, rewrite, diagram check).
_HEADLESS_RULES = """Read, list and write files with your file tools. A shell command runs here only when it is one plain ls, find,
cat, head, tail, wc, grep, sort or uniq call: pipes, ;, &&, ||, redirects, echo and true are denied, and a denied
command ends your turn. Run checks one command at a time. Don't run git or draw.io.
Only cite reference URLs you actually opened."""

_DIAGRAM_STEP = """Draw the diagrams the skill asks for (at least one on the page): write each as Mermaid in
   diagrams/<name>.mmd next to the page, with the skill's role colours, and embed diagrams/<name>.drawio.svg in the
   page, followed by **In short:** and the details. When the page's main process is hard to follow in words, make
   it a step-by-step GIF instead, as the skill shows: diagrams/<name>.steps.mmd with `%% step: <ids> | <caption>`
   lines, embedded as diagrams/<name>.gif. You can't render them here: after your turn the app renders them and
   shows you the PNGs (one per GIF step) to check."""


def draft_page(gap: dict, title: str, company: str) -> str:
    return f"""Draft one new handbook concept page, so the owner can study it before a job interview.

Page: "{gap["title"]}" at {gap["path"]} (track {gap["track"]}, section {gap["section"]}).
Why it's needed: {gap["why"]}
Interview: {title or "software engineer"}{f" at {company}" if company else ""}.

Steps:
1. Read CLAUDE.md and follow its writing rules and review workflow, .agents/skills/handbook-writing/SKILL.md (problem
   first, short blocks, a diagram with an **In short:** summary), templates/concept.md, and one approved page of the
   same track for tone. The page gets status: draft.
2. Write the page. Keep it about the subject; open with the problem, and make "How it works", "In practice" and
   "Self-check" cover what an interviewer for this role would ask, in about 900-1,600 words.
3. {_DIAGRAM_STEP}
4. If the section folder doesn't exist yet, create its README.md from templates/section.md, with an overview
   diagram drawn the same way.
5. Update the track README (the concept's row: link it, status draft, and the progress line) and the section
   README's concept table. Link related pages both ways. Adding or updating Related links on an existing page keeps
   its status, approved included. An existing page whose content you change beyond its Related section goes back
   to status: draft so the owner reviews it again: update its rows in the section and track READMEs to match. The
   progress line counts the rows as they are. Never set any page to approved; only the owner does.
{_HEADLESS_RULES}

When done, reply with only a JSON object: {{"path": "<the page's path>", "summary": "<one sentence>"}}."""


def rewrite_page(path: str, notes: str = "") -> str:
    return f"""Rewrite one handbook page so it is fast to read: {path}

The current page is too long and reads as walls of text. Rewrite it in place; don't just trim it.

Steps:
1. Read CLAUDE.md (writing rules, review workflow), .agents/skills/handbook-writing/SKILL.md, templates/concept.md
   (or templates/design.md for a design page), and the page itself.
2. Rewrite the page to the skill's shape: TL;DR, then ## The problem (a concrete situation where the obvious
   approach breaks, ending with the question the concept answers), then ## How it works opening with a diagram and
   **In short:**, each ### part opening with the smaller problem it solves. No paragraph over 3 sentences; about
   900-1,600 words in all. Keep what is correct and what an interviewer would ask; cut the rest. Keep the
   frontmatter (status: draft), Self-check with answers, Related (its links and their links back) and References
   (keep cited URLs; add only ones you open).
3. {_DIAGRAM_STEP}
4. If the section README has no diagram, add an overview diagram of its concepts the same way. Don't change other
   pages beyond their Related links, and don't change any status except this page's (it stays draft).
{_HEADLESS_RULES}
{f"{chr(10)}The owner's notes for this rewrite: {notes}{chr(10)}" if notes else ""}
When done, reply with only a JSON object: {{"path": "{path}", "summary": "<one sentence on what changed>"}}."""



REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "path": {"type": "string"},
        "summary": {"type": "string"},
        "replies": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"id": {"type": "string"}, "text": {"type": "string"}, "resolved": {"type": "boolean"}},
                "required": ["id", "text", "resolved"],
            },
        },
    },
    "required": ["path", "summary", "replies"],
}


def review_turn(path: str, comments: str, mode: str, page_text: str = "") -> str:
    """One turn on the owner's review comments (F10). mode "answer": reply only, change nothing.
    mode "fix": change the page as the conversation asks, then say what changed."""
    common = f"""The owner is reviewing the handbook page {path} and left comments on it: each quotes the text it is about
(the rendered text, so Markdown marks such as ** or ` may sit inside it in the source), the heading above it, and a
conversation: the owner's first message, then any replies and follow-ups.

{comments}

Reply to the owner's latest message in each conversation, like a patient senior engineer: plain words, short
sentences, 2-5 sentences unless they ask for more. Many messages are questions about something the owner doesn't
understand yet: answer correctly (check official docs on the web when you aren't sure), with a tiny example when it
helps. Don't edit reviews/*.json: the app records your replies."""
    if mode == "answer":
        return f"""{common}

Only answer: don't change any file. Here is the page as it is now:

<page path="{path}">
{page_text}
</page>

Reply with only a JSON object: {{"path": "{path}", "summary": "<one short sentence>", "replies": [{{"id": "<comment
id>", "text": "<your reply>", "resolved": false}}]}} with one reply per conversation above."""
    return f"""{common}

Now change the page as the conversations ask. Steps:
1. Read CLAUDE.md, .agents/skills/handbook-writing/SKILL.md and the page.
2. For each conversation, find the quoted text under its heading and make the change the owner asks for. If they
   asked a question, add the explanation to the page where a reader would have the same question. Change only what
   the conversations ask, plus what that change forces (a Self-check answer, a Related link both ways).
3. {_DIAGRAM_STEP}
   Only when a conversation asks for a new or changed diagram.
4. Set the page's frontmatter status to draft if it was approved or needs-rewrite, and update its row and the
   **Progress:** line in the track README (CLAUDE.md Review workflow). Never set approved.
{_HEADLESS_RULES}

When done, reply with only a JSON object: {{"path": "{path}", "summary": "<one sentence on what changed>",
"replies": [{{"id": "<comment id>", "text": "<what you changed for it, or the answer and where you added it>",
"resolved": true}}]}} with one reply per conversation; "resolved": false, with the reason, for one you couldn't do."""

CHECK_DIAGRAMS_SCHEMA = {
    "type": "object",
    "properties": {"fixed": {"type": "array", "items": {"type": "string"}}},
    "required": ["fixed"],
}


def check_diagrams(pngs: list[str], failed: list[str], missing: list[str]) -> str:
    parts = []
    if pngs:
        listed = "\n".join(f"- {p}" for p in pngs)
        parts.append(
            "The app rendered your diagrams. Open each PNG with your file tools and look at it:\n"
            f"{listed}\n"
            "Fix a diagram whose labels overlap or are cut off, whose lines cross where they needn't, that has more\n"
            "than about 10 boxes, or that doesn't show what its **In short:** line says: edit its .mmd source (never\n"
            "the .drawio.svg). Try `config: layout: elk` for loops."
        )
    if failed:
        parts.append("These sources failed to render; fix the Mermaid syntax:\n" + "\n".join(f"- {f}" for f in failed))
    if missing:
        parts.append(
            "The page embeds these diagrams, but no source exists for them: write the matching diagrams/<name>.mmd, or\n"
            "fix the embed:\n" + "\n".join(f"- {m}" for m in missing)
        )
    return (
        "\n\n".join(parts)
        + f"\n\n{_HEADLESS_RULES}\n\nReply with only a JSON object: "
        + '{"fixed": ["<each .mmd you changed or wrote>"]} (an empty list when every diagram looks right).'
    )


EXTRACT_SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "company_name": {"type": "string"},
        "job_description": {"type": "string"},
        "company": {"type": "string"},
        "interests": {"type": "array", "items": {"type": "string"}},
        "sources": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["title", "company_name", "job_description", "company", "interests", "sources"],
}


def extract(url: str, text: str, fetch_url: bool) -> str:
    if fetch_url:
        posting = f"Open this job posting and read it: {url}"
    else:
        posting = "The candidate pasted the job posting below" + (f" (copied from {url}; don't open that link)" if url else "")
    pasted = f"\n\n## Pasted posting\n{text}" if text else ""
    return f"""A candidate is preparing for a job interview. {posting}.{pasted}

Then research the company on the web: its own website, product pages, engineering blog, and recent news
(last 12 months). Don't open linkedin.com pages.

Fill in:
- title: the role's title as posted.
- company_name: the company's short name.
- job_description: the posting's role, responsibilities, requirements and nice-to-haves, as clean plain text.
  Keep the substance word for word; drop boilerplate (benefits, legal text, "apply now").
- company: a briefing for the interview, as plain text with short paragraphs: what the company does and for
  whom, its main products, business model and scale, the tech stack as far as public sources show it, how
  engineering works there (blog posts, open source, values), and recent news. Say "unknown" rather than guess.
- interests: 4-6 things the candidate could show real interest in or ask about in the interview, each tied to
  something specific you found (a product launch, a technical challenge, a value).
- sources: the URLs you actually opened.

Reply with only the JSON object."""
