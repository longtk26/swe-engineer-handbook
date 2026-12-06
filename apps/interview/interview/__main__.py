"""Start the interview app: uv run python -m interview (from apps/interview), or make interview."""

import sys

import uvicorn

from . import engine, speech
from .config import CLI_HOME, load
from .server import create_app


def main() -> None:
    settings = load()
    if not settings.enabled:
        sys.exit("The interview feature is off. Set INTERVIEW_ENABLED=true in apps/interview/.env to turn it on.")
    CLI_HOME.mkdir(parents=True, exist_ok=True)
    engine.recover_interrupted()
    speech.warm_up(settings)
    print(f"Interview practice: open http://localhost:{settings.port}", flush=True)
    uvicorn.run(create_app(settings), host=settings.host, port=settings.port, log_level="warning")


if __name__ == "__main__":
    main()
