# Features

How the handbook works. Each feature has its own page, written in plain language. Start with F01 if you're new here.

## Table of contents

| ID | Feature | Status | Related | In one line |
|---|---|---|---|---|
| [F01](F01-handbook-structure.md) | Handbook structure | In progress | F02, F05, F06, F07, F08, F09 | Tracks → sections → concepts, ordered like the roadmap.sh roadmaps |
| [F02](F02-concept-template.md) | Concept page template | In progress | F01, F03, F04, F06, F07, F08, F09 | Every concept page has the same sections, so pages are easy to scan and review |
| [F03](F03-review-workflow.md) | Review workflow | Done | F02, F05, F07, F08, F09 | Claude drafts, you review, and only you mark a page approved |
| [F04](F04-diagrams.md) | Diagrams | Done | F02, F06, F09 | draw.io diagrams saved as `.drawio.svg`: an image in the page, editable in draw.io |
| [F05](F05-progress-tracking.md) | Progress tracking | In progress | F01, F03, F06 | A table in each track's README shows the status of every concept |
| [F06](F06-handbook-website.md) | Handbook website | In progress | F01, F02, F04, F05, F08 | A public website for reading the handbook: Next.js on Vercel, a Go API, Markdown as the source of truth |
| [F07](F07-interview-practice.md) | Interview practice | In progress | F01, F02, F03, F08, F09 | A local, spoken mock interview from the handbook or a job posting, with feedback and drafts of missing pages |
| [F08](F08-dsa-and-coding-interviews.md) | DSA and coding interviews | In progress | F01, F02, F03, F06, F07, F09 | A DSA track on the NeetCode roadmap, problems you run locally against tests, and a mock coding interview |
| [F09](F09-system-design-and-design-interviews.md) | System design and design interviews | In progress | F01, F02, F03, F04, F07, F08 | A system design track ordered like the System Design Interview book, and a timed design interview on a whiteboard |

**Status:** *Planned* = agreed, not built yet. *In progress* = partly built, or may still change. *Done* = working as described.

## Where we are

Updated 2026-12-11. The interview work is finished (F09, then the F08 explain drill); now the missing DSA pages (owner, 2026-12-11):

- **Done:** DSA track index and runner; DSA sections 01–14, 16–17 and 19 drafted (pages to review); coding interview mode; system design interview mode with the Excalidraw whiteboard. Run `make interview-setup` once more to download the whiteboard. System Design track indexed with its design page template (F09 step 1); building blocks get their own design pages next to the Backend pages. System Design track drafted: 01 Foundations, 02 Building blocks and 03 Case studies (15 pages to review); every design case in the interview app now has its page as the brief's source. The explain drill (F08 step 5).
- **Not tried yet:** the coding, design and drill modes with a real voice through the mic, and a full 45-minute round. The drill was checked end to end with a stand-in interviewer only.
- **Next:** F08 step 3: DSA sections 15 and 18, one per round, with their problem folders.

## How the features fit together

- **Writing a page** uses F01 (where it goes), F02 (what's in it) and F04 (its diagrams).
- **Reviewing a page** uses F03 (statuses and who changes them), and F05 shows the result for the whole track.
- **Practising for interviews** uses F07: it plans questions from the pages (F01, F02) and drafts missing ones as drafts to review (F03).
- **Preparing for coding and design rounds** uses F08 (learn a DSA pattern, solve its problems, then a mock coding interview) and F09 (study worked designs, then a timed design interview). Both add modes to the F07 app.
- **Reading the handbook** on the web uses F06, which renders the structure (F01), pages (F02) and diagrams (F04).

## Ideas for later

Not planned yet. Each gets an ID when we decide to build it.

- **Search:** find a concept across all tracks, on the website.
- **Quiz mode:** turn the self-check questions into a review session, on the website.
- **Review from the website:** approve pages or ask for changes from the browser.

## Adding a feature

Copy [templates/feature.md](../../templates/feature.md), give it the next free ID, add a row above, and add its ID to the Related column of every feature it relates to.
