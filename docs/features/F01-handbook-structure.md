# F01 Handbook structure

| Status | Related features |
|---|---|
| In progress | [F02 Concept page template](F02-concept-template.md), [F05 Progress tracking](F05-progress-tracking.md), [F06 Handbook website](F06-handbook-website.md), [F07 Interview practice](F07-interview-practice.md), [F08 DSA and coding interviews](F08-dsa-and-coding-interviews.md), [F09 System design and design interviews](F09-system-design-and-design-interviews.md) |

## In short

The handbook is split into **tracks** (Basics, AI, Backend, Frontend, DevOps, DSA, System Design). Each track is split into numbered **sections**, and each section holds one page per **concept**. The order comes from the matching roadmap on roadmap.sh.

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
    ├── 01-how-llms-work/            a section, numbered in roadmap order
    │   ├── README.md                section overview + diagram
    │   ├── diagrams/
    │   └── tokens.md                a concept page
    └── 02-prompt-engineering/
```

**Tracks and their roadmaps:**

| Track | Folder | Roadmap | When |
|---|---|---|---|
| Basics | `concepts/basics/` | Topics the Frontend, Backend and DevOps roadmaps share | Read first |
| AI Engineer | `concepts/ai/` | [roadmap.sh/ai-engineer](https://roadmap.sh/ai-engineer) | First |
| Frontend | `concepts/frontend/` | [roadmap.sh/frontend](https://roadmap.sh/frontend) | In progress |
| Backend | `concepts/backend/` | [roadmap.sh/backend](https://roadmap.sh/backend) | In progress |
| DevOps | `concepts/devops/` | [roadmap.sh/devops](https://roadmap.sh/devops) | In progress |
| DSA | `concepts/dsa/` | [NeetCode roadmap](https://neetcode.io/roadmap) ([F08](F08-dsa-and-coding-interviews.md)) | Indexed |
| System Design | `concepts/system-design/` | *System Design Interview*, vol. 1 (Alex Xu) ([F09](F09-system-design-and-design-interviews.md)) | Indexed |

**How a roadmap becomes folders.** A roadmap.sh roadmap has three levels: the main topics down its middle, groups of subtopics beside each one, and the subtopics themselves. They map like this:

| On the roadmap | In the handbook |
|---|---|
| A main topic, e.g. "How LLMs Work" | A section folder, e.g. `01-how-llms-work/` |
| A group, e.g. "Core LLM Elements" | A heading in the section README, and the `group` field of each page |
| A subtopic, e.g. "Tokens" | A concept page, e.g. `tokens.md` |
| A group of products, e.g. "Popular Vector DBs" | One comparison page for the whole group |

## Rules

- Folder and file names are lowercase and hyphenated. Section folders start with a two-digit number in roadmap order.
- Product groups share one comparison page, and closely related topics can share a page (the page's **Covers** column in the track README lists which roadmap topics it includes). This keeps a track readable: 92 pages for AI instead of about 190.
- **Topics every role needs live in Basics.** A topic that every role track needs in the same form, such as how the internet works, goes in the Basics track. Role tracks leave those sections out and point to Basics at their start, so each role track keeps to its own subject (owner's decision, 2026-12-04).
- **Other shared topics live in one track.** When two roadmaps list the same topic and it belongs to one role, it gets one page in that role's track, and the other tracks list it with `↪` and point there:

  | Topic | Lives in | Pointed to from |
  |---|---|---|
  | Internet | Basics | Frontend, Backend (left out of both) |
  | HTML, CSS, JavaScript | Frontend | Backend (left out) |
  | HTTPS, HTTP caching | Backend | Frontend |
  | CORS, CSP | Frontend | Backend |
  | AI in Development (LLMs, prompting, agents, MCP, AI coding tools) | AI | Frontend (left out of Backend) |
  | Containers, container orchestration, Kubernetes | DevOps | Backend |
  | CI/CD basics | DevOps | (left out of Backend) |
  | Web servers, HTTPS and TLS, serverless, service mesh, observability (the concepts) | Backend | DevOps (which keeps the tool comparisons) |
  | Caching, replication, sharding, the CAP theorem, message brokers, rate-limiting algorithms, real-time data, search engines | Backend | System Design (its design pages say how each part is used in that design) |

- **The DSA track maps differently.** Each NeetCode topic is a section; pages explain its data structures, algorithms and patterns (the `group` field says which), and its problems are a table in the section README, not pages ([F08](F08-dsa-and-coding-interviews.md)). Section 01 Foundations is the owner's addition.
- **The System Design track follows a book, not a roadmap.** *System Design Interview* (Alex Xu, volume 1) sets three sections: Foundations (concept pages), Building blocks and Case studies (design pages from `templates/design.md`). A building block can have a design page next to a Backend page on the same topic when the two cover different things: the Backend *Throttling and rate limiting* page explains the algorithms, the *Rate limiter* design page covers running one across many servers (owner's decision, 2026-12-11). Details: [F09](F09-system-design-and-design-interviews.md).
- The structure follows the roadmap; the text never copies it. See the writing rules in [CLAUDE.md](../../CLAUDE.md).

## Next steps

- Basics: Internet is approved. Version control is left out of the handbook (owner's decision, 2026-12-04).
- AI track: the index lists all 17 sections; section 01 How LLMs Work is approved. Sections 02 to 17 follow, one per review round.
- Frontend (41 pages, 19 sections) and Backend (51 pages, 18 sections) are indexed. Backend: section 01 Relational Databases is approved. The roadmap's Frontend Basics and Backend Languages blocks, the general Relational Databases/SQL page and Migrations are left out (owner's decision, 2026-12-04).
- DSA (45 pages, 19 sections, 150 problems) is indexed (2026-12-10). Sections 01 Foundations, 02 Arrays & Hashing and 03 Two Pointers are drafted.
- System Design (15 pages, 3 sections) is indexed (2026-12-11). All three sections are drafted: 01 Foundations, 02 Building blocks and 03 Case studies.
- DevOps (33 pages, 20 sections) is indexed. Containers and container orchestration moved there from Backend, and Kubernetes basics got its own page (owner's decision, 2026-12-07). Section 15 Container Orchestration is the first one written.
