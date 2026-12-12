# F02 Concept page template

| Status | Related features |
|---|---|
| In progress | [F01 Handbook structure](F01-handbook-structure.md), [F03 Review workflow](F03-review-workflow.md), [F04 Diagrams](F04-diagrams.md), [F06 Handbook website](F06-handbook-website.md), [F07 Interview practice](F07-interview-practice.md), [F08 DSA and coding interviews](F08-dsa-and-coding-interviews.md), [F09 System design and design interviews](F09-system-design-and-design-interviews.md) |

## In short

Every concept page has the same sections in the same order, so you always know where to look. The template is [templates/concept.md](../../templates/concept.md).

## Why

When every page has the same shape, you can skim the TL;DR for a quick refresh, jump to the self-check to test yourself, or read the whole page to relearn it. It also keeps Claude's drafts consistent, which makes reviewing faster.

## How it works

A page starts with a small block of details (frontmatter), then has these sections:

| Section | What it holds | Who writes it |
|---|---|---|
| Frontmatter | Title, track, section, roadmap group, roadmap link, `status`, `last_reviewed` | Claude; you set `approved` and `last_reviewed` |
| **TL;DR** | Two or three sentences you could say in an interview | Claude |
| **The problem** | A concrete situation where the obvious approach breaks, ending with the question the concept answers | Claude |
| **How it works** | A diagram, a bold **In short:** summary, then short steps; each part opens with the smaller problem it solves | Claude |
| **In practice** | How it shows up in real code or systems, with a small example | Claude |
| **Pitfalls** | Common mistakes and how to avoid them | Claude |
| **Self-check** | Questions to test yourself, with answers hidden in a fold-out | Claude |
| **Related** | Links to related concepts, with how they relate | Claude |
| **References** | Official docs, specs or papers | Claude |

**Reading for review:** read the TL;DR, then answer the self-check questions before opening the answers.

Each section folder also has an overview page from [templates/section.md](../../templates/section.md): a short introduction, a diagram, and the section's concepts grouped as on the roadmap.

**Design pages.** The System Design track's building blocks and case studies use [templates/design.md](../../templates/design.md) instead. Its parts follow the four steps of a design interview (requirements, estimation, API and data model, high-level design, deep dives, bottlenecks, a 45-minute plan, follow-up questions), and it keeps TL;DR, Self-check, Related and References like a concept page ([F09](F09-system-design-and-design-interviews.md)).

## Rules

- **Problem before concept** (owner's decision, 2026-12-12). A concept exists because someone hit a problem, so the page shows the problem first and names the concept as the answer.
- **Short blocks and pictures** (owner's decision, 2026-12-12). No paragraph over 3 sentences, a concept page under about 1,600 words, and at least one diagram followed by an **In short:** summary. The `handbook-writing` skill (`.agents/skills/handbook-writing/`) holds the details for both Claude Code and agy. Pages written before this rule still use **Why it matters**; they move to the new shape when they are next rewritten.
- Never drop TL;DR, Self-check or Related. Other sections stay only when they help the reader: Pitfalls appear only where readers really make mistakes, so basic knowledge pages have none (owner's decision, 2026-12-04).
- Page text is about the subject, never about the handbook's structure (tracks, sections).
- No "My experience" section: every part of a page should help the reader understand the concept quickly (owner's decision, 2026-12-04).
- Related links go both ways: if page A links to B, B links back to A.
- References are official sources only, and only links that were actually opened.

## Next steps

- Adjust the template after the M1 pilot (sections 01 and 02 of the AI track), based on your review, before writing the remaining sections.
