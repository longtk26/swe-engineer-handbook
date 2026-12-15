# Review comments

The owner's comments on handbook pages, left on the local website ([F10](../docs/features/F10-local-review.md)). The API writes one JSON file per page that has comments, at the page's path under `concepts/`:

`concepts/dsa/01-foundations/big-o-time-and-space-complexity.md` → `reviews/dsa/01-foundations/big-o-time-and-space-complexity.json`

Each comment holds the highlighted text (`quote`, with `prefix` and `suffix` around it), the `heading` it sits under, the owner's first message (`body`), the conversation after it (`thread`: `{by, text, at}`, by `owner`, `claude` or `agy`), and its `status`: `open` until claude or agy fixes it, then `resolved`. The file is removed when its last comment is deleted.

Talk to claude or agy in the comment's card on the site (Ask, Fix page), ask them in a chat to "fix my review comments" (the [handbook-review](../.agents/skills/handbook-review/SKILL.md) skill), or run `make review-fix [p=<page.md>] [brain=claude|agy]`.
