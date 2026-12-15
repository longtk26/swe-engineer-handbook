# F05 Progress tracking

| Status | Related features |
|---|---|
| In progress | [F01 Handbook structure](F01-handbook-structure.md), [F03 Review workflow](F03-review-workflow.md), [F06 Handbook website](F06-handbook-website.md), [F10 Local review](F10-local-review.md) |

## In short

Each track's README has a table listing every section and concept with its status, so you can see at a glance what's written, what's waiting for your review, and what's approved.

## Why

A track has dozens of pages. Without one overview it's hard to know where you are, what to review next, or how much is left.

## How it works

The track README (for example [concepts/ai/README.md](../../concepts/ai/README.md)) has one table per section:

```markdown
### 01 How LLMs Work

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Tokens](01-how-llms-work/tokens.md) | Core LLM Elements | | ✅ approved |
| [Sampling parameters](01-how-llms-work/sampling-parameters.md) | Core LLM Elements | Sampling Parameters, Temperature, Top-K, Top-P, Repetition Penalties | 📝 draft |
| Chain of thought | Prompting Techniques | CoT | ⬜ not-started |
```

- **Covers** lists the roadmap topics a page includes when it combines several of them, so every roadmap topic can be traced to a page.
- A concept that isn't written yet has no link, only its name.
- A roadmap topic explained on another page gets the status `↪` and points there, e.g. `↪ 03 Function calling`.

Above the tables, a summary line counts pages per status for the whole track, e.g. `0 approved · 10 draft · 0 needs-rewrite · 82 not-started (92 pages)`.

Each section README repeats the status of its own pages, grouped as on the roadmap.

## Rules

- The status in the table always matches the `status` at the top of the page. The page is the source of truth.
- Claude updates the table in the same change that writes, rewrites or approves a page.

## Next steps

- Frontend, Backend and DevOps have their indexes.
- Later, maybe: a small script that rebuilds the tables from each page's `status`, so they can't drift.
