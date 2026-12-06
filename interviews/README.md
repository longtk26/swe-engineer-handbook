# Interviews

Mock interview sessions from interview practice ([F07](../docs/features/F07-interview-practice.md)), one folder each: `<yyyy-mm-dd>-<company or role>/`.

| File | What |
|---|---|
| `inputs.md` | The company information and job description you pasted, or the handbook pages in focus |
| `plan.md` | Topics, how well the handbook covers them, knowledge gaps and the planned questions |
| `transcript.md` | What the interviewer asked and what you answered (from speech-to-text) |
| `feedback.md` | Verdict, a score and model answer per question, pages to review, next steps |
| `session.json` | The full state the app reads; the Markdown files are generated from it |

The app writes these files; don't edit them by hand. Nothing here is deployed: the API image copies only `concepts/` and `README.md`.
