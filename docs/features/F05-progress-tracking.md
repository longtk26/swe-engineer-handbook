# F05 Progress tracking

| Status | Related features |
|---|---|
| Planned | [F01 Handbook structure](F01-handbook-structure.md), [F03 Review workflow](F03-review-workflow.md) |

## In short

Each track's README has a table listing every section and concept with its status, so you can see at a glance what's written, what's waiting for your review, and what's approved.

## Why

A track has dozens of pages. Without one overview it's hard to know where you are, what to review next, or how much is left.

## How it works

The track README (for example `concepts/ai/README.md`) has one table per section:

```markdown
### 02 How LLMs Work

| Concept | Group | Status |
|---|---|---|
| [Tokens](02-how-llms-work/tokens.md) | Core LLM Elements | ✅ approved |
| [Context window](02-how-llms-work/context-window.md) | Common Terminology | 📝 draft |
| Sampling parameters | Core LLM Elements | ⬜ not-started |
```

Above the tables, a summary line counts pages per status for the whole track, e.g. `12 approved · 6 draft · 1 needs-rewrite · 51 not-started`.

A concept that isn't written yet has no link, only its name.

## Rules

- The status in the table always matches the `status` at the top of the page. The page is the source of truth.
- Claude updates the table in the same change that writes, rewrites or approves a page.

## Next steps

- M1: create the AI track README with all 18 sections and every concept listed as `not-started`.
- Later, maybe: a small script that rebuilds the tables from each page's `status`, so they can't drift.
