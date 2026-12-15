"""Local speech, CPU only. Models load on first use and stay in memory.

- TTS: Kokoro-82M as ONNX (kokoro-onnx, int8). About 3x faster than real time on an i5-11320H.
- STT: NVIDIA Parakeet TDT 0.6B v2 as ONNX (onnx-asr, int8). A 35 s answer takes ~2.5 s.
"""

import io
import subprocess
import threading

import numpy as np
import soundfile as sf

from .config import MODELS, Settings

_tts_lock = threading.Lock()
_stt_lock = threading.Lock()
_tts = None
_stt = None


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


def _parakeet(settings: Settings):
    global _stt
    with _stt_lock:
        if _stt is None:
            import onnx_asr

            name = settings.stt_model
            _stt = onnx_asr.load_model(name, quantization="int8" if "parakeet" in name else None)
        return _stt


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


def transcribe(audio_bytes: bytes, settings: Settings, raw: bool = False) -> str:
    """Text of recorded speech. raw: 16 kHz mono float32 PCM (live phrases from the page); otherwise any
    format ffmpeg reads (webm/opus, ogg, wav)."""
    if raw:
        return _recognize(np.frombuffer(audio_bytes, dtype=np.float32), settings)
    pcm = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1"],
        input=audio_bytes,
        capture_output=True,
        check=True,
    ).stdout
    return _recognize(np.frombuffer(pcm, dtype=np.float32), settings)


def _recognize(wave: np.ndarray, settings: Settings) -> str:
    if wave.size < 16000 * 0.3:  # under 0.3 s: nothing said
        return ""
    return str(_parakeet(settings).recognize(wave, sample_rate=16000)).strip()


def warm_up(settings: Settings) -> None:
    """Load the voice in the background, so the first question doesn't wait for it. Parakeet isn't preloaded: the
    page now uses Chrome's speech recognition, and the model loads only if /api/stt is called."""

    def run():
        try:
            _kokoro().create("Ready.", voice=settings.tts_voice, speed=1.0, lang="en-us")
        except Exception as e:  # noqa: BLE001 - reported when the model is first really used
            print(f"warm-up skipped: {e}", flush=True)

    threading.Thread(target=run, daemon=True).start()
