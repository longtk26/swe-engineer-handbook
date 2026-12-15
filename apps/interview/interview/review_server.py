"""The comment agent (F10): a small local server that lets the website's review bar run claude or agy.

On macOS, make run starts it on this machine (the CLIs are Mac programs, so they can't run in the Linux
interview container): uv run python -m interview.review_server, or make review-agent. Binds 127.0.0.1.
"""

import os

import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from . import brains, review_jobs
from .config import load


class ReviewFix(BaseModel):
    path: str = Field("", max_length=500)  # empty: every page with open comments
    brain: str = ""
    model: str = ""
    mode: str = Field("fix", pattern="^(answer|fix)$")
    comment: str = Field("", max_length=40)  # one comment by id; empty: every open comment on the page


def add_routes(app: FastAPI, settings) -> None:
    """The routes the website calls, shared with the interview app (which serves them on Linux)."""

    @app.get("/api/review/fix")
    def review_fix_status():
        return review_jobs.status()

    @app.post("/api/review/fix")
    def review_fix_start(body: ReviewFix):
        try:
            return review_jobs.start(body.path, body.brain, body.model, settings, body.mode, body.comment)
        except LookupError as e:
            raise HTTPException(404, str(e)) from None
        except ValueError as e:
            raise HTTPException(409, str(e)) from None


def create_app() -> FastAPI:
    settings = load()
    app = FastAPI(title="Handbook comment agent", docs_url=None, redoc_url=None)

    @app.get("/api/status")
    def status():
        return {"brains": brains.available(), "default_brain": settings.brain}

    @app.get("/health")
    def health():
        return {"ok": True}

    add_routes(app, settings)
    return app


def main() -> None:
    host = os.environ.get("REVIEW_AGENT_HOST", "127.0.0.1")
    port = int(os.environ.get("REVIEW_AGENT_PORT", "8767"))
    print(f"Comment agent: http://{host}:{port} (claude and agy answer review comments)", flush=True)
    uvicorn.run(create_app(), host=host, port=port, log_level="warning")


if __name__ == "__main__":
    main()
