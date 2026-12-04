# F01 Handbook structure

| Status | Related features |
|---|---|
| In progress | [F02 Concept page template](F02-concept-template.md), [F05 Progress tracking](F05-progress-tracking.md), [F06 Handbook website](F06-handbook-website.md) |

## In short

The handbook is split into **tracks** (AI, Backend, Frontend, DevOps). Each track is split into numbered **sections**, and each section holds one page per **concept**. The order comes from the matching roadmap on roadmap.sh.

## Why

A list of notes grows messy fast. Following a well-known roadmap gives a clear reading order, shows what's still missing, and makes it easy to find a page again: if you know where a topic sits on the roadmap, you know where it sits in the handbook.

## How it works

![The handbook is split into tracks, sections and concepts](diagrams/handbook-structure.drawio.svg)

The roadmap only decides the order. The handbook decides the content.

**Folders.** Each level is a folder with a `README.md`:

```
concepts/
└── ai/                              a track
    ├── README.md                    sections in order + progress table
    ├── 01-introduction/             a section, numbered in roadmap order
    │   ├── README.md                section overview + diagram
    │   ├── diagrams/
    │   └── ai-engineer-vs-ml-engineer.md   a concept page
    └── 02-how-llms-work/
```

**Tracks and their roadmaps:**

| Track | Folder | Roadmap | When |
|---|---|---|---|
| AI Engineer | `concepts/ai/` | [roadmap.sh/ai-engineer](https://roadmap.sh/ai-engineer) | First |
| Frontend | `concepts/frontend/` | [roadmap.sh/frontend](https://roadmap.sh/frontend) | In progress |
| Backend | `concepts/backend/` | [roadmap.sh/backend](https://roadmap.sh/backend) | In progress |
| DevOps | `concepts/devops/` | [roadmap.sh/devops](https://roadmap.sh/devops) | Later |

**How a roadmap becomes folders.** A roadmap.sh roadmap has three levels: the main topics down its middle, groups of subtopics beside each one, and the subtopics themselves. They map like this:

| On the roadmap | In the handbook |
|---|---|
| A main topic, e.g. "How LLMs Work" | A section folder, e.g. `02-how-llms-work/` |
| A group, e.g. "Core LLM Elements" | A heading in the section README, and the `group` field of each page |
| A subtopic, e.g. "Tokens" | A concept page, e.g. `tokens.md` |
| A group of products, e.g. "Popular Vector DBs" | One comparison page for the whole group |

## Rules

- Folder and file names are lowercase and hyphenated. Section folders start with a two-digit number in roadmap order.
- Product groups share one comparison page, and closely related topics can share a page (the page's **Covers** column in the track README lists which roadmap topics it includes). This keeps a track readable: 92 pages for AI instead of about 190.
- **A shared topic lives in one track.** When several roadmaps list the same topic, it gets one page in the track where it fits best, and the other tracks list it with `↪` and point there:

  | Topic | Lives in | Pointed to from |
  |---|---|---|
  | Internet, HTML, CSS, JavaScript | Frontend | Backend |
  | Git and repository hosting, HTTPS, HTTP caching | Backend | Frontend |
  | CORS, CSP | Frontend | Backend |
  | AI in Development (LLMs, prompting, agents, MCP, AI coding tools) | AI | Frontend, Backend |

- The structure follows the roadmap; the text never copies it. See the writing rules in [CLAUDE.md](../../CLAUDE.md).

## Next steps

- AI track: the index lists all 18 sections; sections 01 and 02 are drafted as the pilot. Sections 03 to 18 follow, one per review round.
- Frontend (46 pages, 21 sections) and Backend (56 pages, 22 sections) are indexed; their first sections are drafted.
- DevOps comes later.
