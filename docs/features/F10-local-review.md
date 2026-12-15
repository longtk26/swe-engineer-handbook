# F10 Local review

| Status | Related features |
|---|---|
| In progress | [F03 Review workflow](F03-review-workflow.md), [F05 Progress tracking](F05-progress-tracking.md), [F06 Handbook website](F06-handbook-website.md), [F07 Interview practice](F07-interview-practice.md) |

## In short

On the website running on your machine, you can approve a page with one button, highlight any text to comment or ask a question, and talk it through with claude or agy in the comment's own window: they answer there, and fix the page when you ask. You never leave the page or run a command. It never runs on the public site.

## Why

Reviewing used to mean reading on the site, then switching to an editor or a chat to say what's wrong and where. A comment pinned to the exact sentence is faster to write and leaves no doubt about what to change. Approving with a button also updates the frontmatter and the progress table in one step, so nothing is forgotten.

## How it works

![Local review: the browser, the website, the local API, the comment agent and the files](diagrams/local-review.drawio.svg)

**In short:** the website sends approvals and comments to the local API, and Ask or Fix page to the comment agent, which runs claude or agy on your machine. The API notices file changes, so your open page reloads with the fix.

1. **Start the site locally.** `make run` (Docker), or `make be` and `make fe`. Both turn on `REVIEW_ENABLED`, and the review bar appears above every page. Vercel and Render never set it, so the public site has no review controls and its API has no review routes.
2. **Approve.** The bar shows the page's status and an **Approve** button for a draft or needs-rewrite page. Approving sets `status: approved` and today's `last_reviewed` in the page, marks its row ✅ in the track README and recounts the **Progress:** line. The Draft badge disappears at once.
3. **Comment or ask.** Select text in the page, click **Comment**, and write what should change or what you don't understand. Press **Ask claude** (Ctrl or ⌘ + Enter) for an answer, **Fix page** to have the page changed, or **Save** to keep the comment for later. The text gets a warm underline; click it to open the comment again. The bar lists all of a page's comments with **Show in page**, Resolve and Delete.
4. **Saved as files.** Each page with comments has `reviews/<track>/<section>/<page>.json`: the quoted text, 40 characters before and after it, the heading above it, your comment and its status. Commit them like any other file, so agents on another machine see them too ([format](../../reviews/README.md)).
5. **Talk in the card.** The comment box becomes a conversation in the same place, and a row with a timer shows while the agent works.
   - **Ask** sends the page and the conversation to the agent. It answers in the card and changes no file; the comment stays open.
   - **Reply** with a follow-up, then Ask again, or press **Fix page**: the agent changes the page as the conversation asks, says what it changed, and the comment is resolved. Replying to a resolved comment opens it again.
   - Pick who answers with the **claude | agy** toggle in the comment box, the card or the review bar; it's one choice for all three, and the browser remembers it. Each uses its usual model (`CLAUDE_MODEL`, or agy's default, in `apps/interview/.env`). One run at a time; the bar's **Fix page for all N open comments** works through every open comment at once.
   - The same steps work from a chat ("fix my review comments", the `handbook-review` skill) or a terminal (`make review-fix [p=<page.md>] [brain=claude|agy]`).
6. **See the fix.** The API checks the files every 2 seconds. When a page or a review file changes, it reloads the content, and the open page re-renders with the new text while the card stays open on the newest message. Review it, then approve or comment again.
7. **Where the agent runs.** The `claude` and `agy` CLIs run on your machine, outside Docker: on macOS a Linux container can't run them ("Exec format error"). `make run` and `make fe` start a small comment agent on 127.0.0.1:8767 (`make review-agent` runs it in the foreground; its log is `.review-agent.log`; `make stop` ends it). The website calls it at `REVIEW_AGENT_URL`. On Linux, `make run` uses the interview app ([F07](F07-interview-practice.md)) instead.

| Piece | Where |
|---|---|
| Review routes and file watcher | `apps/api/app/modules/review` (only when `REVIEW_ENABLED` is on) |
| Review bar, comment box and card, highlights | `apps/web/src/features/review` |
| Comment files | `reviews/` |
| Skill for claude and agy | `.agents/skills/handbook-review/SKILL.md`, linked into `.claude/skills/` |
| Ask and Fix runs | The comment agent, `POST`/`GET /api/review/fix` (`apps/interview/interview/review_server.py`, `review_jobs.py`, `review_fix.py`); the interview app serves the same routes; `make review-fix` from a terminal |

## Rules

- **Local only.** `REVIEW_ENABLED` is never set on Render or Vercel. The review routes write to the repository, so they must never be reachable from the internet; `make run` binds every port to 127.0.0.1.
- **Only you approve.** The Approve button is yours. Agents never set `approved`, and a page they change goes back to `draft` ([F03](F03-review-workflow.md)).
- **Agents reply and resolve, you delete.** An agent's answers go into the comment's thread, written by the app, not by the agent; it never deletes a comment. Delete resolved comments on the site when you're done with them, or keep them as a record.
- **A comment asks for a change; it doesn't change the status.** The page keeps its status until an agent fixes it (then it's draft) or you approve it.

## Next steps

- Try a full round on real pages: ask about a few drafts, have one fixed, and check the answers. The comment agent needs the interview app's Python setup (`make interview-setup`, once).
- Maybe later: a "Request changes" button that sets `needs-rewrite`, and a list of all open comments across the handbook.
