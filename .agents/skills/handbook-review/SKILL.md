---
name: handbook-review
description: How to read and fix the owner's review comments on handbook pages. The owner highlights text on the local website and leaves comments, saved as JSON in reviews/; this skill says where they are, how to find the quoted text in the Markdown, how to fix it, and how to mark each comment resolved. Use when asked to fix, address, apply or look at review comments, or "my comments", on any page under concepts/, in Claude Code or in agy.
---

# Fixing review comments

The owner reviews pages on the local website (`make run`, or `make be` and `make fe`; F10). They highlight text, write what should change, and approve pages that are done. Comments are saved in the repository, so claude or agy on any machine can read and fix them.

## Where comments are

One JSON file per page that has comments, in `reviews/` with the same path as the page:

| Page | Its comments |
|---|---|
| `concepts/dsa/01-foundations/big-o-time-and-space-complexity.md` | `reviews/dsa/01-foundations/big-o-time-and-space-complexity.json` |
| `concepts/dsa/01-foundations/README.md` (section overview) | `reviews/dsa/01-foundations/README.json` |

To find every page with open comments: `grep -rl '"status": "open"' reviews/`.

```json
{
  "page": "concepts/dsa/01-foundations/big-o-time-and-space-complexity.md",
  "comments": [
    {
      "id": "c1a2b3c4",
      "quote": "Big-O is an upper bound on growth",
      "prefix": "drop the constants: 3n + 20 is O(n). ",
      "suffix": "; it says nothing about how fast one",
      "heading": "How it works › Count how the steps grow",
      "body": "Say what an upper bound means with an example.",
      "status": "open",
      "createdAt": "2026-12-15T10:00:00Z",
      "resolvedAt": "",
      "thread": [
        { "by": "claude", "text": "An upper bound means …", "at": "2026-12-15T10:01:00Z" },
        { "by": "owner", "text": "Please add that to the page.", "at": "2026-12-15T10:02:00Z" }
      ]
    }
  ]
}
```

- **quote** is the text as the page shows it, with whitespace collapsed. Markdown marks (`**`, `` ` ``, link brackets) may sit inside it in the source, and a quote can span a table cell or a list item.
- **prefix** and **suffix** are up to 40 characters around it. Use them when the quote appears more than once.
- **heading** is "Heading › Subheading" above the quote.
- **body** is the owner's first message: a change, or often a question about something they don't understand yet. Answer a question correctly (check official docs when unsure), then add the explanation to the page where a reader would have the same question.
- **thread** is the conversation after it, oldest first: `by` is `owner`, `claude` or `agy`. Act on the owner's latest message. Older files may have no `thread`, or an empty `reply` field from before threads; treat both as an empty thread.

## How to fix them

1. **Read first:** `CLAUDE.md`, the `handbook-writing` skill, the page, and its review file.
2. **One comment at a time.** Find the quote under its heading and make the change the comment asks for. Change only what the comments ask, plus what the change forces: a Self-check answer that no longer matches, a Related link (both ways), a diagram whose labels changed.
3. **Keep the page's style:** the `handbook-writing` rules still hold (short blocks, problem first, a diagram with **In short:**). Diagrams go through `make diagrams` (F04).
4. **Resolve each fixed comment** in the review file: append `{"by": "claude", "text": …, "at": …}` to its `thread` (`"agy"` in agy; `at` is the current UTC time, `2026-12-15T10:30:00Z`), set `"status": "resolved"` and `"resolvedAt"` to the same time. The text is one sentence on what changed; for a question, the answer itself in 2–4 plain sentences, then where it was added to the page. The owner reads it in the comment's card. Keep every other field and the file's shape. Never delete comments: the owner deletes them on the site.
5. **Can't fix one?** Leave it `"open"` and append the reason to its `thread` (a question for the owner, a conflict with another comment).
6. **Status:** a page you changed goes back to `status: draft` if it was `approved` or `needs-rewrite`. Update its row and the **Progress:** line in the track README (CLAUDE.md, Review workflow). Never set `approved`: only the owner does, with the Approve button.

The local website watches these files: when you save the page and the review file, the owner's open page reloads with the fix, and the comment's card shows your reply.

## From the website, or headless

The owner usually never runs a command: they talk to claude or agy in the comment's card on the website (**Ask** answers, **Fix page** changes the page). A small comment agent (`make run` starts it) runs the CLI for them, and the app, not the agent, writes the replies into `reviews/`: in that run, don't edit the JSON. `make review-fix [p=<page.md>] [brain=claude|agy]` runs the fix from a terminal, for one page or for every page with open comments.
