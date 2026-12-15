"""Local text to speech, CPU only: Kokoro-82M as ONNX (kokoro-onnx, int8), about 3x faster than real time on an
i5-11320H. The model loads on first use and stays in memory. Speech to text runs in the page (Chrome's Web Speech API).
"""

import io
import threading

import soundfile as sf

from .config import MODELS, Settings

_tts_lock = threading.Lock()
_tts = None


def _kokoro():
    global _tts
    with _tts_lock:
        if _tts is None:
            from kokoro_onnx import Kokoro

            model, voices = MODELS / "kokoro-v1.0.int8.onnx", MODELS / "voices-v1.0.bin"
            if not model.is_file() or not voices.is_file():
                raise RuntimeError("Kokoro model missing: run make interview-setup")
            _tts = Kokoro(str(model), str(voices))
        return _tts


def voices() -> list[str]:
    # English voices only: a = American, b = British; f = female, m = male.
    return sorted(v for v in _kokoro().get_voices() if v[:2] in ("af", "am", "bf", "bm"))


def synthesize(text: str, voice: str, speed: float) -> bytes:
    """Speech for text as a 24 kHz WAV."""
    lang = "en-gb" if voice.startswith("b") else "en-us"
    audio, rate = _kokoro().create(text, voice=voice, speed=speed, lang=lang)
    buf = io.BytesIO()
    sf.write(buf, audio, rate, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def warm_up(settings: Settings) -> None:
    """Load the voice in the background, so the first question doesn't wait for it."""

    def run():
        try:
            _kokoro().create("Ready.", voice=settings.tts_voice, speed=1.0, lang="en-us")
        except Exception as e:  # noqa: BLE001 - reported when the model is first really used
            print(f"warm-up skipped: {e}", flush=True)

    threading.Thread(target=run, daemon=True).start()
