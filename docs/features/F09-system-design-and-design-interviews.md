# F09 System design and design interviews

| Status | Related features |
|---|---|
| In progress | [F01 Handbook structure](F01-handbook-structure.md), [F02 Concept page template](F02-concept-template.md), [F03 Review workflow](F03-review-workflow.md), [F04 Diagrams](F04-diagrams.md), [F07 Interview practice](F07-interview-practice.md), [F08 DSA and coding interviews](F08-dsa-and-coding-interviews.md) |

## In short

A **System Design** track, ordered like the book *System Design Interview – An Insider's Guide* (Alex Xu, volume 1): the fundamentals first, then building blocks, then full case studies, each written as a design you could present. On top of it, a **system design interview mode** in the interview app: an AI interviewer gives you a vague prompt such as "design a URL shortener". You scope it, estimate, draw on a whiteboard and defend your choices out loud, within the time limits of a real 45-minute round, and then get a scored debrief.

## Why

The Backend track explains the parts: caches, replication, message brokers, rate limiting. A design interview asks something else: put the parts together for a vague problem, size the system with rough numbers, pick between options and say why, and keep the conversation moving for 45 minutes. That takes:

- **Worked designs to learn from**, written in the same order you would present them, so the structure becomes a habit.
- **A partner who plays the interviewer properly:** one who holds back the numbers until you ask, lets you drive, pushes on the weak part of your design, and moves you on when time runs out. Reading a solution can't train that.

## How it works

### 1. Learn: the System Design track

