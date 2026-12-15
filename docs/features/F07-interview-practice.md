# F07 Interview practice

| Status | Related features |
|---|---|
| In progress | [F01 Handbook structure](F01-handbook-structure.md), [F02 Concept page template](F02-concept-template.md), [F03 Review workflow](F03-review-workflow.md), [F08 DSA and coding interviews](F08-dsa-and-coding-interviews.md), [F09 System design and design interviews](F09-system-design-and-design-interviews.md), [F10 Local review](F10-local-review.md) |

## In short

A local web page that runs a spoken mock interview. An AI interviewer asks questions out loud, you answer by voice, and it follows up like a real interviewer would. At the end you get a scored debrief that points back to the handbook pages to review. Paste a job posting to target a real role. When the role needs knowledge the handbook doesn't cover yet, the app suggests the missing pages and can draft them first.

## Why

Reading the handbook checks that you understand a concept. An interview checks that you can explain it out loud, under time pressure, to someone who asks "why?". Practising that needs a partner who knows what you studied and what the job asks for. Here that partner runs on your own machine, for free.

## How it works

Start it with `make interview` and open <http://localhost:8765>. The app lives in `apps/interview/` and never ships with the website.

1. **Choose a mode.**
   - **Job interview:** paste the job description and some company information. You can also import a posting: give a careers-page link (company site, Greenhouse, Lever, Ashby…) or paste the posting's text. The interviewer then pulls out the role and job description, and researches the company: product, scale, tech stack, engineering blog, recent news, and things to show interest in. LinkedIn has no API for reading job posts, and its terms forbid automated access. So the app never opens LinkedIn links: open the job yourself, copy all of it and paste it.
   - **From my handbook:** type a focus, such as "Mid-level backend interview: databases, APIs and auth". The interviewer picks the pages that fit and suggests pages for what's missing, as for a job. Or tick pages to be tested on those only.
   - **Coding interview:** a mock coding interview on a DSA problem, with a code editor, Run and a four-skill debrief. It has its own flow, described in [F08](F08-dsa-and-coding-interviews.md).
   - **Explain drill:** a six-minute round with no code: hear a problem, think for a minute, explain your approach out loud for two, answer one or two follow-ups, and get four scores and a model explanation read back. Described in [F08](F08-dsa-and-coding-interviews.md).
   - **System design:** a timed design round on a whiteboard (Excalidraw) with a notes panel, and a six-area debrief. It has its own flow, described in [F09](F09-system-design-and-design-interviews.md).
2. **Plan.** The interviewer reads the job description (or your focus) and the handbook's index: the TL;DR of every written page, and each track README's planned concepts. It lists the topics the interview will probe and how well the handbook covers each one: covered, partial or missing. Then it writes the questions with the points a strong answer covers, mostly from pages you've written. With ticked pages, it reads those pages in full and asks only about them.
3. **Fill knowledge gaps.** For each missing topic, the app proposes a page, at the path where the track README already plans it when it can, such as `concepts/backend/12-message-brokers/…`. **Draft page** asks the interviewer CLI (claude or agy) to write it from the concept template with `status: draft`, following the writing rules in `CLAUDE.md` and the `handbook-writing` skill (problem first, short blocks, diagrams with a summary). It updates the section and track READMEs. The drafter writes each diagram as Mermaid in `diagrams/<name>.mmd`; after its turn the app renders them (`scripts/diagrams.py`), resumes the same conversation once with the PNGs so the drafter can fix overlaps, renders again and deletes the sources. Without draw.io (in Docker) the `.mmd` files stay for `make diagrams` on the host. `make redraft p=<page> brain=claude|agy` runs the same steps to rewrite an existing draft, and `make review-fix` (or Ask and Fix page in a review comment's card, through the same code in a small comment agent) to answer and fix your review comments ([F10](F10-local-review.md)). Headless agy may run only plain read-only shell commands (`ls`, `find`, `cat`, `grep` …, one per call); when it trips over one it isn't allowed, the app resumes the same conversation up to three times with a reminder, so the work done so far isn't lost. Review it like any other draft ([F03](F03-review-workflow.md)). You can also skip a gap and interview anyway.
4. **Interview.** The interviewer speaks each question through Kokoro TTS. Press Space (or the mic) and answer: your words appear as you speak, because Chrome's speech recognition writes them down live. Press Space again when you're done; you can fix the text before sending. **Clear** (or Esc) wipes what you've said and lets you start the answer over, even while the mic is on. If you can't use the mic, switch to **Type** and write your answers; the page switches by itself when the mic is missing or blocked. The interviewer then decides what a real one would do: ask a follow-up (up to the number you set), clarify the question, or move on. It never says whether you were right. Its private notes and scores are saved for the debrief.
5. **Feedback.** At the end, or when you click **End and get feedback**, you get a verdict and strengths and weaknesses. Each question you answered gets a score out of 5, what was good, what was missing, a model answer, and the handbook pages to review.

Each interview is saved in `interviews/<yyyy-mm-dd>-<company or role>/`: `inputs.md`, `plan.md`, `transcript.md`, `feedback.md` and `session.json`. The folder is committed with the handbook. The website never reads it: the API's image copies only `concepts/` and `README.md`.

| Part | Choice | Why |
|---|---|---|
| Interviewer | `claude -p` (pinned to Claude Sonnet 5.5) or `agy -p` (its default model, or one you pick), headless, conversation kept with `--resume` / `-r`. Both get the prompt on stdin (agy as one `stream-json` message), so a long job plan fits. Outside drafting, agy may not run shell commands: when importing a posting it researches with its web search only | Uses your existing CLI login: no API key, no extra cost. Sonnet answers a turn in ~4 s |
| Text to speech | [Kokoro-82M](https://github.com/hexgrad/kokoro) as ONNX ([kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)), int8 | Apache 2.0, natural voice, ~3× faster than real time on a laptop CPU |
| Speech to text | Chrome's [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) (`SpeechRecognition`, audio goes to Google's recogniser) | Hears accented English far better than the local Parakeet model it replaced, with no model to download or keep in RAM. Needs Chrome and the internet |
| Page and mic | A plain web page in the browser | The browser handles the microphone, so WSL2 needs no audio setup |

Timings are in [apps/interview/README.md](../../apps/interview/README.md).

## Rules

- **Off by default.** The server starts only with `INTERVIEW_ENABLED=true` in `apps/interview/.env`, which is never committed.
- **Local only.** It binds to `127.0.0.1` and is never deployed.
- **Drafted pages are drafts.** A page the app drafts is `status: draft` until the owner approves it, like any other page. The app never commits.
- **Edited pages go back to draft.** When a draft changes an existing page's content, that page goes back to `status: draft` so the owner reviews it again. Adding or updating Related links alone keeps the page's status, approved included. Nothing the app writes is ever set to `approved`.
- **Interview turns don't load the handbook's `CLAUDE.md`.** The interviewer runs from `~/.local/state/handbook-interview/` with no tools. Only drafting a page runs inside the repository.

## Next steps

- A diagram of the flow (plan → gaps → interview → feedback) for this page.
- Speak the question while it's still being written (stream the CLI's output), to cut the wait after each answer.
- Track scores per topic across interviews, and suggest which pages to review.
