# F03 Review workflow

| Status | Related features |
|---|---|
| Done | [F02 Concept page template](F02-concept-template.md), [F05 Progress tracking](F05-progress-tracking.md), [F07 Interview practice](F07-interview-practice.md), [F08 DSA and coding interviews](F08-dsa-and-coding-interviews.md), [F09 System design and design interviews](F09-system-design-and-design-interviews.md) |

## In short

Claude writes drafts; you review them. A page only becomes yours when you mark it approved. Each page's status is saved at the top of the page.

## Why

The handbook is your knowledge, not Claude's. Reviewing every page means you read and understand each concept, catch anything wrong or not useful to you, and only keep explanations you agree with.

## How it works

![How a page moves between statuses](diagrams/review-workflow.drawio.svg)

Only you can move a page to approved. Any change from Claude sends it back to draft.

| Status | Meaning | Set by |
|---|---|---|
| ⬜ not-started | Planned, not written | Claude, when the track index is created |
| 📝 draft | Written, waiting for review | Claude |
| 🔁 needs-rewrite | You asked for changes | Claude, when you give feedback |
| ✅ approved | Reviewed and accepted | **You only** |

**A review round:**

1. Claude writes one section (about 4 to 10 pages) and sets each page to `draft`.
2. You read them. Git shows exactly what was added or changed.
3. For each page, either:
   - accept it: set `status: approved` and `last_reviewed: YYYY-MM-DD` at the top of the page, or ask Claude to do it, or
   - ask for changes: tell Claude what to change, in chat or as a note in the page (see below).
4. Claude rewrites the pages you flagged, sets them back to `draft`, and you review again.
5. Claude updates the progress table in the track's README ([F05](F05-progress-tracking.md)).

**Leaving a note in a page.** Write it where it applies, in this form, and Claude removes it once it's handled:

```markdown
> [!NOTE]
> Review: too abstract, add an example with a real API call.
```

## Rules

- Claude never sets `approved`.
- One section per round, so each review stays small.
- An approved page that Claude changes goes back to `draft`, even for a small change.

## Next steps

None for now.