A new track, `concepts/system-design/`. The book sets the order and which designs are covered; the pages are written new ([Rules](#rules)).

| # | Section | Pages | From the book | Kind of page |
|---|---|---|---|---|
| 01 | Foundations | 3 | Chapters 1–3 | Concept pages |
| 02 | Building blocks | 4 | Chapters 4–7 | Design pages |
| 03 | Case studies | 8 | Chapters 8–15 | Design pages |

**01 Foundations** (concept template, [F02](F02-concept-template.md)):

- *Scaling from one server to millions of users:* the path from a single box to many data centres, one step at a time. Each step (load balancer, replication, cache, CDN, stateless web tier, message queue, sharding) gets a short paragraph and a link to its Backend page, which explains it in depth.
- *Back-of-the-envelope estimation:* powers of two, latency numbers, availability nines, and how to estimate QPS, storage and bandwidth with an example worked step by step.
- *A framework for system design interviews:* the four steps and their time budget (below), what the interviewer looks for at each one, and the red flags.

**02 Building blocks** (design template): a rate limiter, consistent hashing, a key-value store, a unique ID generator. Later designs reuse them.

**03 Case studies** (design template): a URL shortener, a web crawler, a notification system, a news feed, a chat system, search autocomplete, a video streaming platform, and file storage with sync.

Chapter 16 of the book is a reading list of real-world architectures. Its sources go under References on the pages they fit, once each link has been opened.

**Topics the Backend track already covers stay there.** The track README lists them with `↪` and points to them, as [F01](F01-handbook-structure.md) does across tracks: caching, replication, sharding and the CAP theorem, message brokers, rate-limiting algorithms, real-time data (WebSockets), search engines. A design page says how the part is used in *that* design and links to the Backend page for how it works.

**The design page template** (`templates/design.md`, new) follows the four interview steps, so reading a page rehearses the interview:

| Part | What it holds |
|---|---|
| TL;DR | The design in three sentences: the main parts and the one decision that matters most |
| Requirements | Functional requirements, non-functional ones (scale, latency, availability, consistency), and what is out of scope, as the questions you would ask to find them |
| Estimation | The assumed numbers, then QPS, storage and bandwidth worked out |
| API and data model | The main endpoints and the tables or keys |
| High-level design | A diagram ([F04](F04-diagrams.md)) and a walk through the main flows |
| Deep dives | Two to four hard parts. For each one: the options in a table, the choice, and why |
| Bottlenecks and trade-offs | What breaks first, what fails, and what changes at ten times the scale |
| In 45 minutes | What to cover in each step for this problem, and which deep dive to offer first |
| Follow-up questions | What interviewers ask next, with short answers in a fold-out |
| Self-check, Related, References | As on concept pages |

### 2. Perform: the system design interview mode

A new mode in the interview app ([F07](F07-interview-practice.md)). It reuses the voice, speech-to-text, CLI interviewer, saving and debrief.

**Set up.** Choose:

- **Case:** one from the track, to test what you studied, or **Unseen**, a common design prompt the book doesn't cover (a ride-hailing service, ticket booking, a payment system, a leaderboard, metrics monitoring…), to test whether the method carries over to a new problem.
- **Level:** mid-level or senior. Senior rounds expect you to drive more, go deeper on trade-offs and handle failures without being asked.
- **Length:** 45 minutes (default) or 60.

**Plan: the interviewer's private brief.** Before the interview, the interviewer writes a brief you don't see:

- the prompt it opens with, kept as vague as a real one;
- the scope it will agree to, and the numbers it gives **only when asked** (daily active users, read-to-write ratio, data size, how long data is kept);
- the parts a sound high-level design has;
- two or three deep-dive areas it will steer you to (for a URL shortener: how the short code is generated, and redirects with caching);
- one or two curveballs: a region outage, ten times the traffic, a hot key;
- a rubric for your level, and a short reference design for the debrief.

For a case from the track, the brief comes from its design page, so the interview tests what you studied. Until that page is written, and for an unseen case, the interviewer writes it from general knowledge; the setup says which. The page never receives the brief, and for an unseen case the plan page doesn't name the prompt: you hear it when the interview starts.

**The interview.** The page has a whiteboard in the middle, a notes panel for estimates on the side, the transcript below and a timer above. The timer follows the book's time budget for a 45-minute round (scaled up for 60 minutes):

| Step | Time (of 45 min) | What you do | What the interviewer does |
|---|---|---|---|
| 1. Understand the problem and set the scope | 3–10 min | Ask about features, users, scale and constraints; agree on the scope; estimate | Answers from the brief; gives numbers only when asked; notes what you didn't ask |
| 2. Propose a high-level design and get buy-in | 10–15 min | Draw the boxes and arrows, walk through the main flows, check that it fits the numbers | Acts as a teammate: asks how a request flows, agrees or questions a part |
| 3. Deep dive | 10–25 min | Go deep on the parts that matter; compare options and choose | Steers to the deep-dive areas in the brief; pushes back; throws a curveball |
| 4. Wrap up | 3–5 min | Recap, name the bottlenecks, failure handling, monitoring, the next order of scale | Asks one or two last questions and closes |

How it behaves:

- **You drive.** The interviewer doesn't lead you through the steps. It answers, questions and sometimes pushes, like a real one. When a step runs well over its time, it moves you on ("Let's assume that works; I'd like to dig into…"), and the debrief records it.
- **It reads your whiteboard.** Each time it replies, the app turns the whiteboard into text: the boxes and their labels, the arrows with what they carry, the notes, and what changed since the last turn. So the interviewer can ask "what happens when this cache misses?" about your actual drawing.
- **Talking is the main input.** The mic stays on while you draw (Alt+M turns it off; you can also type). What you said reaches the interviewer, with the whiteboard and the notes, at each turn:
  - when you press **Send** (`Ctrl`+`Enter`);
  - when you pause, during the scoping step, or after a question in the later steps (you can turn this off);
  - on a routine look at your board every three minutes after the scoping step, if something changed;
  - after 90 seconds with no speech, typing or drawing, so it can check in;
  - when a step runs a minute over its time, or the interview runs over.
- **The whiteboard as text** lists each shape with its label (and the shape it sits inside), each arrow as `"A" → "B": "label"` (from Excalidraw's bindings, or the nearest shape within 40 px of each end), free text, and a count of freehand strokes and images. The full board goes with a turn only when it changed, with a list of what changed; the notes only when they changed.
- **The opening prompt stays pinned** above the conversation, and the board and notes are saved every few seconds, so a reload keeps them.

**The whiteboard** is Excalidraw, the open-source sketching tool many remote interviews use, bundled with the app so it works offline. `make interview-setup` downloads Excalidraw 0.17.6 and React 18.3.1 from the npm registry (about 6 MB), checks each package against its published sha512, and unpacks only the files the page needs into `apps/interview/static/vendor/`, which git ignores (`scripts/vendor.py`). Without it the round still runs with the notes panel only. A Mermaid text box was the other option (owner's choice: Excalidraw, 2026-12-10); the AI reads it exactly, but typing diagram syntax under time pressure is nothing like a whiteboard.

**Debrief.** The F07 verdict scale, plus:

- A score from 1 to 4 for each of six areas: **scoping**, **estimation**, **high-level design**, **deep dive and trade-offs**, **communication and driving**, **time management**, each with what you did and what was missing for your level.
- Time spent per step compared with the budget.
- **What a strong design had that yours didn't:** missing parts, unhandled failures, questions you didn't ask. Compared with the reference design.
- The design and Backend pages to review.

**Saved sessions** go to `interviews/<yyyy-mm-dd>-system-design-<case>/` (`system-design-unseen` for an unseen prompt), like F07: `inputs.md` (the setup and the opening prompt), `plan.md` (the brief, written only after the interview), `transcript.md` (each line with its time and step, then your notes and the final whiteboard read as text), `feedback.md` (with the drawing embedded), `session.json`, and two extra files: `whiteboard.excalidraw` (opens again in Excalidraw) and `whiteboard.svg` (an image of your final drawing, exported by the page when the interview ends).

### 3. How the app grows

F07's engine runs one kind of interview. It becomes three, sharing everything except what differs:

| | Concept (F07 today) | Coding (F08) | System design (F09) |
|---|---|---|---|
| Plan | Questions from pages | One problem with tests and a reference solution | A brief with hidden numbers, deep dives and a rubric |
| Sent with each turn | Your answer | Your speech, code, last run, time | Your speech, whiteboard as text, notes, step, time |
| Workspace | None | Code editor and Run | Whiteboard and notes |
| Interviewer actions | Ask, follow up, clarify, next, end | Plus listen, hint, next phase | Plus listen, next step |
| Debrief | Score per question | Four skills | Six areas |

## Rules

- **The book is a source, not a text to copy.** It sets the order, the chosen designs and what each design should cover. Pages explain everything in new words, with new examples and their own diagrams. Never copy its text, figures or tables. Each page cites the chapter it follows under References (a book reference, without a link).
- **The PDF never enters git.** The book in the repository root is a purchased copy, and the repository is public, so `.gitignore` excludes it. Claude may read it while drafting a page, to follow its structure and check what the design covers.
- **Numbers come from their original sources.** Latency numbers, availability nines and similar facts cite the original public source when it has been opened. A number that can't be traced is presented as a rough rule of thumb.
- **One home per topic.** A part the Backend track explains in depth is linked, not explained again ([F01](F01-handbook-structure.md)).
- **Design pages are drafts** until the owner approves them, like every page ([F03](F03-review-workflow.md)).
- **The interview app stays local and off by default**, as in F07.

## Next steps

Each step is one review round.

1. ~~**Template and index**~~ (done 2026-12-11): `templates/design.md`; [concepts/system-design/README.md](../../concepts/system-design/README.md) with the three sections, 15 planned pages and eight `↪` rows to the Backend track; the track row in the root README, F01 and PRODUCT.md; the `system-design` commit scope, layout row and writing rule in `CLAUDE.md`. Section folders are created with their first pages. Design page file names match the interview app's case list (`CASES` in `apps/interview/interview/design.py`), so a written page becomes the brief's source: `02-building-blocks/rate-limiter.md`, `03-case-studies/video-streaming.md`, `03-case-studies/file-storage-sync.md` and so on.
2. **01 Foundations** (drafted 2026-12-11): the three concept pages, the section overview and four diagrams.
3. **02 Building blocks** and **03 Case studies** (drafted 2026-12-11): the four building blocks, then the eight case studies, each with two or three diagrams, and the section overview. All 12 cases in the interview app now take their brief from their page.
4. ~~**The whiteboard**~~ (done 2026-12-10): Excalidraw bundled in the app (`scripts/vendor.py`), turned into text for the interviewer (`whiteboard.py`), and saved as `.excalidraw` and `.svg`.
5. ~~**The system design interview mode**~~ (done 2026-12-10): the *System design* tab in `apps/interview` (`design.py`, `design_prompts.py`, `design_views.py`, with the timer and turn lock shared with the coding round in `rounds.py`): 12 cases from the book and 14 unseen prompts, the brief, the steps and timer, the six-area debrief. Until steps 1–3 are written, every brief comes from the interviewer's own knowledge.
6. Later: a diagram of the interview flow for this page; volume 2 of the book as a fourth section if the owner gets it; a *full loop* mode that runs a coding round, a design round and a concept round back to back like an onsite.

**Decided** (owner):

- The whiteboard is Excalidraw (2026-12-10).
- **Building blocks get their own design pages** next to the Backend pages (2026-12-11). The Backend *Throttling and rate limiting* page explains the algorithms; the *Rate limiter* design page covers running a limiter across many servers, and links to it.
