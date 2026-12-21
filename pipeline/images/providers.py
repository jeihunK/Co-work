"""Offline and opt-in remote providers for consistent 16:9 scene art."""
from __future__ import annotations

import base64
import binascii
import io
import json
import os
from typing import Protocol
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from PIL import Image, ImageOps, UnidentifiedImageError

from .storyboard import draw_card

SIZE = (1920, 1080)
STYLE = (
    "Warm, realistic Korean senior drama. Natural aged faces and hands; "
    "subtle expressions, lived-in Korean locations, muted ochre and amber, "
    "soft practical light and gentle film grain. Cinematic 16:9 landscape; "
    "keep the main action in the central safe area. No captions, lettering or logos."
)


class ImageError(ValueError):
    """A scene cannot be generated; safe to print in the CLI."""


class Provider(Protocol):
    def render(self, number: int, title: str, styled_prompt: str) -> Image.Image: ...


class Placeholder:
    def render(self, number: int, title: str, styled_prompt: str) -> Image.Image:
        return draw_card(number, title, SIZE)


def _post(url: str, headers: dict, payload: dict) -> dict:
    req = Request(url, json.dumps(payload).encode(), {"Content-Type": "application/json", **headers})
    try:
        with urlopen(req, timeout=180) as r:
            data = json.load(r)
    except HTTPError as exc:
        raise ImageError(f"Provider HTTP {exc.code}; check access, model and billing before retrying.") from None
    except (URLError, TimeoutError, OSError) as exc:
        raise ImageError("Provider connection failed; check connectivity and provider status.") from exc
    except (ValueError, UnicodeError):
        raise ImageError("Provider returned invalid JSON.") from None
    if not isinstance(data, dict):
        raise ImageError("Provider returned an unexpected response.")
    return data


def _decode(data: str) -> Image.Image:
    try:
        raw = base64.b64decode(data, validate=True)
        with Image.open(io.BytesIO(raw)) as image:
            return ImageOps.exif_transpose(image).convert("RGB")
    except (TypeError, ValueError, binascii.Error, UnidentifiedImageError, Image.DecompressionBombError, OSError):
        raise ImageError("Provider returned invalid image data.") from None


def _key(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise ImageError(f"Set {name} for this provider, or use --provider placeholder (offline).")
    return value


class OpenAI:
    def __init__(self):
        self.key = _key("OPENAI_API_KEY")

    def render(self, number: int, title: str, styled_prompt: str) -> Image.Image:
        result = _post(
            "https://api.openai.com/v1/images/generations",
            {"Authorization": f"Bearer {self.key}"},
            {"model": os.getenv("OPENAI_IMAGE_MODEL", "gpt-image-2.6-flare"),
             "prompt": styled_prompt, "size": "1536x864", "output_format": "png", "n": 1},
        )
        try:
            encoded = result["data"][0]["b64_json"]
        except (KeyError, IndexError, TypeError):
            raise ImageError("OpenAI returned no image; review the prompt and account permissions.") from None
        return _decode(encoded)


class Gemini:
    def __init__(self):
        self.key = _key("GEMINI_API_KEY")

    def render(self, number: int, title: str, styled_prompt: str) -> Image.Image:
        result = _post(
            "https://generativelanguage.googleapis.com/v1beta/interactions",
            {"x-goog-api-key": self.key, "Api-Revision": "2026-05-20"},
            {"model": os.getenv("GEMINI_IMAGE_MODEL", "gemini-nano-banana-3"),
             "input": [{"type": "text", "text": styled_prompt}],
             "response_format": {"type": "image", "mime_type": "image/png", "aspect_ratio": "16:9"}},
        )
        for step in reversed(result.get("steps") or []):
            if not isinstance(step, dict) or step.get("type") != "model_output":
                continue
            for block in reversed(step.get("content") or []):
                if isinstance(block, dict) and block.get("type") == "image" and block.get("data"):
                    return _decode(block["data"])
        raise ImageError("Gemini returned no image; review the prompt, model and account permissions.")


PROVIDERS = {"placeholder": Placeholder, "openai": OpenAI, "gemini": Gemini}


def render_scene(provider: Provider, number: int, title: str, prompt: str) -> Image.Image:
    """All providers get the same style; a central crop avoids stretching faces."""
    image = provider.render(number, title, f"{prompt.strip()}\n\n{STYLE}")
    if image.mode != "RGB":
        image = image.convert("RGB")
    return image if image.size == SIZE else ImageOps.fit(image, SIZE, method=Image.Resampling.LANCZOS)
