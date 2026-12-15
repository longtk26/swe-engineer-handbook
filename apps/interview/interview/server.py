"""HTTP API and static page. Local only: binds to 127.0.0.1 by default and never ships with the website."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from . import brains, coding, design, drill, dsa, engine, handbook, review_server, sessions, speech
from .config import STATIC, Settings


class NewSession(BaseModel):
    mode: str = Field(pattern="^(job|handbook|coding|design|drill)$")
    title: str = ""
    company_name: str = ""
    company: str = ""
    job_description: str = ""
    source_url: str = ""
    focus: list[str] = []
    num_questions: int = Field(8, ge=3, le=20)
    max_follow_ups: int = Field(2, ge=0, le=3)
    brain: str = "claude"
    model: str = ""
    voice: str = ""
    # coding mode and the explain drill (F08)
    problem_source: str = Field("studied", pattern="^(studied|solved|unseen|specific)$")
    problem: str = ""
    lang: str = Field("py", pattern="^(py|ts)$")
    level: str = Field("medium", pattern="^(easy|medium|hard|mid|senior)$")  # coding and drill: easy-hard; design: mid, senior
    minutes: int = Field(45, ge=20, le=90)
    hints: bool = True
    # system design mode (F09)
    case: str = ""


class Turn(BaseModel):
    event: str = Field(pattern="^(speech|run|silence|periodic|time|hint|explain_start|explain)$")
    said: str = Field("", max_length=20000)
    code: str | None = Field(None, max_length=100000)  # coding
    elements: list | None = None  # system design: the whiteboard's Excalidraw elements
    scratch: str | None = Field(None, max_length=20000)  # system design: the notes panel
    quiet: int = Field(0, ge=0)


class Board(BaseModel):
    elements: list | None = None
    scratch: str | None = Field(None, max_length=20000)
    svg: str = Field("", max_length=design.MAX_SVG)


class Code(BaseModel):
    code: str = Field(max_length=100000)
    input: str = Field("", max_length=20000)


class Answer(BaseModel):
    text: str = ""


class Import(BaseModel):
    url: str = ""
    text: str = Field("", max_length=60000)
    brain: str = "claude"
    model: str = ""


class Speak(BaseModel):
    text: str = Field(max_length=2000)
    voice: str = ""
    speed: float = Field(0, ge=0, le=2)


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(title="Handbook interview", docs_url=None, redoc_url=None)

    rounds = {"coding": coding, "design": design, "drill": drill}  # the timed rounds, each with its own flow (F08, F09)

    def get(sid: str) -> dict:
        try:
            s = sessions.load(sid)
        except KeyError:
            raise HTTPException(404, "no such interview") from None
        return rounds[s["mode"]].public(s) if s.get("mode") in rounds else s  # a round's brief stays private

    def flow(sid: str):
        """The module that runs this session: coding, design, drill, or engine for the spoken interviews."""
        try:
            return rounds.get(sessions.load(sid).get("mode"), engine)
        except KeyError:
            raise HTTPException(404, "no such interview") from None

    def run(fn, *args):
        try:
            return fn(*args)
        except KeyError:
            raise HTTPException(404, "no such interview") from None
        except (ValueError, IndexError) as e:
            raise HTTPException(409, str(e)) from None
        except brains.BrainError as e:
            raise HTTPException(502, str(e)) from None

    @app.get("/api/status")
    def status():
        return {
            "brains": brains.available(),
            "default_brain": settings.brain,
            "voice": settings.tts_voice,
            "speed": settings.tts_speed,
            "stt_model": settings.stt_model,
            "pages": len(handbook.pages()),
            "whiteboard": (STATIC / "vendor" / "excalidraw" / "excalidraw.production.min.js").is_file(),
        }

    @app.get("/api/handbook")
    def handbook_tracks():
        return handbook.tracks()

    @app.get("/api/dsa/problems")
    def dsa_problems():
        return dsa.problems()

    @app.get("/api/design/cases")
    def design_cases():
        return design.cases()

    @app.get("/api/voices")
    def voices():
        return speech.voices()

    @app.post("/api/tts")
    def tts(body: Speak):
        if not body.text.strip():
            raise HTTPException(400, "nothing to say")
        wav = speech.synthesize(body.text, body.voice or settings.tts_voice, body.speed or settings.tts_speed)
        return Response(wav, media_type="audio/wav")

    @app.post("/api/stt")
    async def stt(request: Request):
        audio = await request.body()
        if not audio:
            raise HTTPException(400, "no audio")
        raw = request.headers.get("content-type", "").startswith("audio/pcm")  # live phrases: f32le, 16 kHz
        if raw and len(audio) % 4:
            raise HTTPException(400, "raw audio must be float32 samples")
        return {"text": await run_in_threadpool(speech.transcribe, audio, settings, raw)}

    @app.post("/api/extract")
    def extract(body: Import):
        if body.brain not in brains.available():
            raise HTTPException(400, f"{body.brain} is not installed")
        return run(engine.extract, body.url, body.text, body.brain, body.model, settings)

    @app.get("/api/sessions")
    def list_sessions():
        return sessions.list_all()

    @app.post("/api/sessions")
    def new_session(body: NewSession):
        if body.mode == "job" and not body.job_description.strip():
            raise HTTPException(400, "paste the job description")
        if body.mode == "handbook" and not body.focus and not body.title.strip():
            raise HTTPException(400, "type what to be interviewed on, or pick handbook pages")
        if body.brain not in brains.available():
            raise HTTPException(400, f"{body.brain} is not installed")
        if body.mode in rounds:
            if body.mode == "design" and body.level not in design.LEVELS:
                raise HTTPException(400, "level must be mid or senior")
            mod = rounds[body.mode]
            fields, slug = run(mod.choose, body.model_dump())
            s = sessions.create(fields, slug)
            engine._background(mod.plan, s["id"], settings)
            return mod.public(s)
        s = sessions.create(body.model_dump())
        engine._background(engine.plan, s["id"], settings)
        return s

    @app.get("/api/sessions/{sid}")
    def session(sid: str):
        return get(sid)

    @app.post("/api/sessions/{sid}/replan")
    def replan(sid: str):
        run(flow(sid).replan, sid, settings)
        return get(sid)

    @app.post("/api/sessions/{sid}/gaps/{i}/draft")
    def draft(sid: str, i: int):
        run(engine.draft_gap, sid, i, settings)
        return get(sid)

    @app.post("/api/sessions/{sid}/gaps/{i}/skip")
    def skip(sid: str, i: int):
        run(engine.skip_gap, sid, i)
        return get(sid)

    @app.post("/api/sessions/{sid}/start")
    def start(sid: str):
        return run(flow(sid).start, sid, settings)

    @app.post("/api/sessions/{sid}/answer")
    def answer(sid: str, body: Answer):
        return run(engine.answer, sid, body.text, settings)

    @app.post("/api/sessions/{sid}/finish")
    def finish(sid: str):
        run(flow(sid).finish, sid, settings)
        return get(sid)

    @app.post("/api/sessions/{sid}/turn")
    def round_turn(sid: str, body: Turn):
        if flow(sid) is design:
            return run(design.turn, sid, body.event, body.said, body.elements, body.scratch, body.quiet, settings)
        if flow(sid) is drill:
            return run(drill.turn, sid, body.event, body.said, settings)
        if flow(sid) is not coding:
            raise HTTPException(409, "this interview has no timed turns")
        return run(coding.turn, sid, body.event, body.said, body.code, body.quiet, settings)

    @app.post("/api/sessions/{sid}/run")
    def coding_run(sid: str, body: Code):
        return run(coding.run, sid, body.code, body.input)

    @app.put("/api/sessions/{sid}/board")
    def design_board(sid: str, body: Board):
        run(design.save_board, sid, body.elements, body.scratch, body.svg)
        return {"ok": True}

    @app.get("/api/sessions/{sid}/whiteboard.svg")
    def design_svg(sid: str):
        get(sid)
        f = design.svg_path(sid)
        if not f.is_file():
            raise HTTPException(404, "no whiteboard image")
        return FileResponse(f, media_type="image/svg+xml", headers=NO_CACHE)

    @app.put("/api/sessions/{sid}/code")
    def coding_code(sid: str, body: Code):
        run(coding.save_code, sid, body.code)
        return {"ok": True}

    # Local review (F10): on Linux the website's review bar runs claude or agy through this app.
    review_server.add_routes(app, settings)

    @app.get("/health")
    def health():
        return {"ok": True}

    @app.get("/")
    def index():
        return FileResponse(STATIC / "index.html", headers=NO_CACHE)

    app.mount("/static", _FreshStatic(directory=STATIC), name="static")
    return app


# The page and its JS/CSS change while you work on the app: make the browser check for a newer copy on
# every load (a cheap 304 when nothing changed) instead of reusing a stale one.
NO_CACHE = {"Cache-Control": "no-cache"}


class _FreshStatic(StaticFiles):
    def file_response(self, *args, **kwargs):
        response = super().file_response(*args, **kwargs)
        response.headers.update(NO_CACHE)
        return response
