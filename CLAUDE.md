# CLAUDE.md

A personal software engineering handbook, written in Markdown. The owner reads it to review their knowledge. Claude drafts the pages; the owner reviews every page before it counts as theirs.

## Layout

| Path | What |
|---|---|
| `README.md` | Home: tracks, how to read, status legend |
| `concepts/<track>/` | One folder per track: `basics` (topics every role shares), `ai`, `backend`, `frontend`, `devops`, `dsa` (coding interviews, [F08](docs/features/F08-dsa-and-coding-interviews.md)), `system-design` (design interviews, [F09](docs/features/F09-system-design-and-design-interviews.md)) |
| `concepts/<track>/README.md` | The track's sections in order, with a progress table |
| `concepts/<track>/NN-<section>/` | One folder per section, numbered in roadmap order |
| `concepts/<track>/NN-<section>/README.md` | Section overview + diagram |
| `concepts/<track>/NN-<section>/<concept>.md` | One page per concept |
| `templates/` | `concept.md`, `design.md` (System Design building blocks and case studies), `section.md`, `feature.md`: copy these, never start from a blank page |
| `docs/features/` | How the handbook works, one page per feature, indexed in `README.md` |
| `PRODUCT.md`, `DESIGN.md` | Design standard for the website: who it's for and what it can do; tokens and rules for how it looks |
| `apps/api/` | Go Gin API that reads the Markdown and serves it under `/api/v1` ([F06](docs/features/F06-handbook-website.md)) |
| `apps/web/` | Next.js website that renders the handbook (F06) |
| `apps/interview/` | Local mock-interview app: Python, Kokoro TTS, Chrome speech recognition, `claude`/`agy` as the interviewer; never deployed ([F07](docs/features/F07-interview-practice.md)) |
| `practice/dsa/` | DSA problems: `problem.md`, `tests.json` and the owner's solutions, one folder each; `runner.py` behind `make dsa` ([F08](docs/features/F08-dsa-and-coding-interviews.md), format in its `README.md`) |
| `interviews/` | Saved interview sessions (plan, transcript, feedback), one folder each (F07) |
| `reviews/` | The owner's review comments from the local website, one JSON file per page at its path under `concepts/` ([F10](docs/features/F10-local-review.md)) |
| `Makefile` | `make run` starts everything in Docker (`compose.yaml`: Postgres, API :8090, website :3100, interviews :8765; `make stop`, `make logs`); `make be` (Postgres + migrations + API on :8090) and `make fe` (website on :3100) run the website for development; `make check`, `make test`; `make interview-setup` and `make interview` run interview practice on :8765 (off unless `INTERVIEW_ENABLED=true`); `make dsa p=<slug>` runs a DSA problem; `make review-fix` fixes open review comments headless (F10). `make run` and `make be` + `make fe` turn on local review (`REVIEW_ENABLED`) and start the comment agent on :8767 (`make review-agent`), which runs claude/agy on the host for the comment cards |
| `render.yaml`, `apps/web/vercel.json`, `.github/workflows/ci.yml` | Deploy (API on Render, web on Vercel) and CI; steps in F06 "Deploy" |
| `.agents/skills/` | Installed skills (`drawio`, `nextjs-skills`, `gin-skills`, `product-design`), locked in `skills-lock.json`, and the handbook's own `handbook-writing` and `handbook-review` (linked into `.claude/skills/`) |
| `scripts/diagrams.py` | `make diagrams`: renders `diagrams/*.mmd` into `.drawio.svg`, with PNGs to check in `.diagram-check/` ([F04](docs/features/F04-diagrams.md)) |
| `AGENTS.md` | A link to this file, so agy reads the same rules |

## Skills

Claude Code doesn't load the skills in `.agents/skills/` on its own (only `handbook-writing` and `handbook-review`, linked into `.claude/skills/`). agy finds them there. Before starting work, read the `SKILL.md` of every skill the task touches:

| Task | Skill |
|---|---|
| Writing or rewriting any handbook page | `handbook-writing`: problem first, short blocks, a diagram with an **In short:** summary |
| Fixing the owner's review comments (`reviews/`) | `handbook-review`: find the quote, fix it, add a reply to the comment's thread and mark it resolved |
| Any diagram | `drawio` (and the Mermaid or XML reference it links to) |
| A docs website or other Next.js code | `nextjs-skills` |
| Go backend code or examples | `gin-skills` |
| Design standard for a website (PRODUCT.md, DESIGN.md) | `product-design` |

