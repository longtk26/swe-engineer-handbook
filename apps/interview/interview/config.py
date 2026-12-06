"""Settings from apps/interview/.env (and the environment, which wins)."""

import os
from dataclasses import dataclass
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1]  # apps/interview
REPO = APP_DIR.parents[1]  # the handbook repository
CONCEPTS = REPO / "concepts"
INTERVIEWS = REPO / "interviews"
MODELS = APP_DIR / "models"
STATIC = APP_DIR / "static"
# The CLIs keep their conversations per working directory, so every interview turn runs from this
# one folder, outside the repository (so the handbook's CLAUDE.md doesn't load into the interviewer).
# claude always runs this model (fast enough for live turns, strong enough to plan and draft).
CLAUDE_MODEL = "claude-sonnet-5-5"
CLI_HOME = Path(os.environ.get("XDG_STATE_HOME", Path.home() / ".local/state")) / "handbook-interview"


def _load_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


@dataclass(frozen=True)
class Settings:
    enabled: bool
    host: str
    port: int
    brain: str
    claude_model: str
    agy_model: str
    stt_model: str
    tts_voice: str
    tts_speed: float


def load() -> Settings:
    env = _load_env_file(APP_DIR / ".env") | dict(os.environ)

    def get(key: str, default: str) -> str:
        return env.get(key, default) or default

    return Settings(
        enabled=get("INTERVIEW_ENABLED", "false").lower() in ("1", "true", "yes", "on"),
        host=get("INTERVIEW_HOST", "127.0.0.1"),
        port=int(get("INTERVIEW_PORT", "8765")),
        brain=get("INTERVIEW_BRAIN", "claude"),
        claude_model=get("CLAUDE_MODEL", CLAUDE_MODEL),
        agy_model=env.get("AGY_MODEL", ""),
        stt_model=get("STT_MODEL", "nemo-parakeet-tdt-0.6b-v2"),
        tts_voice=get("TTS_VOICE", "af_heart"),
        tts_speed=float(get("TTS_SPEED", "1.0")),
    )
