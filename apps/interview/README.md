# Interview practice app

Local mock interviews, spoken out loud, built on the handbook. How it works and why: [F07](../../docs/features/F07-interview-practice.md).

Runs only on your machine. No API key: the interviewer is your logged-in `claude` (Claude Code) or `agy` CLI. Speech is free, open-source and runs on the CPU.

## Run it

```bash
make interview-setup   # once: Python env (uv), Kokoro voice (~120 MB), Parakeet speech model (~650 MB), Excalidraw (~6 MB)
# set INTERVIEW_ENABLED=true in apps/interview/.env
make interview         # then open http://localhost:8765 (from Windows too, under WSL2)
```

Needs `uv`, `ffmpeg`, and `claude` or `agy` logged in.

Or run it in Docker with the website: `make run` (after `make interview-setup` once, for the models, the whiteboard and `.env`). The container (`Dockerfile`, `docker-entrypoint.sh`) holds Python, ffmpeg, Node and the packages; it mounts the repository, so interviews and drafted pages land in your working folder as your user. It also mounts your `claude` and `agy` binaries with their logins (`~/.claude`, `~/.claude.json`, `~/.gemini`) and the Hugging Face cache with the speech model. In the container, code runs without the network sandbox (`unshare` isn't allowed there); time and memory limits still apply. Use headphones, so the mic doesn't pick up the interviewer's voice.

## Parts

| File | Job |
|---|---|
| `interview/server.py` | FastAPI: JSON API under `/api`, the page under `/` |
| `interview/engine.py` | The flow: import a posting → plan → draft missing pages → question turns → feedback |
| `interview/coding.py` | The coding interview ([F08](../../docs/features/F08-dsa-and-coding-interviews.md)): a brief checked against the tests → phased turns with Run → the four-skill debrief |
| `interview/coding_prompts.py` | The coding interview's prompts and JSON schemas |
| `interview/dsa.py` | The DSA problem catalogue, problem folders, stubs, the phase plan, and runs through `practice/dsa/runner.py check` |
| `interview/coding_views.py` | A coding interview's files: `solution.py` or `.ts`, `runs.md`, and `plan.md` once it's over |
| `interview/drill.py` | The explain drill ([F08](../../docs/features/F08-dsa-and-coding-interviews.md)): a problem read aloud → one minute to think → two to explain → up to two follow-ups → four-area scores |
| `interview/drill_prompts.py` | The explain drill's prompts and JSON schemas |
| `interview/drill_views.py` | A drill's files: `inputs.md`, `transcript.md`, and `plan.md` and `feedback.md` once it's over |
| `interview/design.py` | The system design interview ([F09](../../docs/features/F09-system-design-and-design-interviews.md)): cases, the brief → timed steps with the whiteboard → the six-area debrief |
| `interview/design_prompts.py` | The system design interview's prompts and JSON schemas |
| `interview/design_views.py` | A design interview's files: `whiteboard.excalidraw`, the notes and board in `transcript.md`, and `plan.md` once it's over |
| `interview/whiteboard.py` | Reads an Excalidraw scene as text for the interviewer: shapes, labelled arrows, free text, and what changed |
| `interview/rounds.py` | What the timed rounds (coding, design, drill) share: phase times, the clock line, the per-session turn lock |
| `interview/prompts.py` | Every prompt and the JSON schema each reply must match |
| `interview/review_fix.py` | Answers or fixes the owner's review comments on one page ([F10](../../docs/features/F10-local-review.md)) and records the replies in each comment's thread; `make review-fix` runs it from a terminal |
| `interview/review_jobs.py` | Runs one Ask or Fix page at a time in the background, for the website's comment cards |
| `interview/review_server.py` | The comment agent on 127.0.0.1:8767 (`make review-agent`; `make run` and `make fe` start it): `/api/status` and `/api/review/fix`, the same routes this app serves. It runs on the host so claude and agy work when the website is in Docker on macOS |
| `interview/brains.py` | Runs `claude -p` or `agy -p` headless and continues the conversation (`--resume` / `-r`) |
| `interview/speech.py` | Kokoro TTS, loaded on first use. Parakeet STT behind `/api/stt` is no longer used by the page and loads only if called |
| `interview/handbook.py` | Reads `concepts/`: written pages, TL;DRs, and what each track README plans |
| `interview/sessions.py` | Saves each interview under `interviews/<date>-<slug>/` |
| `scripts/vendor.py` | Downloads Excalidraw and React (pinned, sha512-checked) into `static/vendor/`, which git ignores; run by `make interview-setup` |
| `static/` | The page: plain HTML, CSS and JavaScript, no build step. The coding room's editor is a textarea over a highlighted copy of its text (`CodeEditor` in `app.js`): indentation keys, no autocomplete. Speech to text: `LiveTranscript` in `app.js` uses Chrome's Web Speech API (`SpeechRecognition`, audio goes to Google's recogniser, so it needs Chrome and the internet) and starts a new listening session whenever Chrome ends one |

## Settings (`.env`)

| Key | Default | Meaning |
|---|---|---|
| `INTERVIEW_ENABLED` | `false` | The server refuses to start unless `true` |
| `INTERVIEW_HOST`, `INTERVIEW_PORT` | `127.0.0.1`, `8765` | Where the page is served |
| `REVIEW_AGENT_HOST`, `REVIEW_AGENT_PORT` | `127.0.0.1`, `8767` | Where the comment agent listens (it doesn't need `INTERVIEW_ENABLED`) |
| `INTERVIEW_BRAIN` | `claude` | Default interviewer: `claude` or `agy` (switchable per interview) |
| `CLAUDE_MODEL` | `claude-sonnet-5-5` | claude always uses this model, for every step |
| `AGY_MODEL` | empty | Empty uses agy's own default (`~/.gemini/antigravity-cli/settings.json`); the setup page can override it per interview |
| `STT_MODEL` | `nemo-parakeet-tdt-0.6b-v2` | Or `whisper-base` on a machine with little free RAM |
| `TTS_VOICE`, `TTS_SPEED` | `af_heart`, `1.0` | Any Kokoro English voice: `af_*`, `am_*` (American), `bf_*`, `bm_*` (British) |

## Measured on this machine

Intel i5-11320H (4 cores, 8 threads), 7.6 GB RAM, no GPU, WSL2, 2026-12-06:

| Step | Time |
|---|---|
| Kokoro int8: speak a 10 s question | 3.2 s (first sentence plays after ~0.8 s) |
| Parakeet int8: transcribe a 35 s answer | 2.5 s, 2.2 % word error rate, ~1.6 GB RAM |
| Live captions (Parakeet, before Chrome speech): text behind your voice | ~1 s; final text ready when you stop the mic |
| `claude -p` (Sonnet 5.5), one interview turn | ~4 s |
| `agy -p`, one interview turn | 10–17 s |
| Plan from a job description | ~30 s |
| Import a posting and research the company | ~90 s |
| Feedback report | ~35 s |

Compared and not chosen: faster-whisper `small.en` (same accuracy, 4× slower), `base.en` (lighter at ~400 MB, 4.4 % errors), `distil-small.en` (slower than real time on this CPU).
