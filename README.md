# SWE Engineer Handbook

My personal handbook of software engineering knowledge: the concepts I've learned, how they work, and what I've seen in practice. I come back to it to review what I know and to keep notes on what I'm learning.

## Tracks

Each role track follows the structure of a [roadmap.sh](https://roadmap.sh) roadmap: an ordered list of **sections**, and inside each section, one page per **concept**. The **Basics** track holds the topics every role shares, so start there. The **DSA** track prepares for coding interviews: it follows the [NeetCode roadmap](https://neetcode.io/roadmap), and each section ends with the problems to solve. The **System Design** track prepares for design interviews: it follows the book *System Design Interview* (Alex Xu, volume 1), and its design pages are laid out like an interview answer.

| Track | Based on | Status |
|---|---|---|
| [Basics](concepts/basics/) | Shared topics of the Frontend, Backend and DevOps roadmaps | In progress: section 01 approved |
| [AI Engineer](concepts/ai/) | [roadmap.sh/ai-engineer](https://roadmap.sh/ai-engineer) | In progress: section 01 approved; section 14 started |
| [Frontend](concepts/frontend/) | [roadmap.sh/frontend](https://roadmap.sh/frontend) | Indexed; no section written yet |
| [Backend](concepts/backend/) | [roadmap.sh/backend](https://roadmap.sh/backend) | In progress: section 01 approved; sections 02, 03, 04, 06, 09, 12, 13, 16, 17, 18 and 19 started |
| [DevOps](concepts/devops/) | [roadmap.sh/devops](https://roadmap.sh/devops) | In progress: section 15 approved |
| [DSA](concepts/dsa/) | [neetcode.io/roadmap](https://neetcode.io/roadmap) | Drafted, to review: all 19 sections (45 pages); all 150 problems ready to run with `make dsa`; coding, system design and explain-drill modes in `make interview` |
| [System Design](concepts/system-design/) | *System Design Interview*, vol. 1 (Alex Xu) | In progress: sections 01–03 drafted (all 15 pages) |

## How to read it

1. Start with the [Basics](concepts/basics/) track, then open your role's track README. It lists the sections in order, with a progress table.
2. Open a section's README for a short overview and a diagram of how its concepts fit together.
3. Open a concept page. Each one has the same shape: TL;DR, why it matters, how it works, in practice, pitfalls, self-check questions, related concepts and references.

To review, read the TL;DR and try the self-check questions without looking at the rest of the page.

## Page status

Every concept page shows how far along it is:

| Status | Meaning |
|---|---|
| ⬜ not-started | The page is planned but not written yet |
| 📝 draft | Written, waiting for my review |
| 🔁 needs-rewrite | Reviewed, needs changes before I accept it |
| ✅ approved | Reviewed and accepted as my own notes |

How a page moves between these is explained in [F03 Review workflow](docs/features/F03-review-workflow.md).

## Repository layout

```
swe-engineer-handbook/
├── README.md            this page
├── CLAUDE.md            writing rules for Claude (and any agent)
├── concepts/<track>/    the handbook itself, one folder per track
├── templates/           page templates: concept, design, section, feature
├── apps/                the website: api/ (Go) and web/ (Next.js), and the interview app
├── practice/dsa/        DSA problems with tests: make dsa p=two-sum
├── Makefile             make run starts everything in Docker; make be / make fe for development
└── docs/features/       how the handbook works, one page per feature
```

## Website

The handbook is also a website (`apps/web` reads it through the API in `apps/api`). To read it locally, run `make run`: it starts everything in Docker, the website on http://localhost:3100 and interview practice on http://localhost:8765, and `make stop` ends it. Details in [F06 Handbook website](docs/features/F06-handbook-website.md#run-it-locally).

## Features

What the handbook does and how it works is described in [docs/features](docs/features/README.md).
