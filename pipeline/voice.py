"""Speech adapters. No network is used unless the caller selects a network provider."""
from __future__ import annotations

import asyncio
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request


def _required(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise ValueError(f"Set {name} before using this provider")
    return value


def _request(url: str, body: dict, headers: dict[str, str], dest: Path) -> None:
    # Do not follow redirects carrying a speech API credential.
    from urllib.request import build_opener, HTTPRedirectHandler

    class NoRedirect(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, hdrs, newurl):
            return None

    request = Request(url, data=json.dumps(body).encode(), headers={
        "Content-Type": "application/json", **headers}, method="POST")
    try:
        with build_opener(NoRedirect()).open(request, timeout=90) as response:
            with dest.open("wb") as out:
                while block := response.read(65536):
                    out.write(block)
    except HTTPError as exc:
        raise RuntimeError(f"Speech provider returned HTTP {exc.code}; check credentials/quota") from None
    except URLError as exc:
        raise RuntimeError("Speech provider unreachable") from exc


def synthesize(provider: str, text: str, number: int, folder: Path,
               voices: Path | None) -> Path:
    dest = folder / "speech.mp3"
    if provider == "recorded":
        if voices is None:
            raise ValueError("--voice-dir must contain 0001.wav, 0002.wav, ... for --tts recorded")
        wav = voices / f"{number:04d}.wav"
        if not wav.is_file():
            raise ValueError(f"Missing recorded utterance {wav}")
        return wav
    if provider == "edge":
        try:
            import edge_tts
        except ImportError:
            raise RuntimeError("Install edge-tts or select --tts recorded for offline work") from None

        async def run() -> None:
            await edge_tts.Communicate(text, os.getenv("EDGE_VOICE", "ko-KR-SunHiNeural"),
                                       rate=os.getenv("EDGE_RATE", "-8%")).save(str(dest))

        try:
            asyncio.run(run())
        except Exception as exc:
            raise RuntimeError(f"Edge TTS failed ({type(exc).__name__}); check network/voice settings") from exc
    elif provider == "openai":
        _request("https://api.openai.com/v1/audio/speech", {
            "model": os.getenv("OPENAI_TTS_MODEL", "tts-1"), "voice": os.getenv("OPENAI_TTS_VOICE", "nova"),
            "input": text, "speed": float(os.getenv("OPENAI_TTS_SPEED", "0.92")), "response_format": "mp3",
        }, {"Authorization": "Bearer " + _required("OPENAI_API_KEY")}, dest)
    elif provider == "elevenlabs":
        voice_id = quote(_required("ELEVENLABS_VOICE_ID"), safe="")
        _request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}", {
            "text": text, "model_id": os.getenv("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2"),
        }, {"xi-api-key": _required("ELEVENLABS_API_KEY"), "Accept": "audio/mpeg"}, dest)
    else:
        raise ValueError(f"Unknown TTS backend: {provider}")
    return dest