## Writing rules

- **English, plain and human.** Short sentences, everyday words, technical terms kept as they are. Explain a term the first time it appears or link to its page.
- **Follow the roadmap's structure, not its text.** The section order and concept list come from the track's roadmap.sh roadmap. The explanations are written new. Never copy roadmap.sh topic text or any other source; link to it under References instead. The owner's changes win over the roadmap: the AI track skips the roadmap's Introduction and adds a Transformers page to How LLMs Work; version control (Git, repository hosting) is left out of the handbook; the Backend track leaves out the roadmap's Frontend Basics, Backend Languages and AI in Development blocks, the general Relational Databases/SQL page and Migrations, and its Relational Databases section goes deep into how the main databases differ inside; CI/CD basics, containers, container orchestration and Kubernetes live in the DevOps track, and pages about orchestration stay tool-neutral, with Kubernetes on its own page. Database pages cover PostgreSQL, MySQL and Oracle only: the owner has no experience with MariaDB, SQL Server or SQLite, so pages don't mention them.
- **DSA track.** The [NeetCode roadmap](https://neetcode.io/roadmap) sets the section order and the NeetCode 150 sets the problems; section 01 Foundations is the owner's addition. Code on DSA pages is in Python and TypeScript, Python first. Problems live in a table in each section README, never as pages; restate a problem in new words and link to LeetCode, never copy its statement, examples or editorial. Claude never writes the owner's solutions (`solution.py`, `solution.ts`) and never marks a problem solved; test cases are checked against a reference solution kept outside the repository. Details: [F08](docs/features/F08-dsa-and-coding-interviews.md).
- **System Design track.** The book *System Design Interview* (Alex Xu, volume 1) sets the section order and which designs are covered; explanations, examples and diagrams are written new, never copied from its text, figures or tables, and each page cites its chapter under References. The PDF never enters git. Foundations pages use the concept template; building blocks and case studies use `templates/design.md`. A part the Backend track explains is linked, not explained again. Details: [F09](docs/features/F09-system-design-and-design-interviews.md).
- **Problem before concept.** A page opens with `## The problem`: a concrete situation where the obvious approach breaks, ending with the question the concept answers. Only then the concept. Details: the `handbook-writing` skill.
- **Fast to understand.** Every section of a page helps the reader understand the concept quickly. No paragraph over 3 sentences; steps, tables and bulleted rules instead of walls of text; a concept page stays under about 1,600 words. There is no "My experience" section.
- **Picture, then summary.** Every concept page has at least one diagram. Each diagram is followed by a bold **In short:** line, then the details.
- **Never invent the owner's experience.** Don't write anecdotes, projects or opinions in their name anywhere.
- **Products share a page.** When a roadmap group lists tools or vendors (vector databases, observability tools, model providers), write one comparison page for the group, not one page per product.
- **Use the templates, with judgement.** A concept page follows `templates/concept.md`, but a section stays only when it helps the reader. Pitfalls in particular appear only where readers really make mistakes with the topic; basic knowledge pages (such as the Internet section) have none. Never drop TL;DR, Self-check or Related.
- **Write about the subject, not the handbook.** Page text explains the topic to the reader. It never talks about the handbook's own structure ("this track", "the Backend track points here", "these pages serve both tracks"). Plain navigation (Related links, Before and After this section) is fine.
- **Link related concepts** with relative links, both ways: when page A links to B, add A to B's Related too.
- **Cite official sources** (vendor docs, specs, papers) under References. No made-up links: only add a URL you have opened.

## Review workflow

- A new or rewritten page gets `status: draft`. Only the owner sets `approved` (in the page, or with the Approve button of local review, [F10](docs/features/F10-local-review.md)).
- Adding or updating links in a page's Related section keeps its status, approved included. Any other change to an approved page sets it back to `draft` for the owner to review again.
- When the owner asks for changes, set `needs-rewrite`, rewrite, then set `draft` again.
- After changing a page's status, update the progress table in the track's README.
- Deliver one section per round, so each review stays small.
- `make redraft p=<page> [brain=claude|agy] [notes="…"]` rewrites a draft or needs-rewrite page headless with either CLI, diagrams included.
- The owner's comments from the local website live in `reviews/`. The owner usually talks to claude or agy in the comment's card (Ask answers, Fix page changes the page), through the comment agent; in a chat, use the `handbook-review` skill: reply in each comment's thread and resolve it, never delete one, and a changed page goes back to `draft`.
- Details: [docs/features/F03-review-workflow.md](docs/features/F03-review-workflow.md).

## Diagrams

Use the `drawio` skill (`.agents/skills/drawio/SKILL.md`). draw.io desktop is installed at `/Applications/draw.io.app/Contents/MacOS/draw.io` on macOS and at `/mnt/c/Program Files/draw.io/draw.io.exe` on the WSL machine.

- **When:** every concept page gets at least one (the mechanism in How it works, often a "before" picture of the problem too), and every section README gets one. A flow, a pipeline, a lifecycle, a structure of parts or a comparison with structure always gets one. A process the reader must follow step by step (a loop, a request's path, a handshake) becomes a step-by-step GIF: `diagrams/<name>.steps.mmd` with `%% step: <ids> | <caption>` lines, rendered by `make diagrams` into `<name>.gif` (needs ffmpeg). At most one GIF a page; its `.steps.mmd` stays in git.
- **Format:** `.drawio.svg` (an SVG with the editable diagram embedded). It shows as an image in Markdown preview and on GitHub, and opens for editing in draw.io.
- **Where:** a `diagrams/` folder next to the page, e.g. `concepts/ai/10-rags/diagrams/rag-pipeline.drawio.svg`. Lowercase hyphenated names.
- **How:** write Mermaid to `diagrams/<name>.mmd` and run `make diagrams` (`p=<folder>` to limit it, `keep=1` to keep the `.mmd` while fixing). It converts to `.drawio`, exports `.drawio.svg` with `-e --theme light` (without it, draw.io makes the SVG turn dark on dark-mode screens), writes a PNG to `.diagram-check/`, then deletes the `.mmd` and `.drawio`. It finds draw.io on macOS, on PATH and under WSL (`/mnt/c/Program Files/draw.io/draw.io.exe`). Use XML only when Mermaid can't express it.
- **Embed:** `![Short description](diagrams/name.drawio.svg)`, followed by **In short:** and one or two sentences saying what to notice, then the details.
- **Show it where it's needed:** put the diagram in the page whose text needs it, even if the section overview has it too. Never write "the diagram in the section overview shows…".
- **Colours:** by role with `classDef`, from the palette in F04 (blue steps, purple data, green results, yellow decisions, gray outside systems). For loops, try the ELK layout and keep the cleaner render.
- **Check:** render a PNG and look at it before keeping a diagram; fix overlapping labels or crossing lines.
- **Edit later:** open the `.drawio.svg` in draw.io and save. Don't hand-edit the SVG.
- Details: [docs/features/F04-diagrams.md](docs/features/F04-diagrams.md).

## Checking your work

- For app code, run the tests for what you changed, once, then `make check` and `make test` once at the end. A change to Markdown pages only needs neither.
- Don't benchmark, compare old and new, or re-run passing tests unless the owner asks.
- Do what was asked. The follow-up edits these rules call for (Related links, progress tables, feature docs) are part of the task. List any other work worth doing at the end and leave it alone.
- For a bug that's hard to reproduce, or a risky change such as a database migration, check as much as you need to.

## Feature docs

`docs/features/` describes how the handbook itself works, in plain language. When you add or change how the handbook works (structure, template, workflow, tooling), update the feature page and the table of contents in `docs/features/README.md`, including the Related column on both sides. New features use `templates/feature.md` and the next free ID (`F06`, `F07`, …).

## Git

- Conventional Commits: `<type>(<scope>): <summary>`, imperative, lowercase, no period, at most 72 characters.
  - Types: `docs` (handbook content), `feat` (a new handbook feature), `chore`, `fix`, `refactor`.
  - Scopes: `basics`, `ai`, `backend`, `frontend`, `devops`, `dsa`, `system-design` (content tracks), `features`, `templates`, `repo`, `api` and `web` (the website apps in `apps/`).
  - Example: `docs(ai): draft section 02 how llms work`.
- One section or one feature per commit. Commit only when the owner asks.
- **No watermark.** Commit messages and PR descriptions have no `Co-Authored-By: Claude …` trailer, no "Generated with Claude Code" line, and no emoji signature or other AI attribution.
