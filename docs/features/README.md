# Features

How the handbook works. Each feature has its own page, written in plain language. Start with F01 if you're new here.

## Table of contents

| ID | Feature | Status | Related | In one line |
|---|---|---|---|---|
| [F01](F01-handbook-structure.md) | Handbook structure | In progress | F02, F05, F06, F07, F08, F09 | Tracks → sections → concepts, ordered like the roadmap.sh roadmaps |
| [F02](F02-concept-template.md) | Concept page template | In progress | F01, F03, F04, F06, F07, F08, F09 | Every concept page has the same sections, so pages are easy to scan and review |
| [F03](F03-review-workflow.md) | Review workflow | Done | F02, F05, F07, F08, F09, F10 | Claude drafts, you review, and only you mark a page approved |
| [F04](F04-diagrams.md) | Diagrams | Done | F02, F06, F09 | draw.io diagrams saved as `.drawio.svg`: an image in the page, editable in draw.io |
| [F05](F05-progress-tracking.md) | Progress tracking | In progress | F01, F03, F06, F10 | A table in each track's README shows the status of every concept |
| [F06](F06-handbook-website.md) | Handbook website | In progress | F01, F02, F04, F05, F08, F10 | A public website for reading the handbook: Next.js on Vercel, a Go API, Markdown as the source of truth |
| [F07](F07-interview-practice.md) | Interview practice | In progress | F01, F02, F03, F08, F09, F10 | A local, spoken mock interview from the handbook or a job posting, with feedback and drafts of missing pages |
| [F08](F08-dsa-and-coding-interviews.md) | DSA and coding interviews | In progress | F01, F02, F03, F06, F07, F09 | A DSA track on the NeetCode roadmap, problems you run locally against tests, and a mock coding interview |
| [F09](F09-system-design-and-design-interviews.md) | System design and design interviews | In progress | F01, F02, F03, F04, F07, F08 | A system design track ordered like the System Design Interview book, and a timed design interview on a whiteboard |
| [F10](F10-local-review.md) | Local review | In progress | F03, F05, F06, F07 | On the website on your machine: approve a page with a button, highlight text to comment, and let claude or agy fix the comments |

**Status:** *Planned* = agreed, not built yet. *In progress* = partly built, or may still change. *Done* = working as described.

## Where we are

Updated 2026-12-15. The plan the owner set on 2026-12-11 is complete: the interview work first (F09, then the F08 explain drill), then the missing DSA pages. On 2026-12-12 the owner set a new page style (F02, F04): problem before concept, short blocks, a diagram with an **In short:** summary on every page, and a step-by-step GIF for a process that's hard to follow in words. It lives in the `handbook-writing` skill for both Claude Code and agy. `make redraft` rewrites a page with either CLI, and `make diagrams` renders diagrams and GIFs. On 2026-12-15 the owner asked for local review (F10): approve and comment on the website running on their machine, and let claude or agy fix the comments.

- **Done:** DSA track: all 19 sections drafted (45 pages to review) and all 150 problems with tests, checked against reference solutions in Python and TypeScript that stay out of the repository. The runner works on macOS and with Python 3.9. Interview app: coding interview, system design interview with the Excalidraw whiteboard (run `make interview-setup` once more to download it), and the explain drill. System Design track: all three sections drafted (15 pages to review), and every design case in the interview app takes its brief from its page.
- **Not tried yet:** the coding, design and drill modes with a real voice through the mic, and a full 45-minute round. The drill was checked end to end with a stand-in interviewer only.
- **Rewritten in the new style:** the six AI pages the Bosch interview drafted (context compaction, prompt injection, cost and latency monitoring by claude; building an agent by hand, multi-agent systems, what is MCP by agy), each about 1,600 words, down from about 3,500, with diagrams.
- **Next:** review, with the local review bar (F10), those six AI drafts and the older drafts (60 pages across DSA and System Design), solve the problems, then the ideas below. Pages from before 2026-12-12 keep "Why it matters" until they are next rewritten.

## How the features fit together

- **Writing a page** uses F01 (where it goes), F02 (what's in it) and F04 (its diagrams).
- **Reviewing a page** uses F03 (statuses and who changes them), F10 (approve and comment on the local website; claude or agy fix the comments), and F05 shows the result for the whole track.
- **Practising for interviews** uses F07: it plans questions from the pages (F01, F02) and drafts missing ones as drafts to review (F03).
- **Preparing for coding and design rounds** uses F08 (learn a DSA pattern, solve its problems, then a mock coding interview) and F09 (study worked designs, then a timed design interview). Both add modes to the F07 app.
- **Reading the handbook** on the web uses F06, which renders the structure (F01), pages (F02) and diagrams (F04).

## Ideas for later

Not planned yet. Each gets an ID when we decide to build it.

- **Search:** find a concept across all tracks, on the website.
- **Quiz mode:** turn the self-check questions into a review session, on the website.

## Adding a feature

Copy [templates/feature.md](../../templates/feature.md), give it the next free ID, add a row above, and add its ID to the Related column of every feature it relates to.
