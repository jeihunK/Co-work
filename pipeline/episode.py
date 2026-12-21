"""The small manifest boundary is isolated here until the shared schema (#3) lands."""
from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path

from .script import RATE

FPS = 25


@dataclass(frozen=True)
class Scene:
    title: str
    image: Path | None
    motion: str = "zoom_in"
    start: float | None = None
    end: float | None = None


@dataclass(frozen=True)
class Episode:
    title: str
    narration: str
    scenes: list[Scene]


def _time(value: object, key: str) -> float | None:
    if value is None:
        return None
    if type(value) not in (float, int) or not math.isfinite(value) or value < 0:
        raise ValueError(f"{key} must be a finite, nonnegative number")
    return float(value)


def load_episode(path: Path) -> Episode:
    raw = path.read_text(encoding="utf-8-sig")
    if path.suffix.lower() == ".txt":
        return Episode(path.stem, raw, [Scene(path.stem, None)])
    if path.suffix.lower() != ".json":
        raise ValueError("Input must be a UTF-8 .txt or .json file")
    obj = json.loads(raw)
    if not isinstance(obj, dict) or not isinstance(obj.get("narration"), str):
        raise ValueError("episode.json must contain a narration string")
    title = obj.get("title", path.stem)
    if not isinstance(title, str) or not title.strip():
        raise ValueError("title must be nonempty text")
    scenes = []
    items = obj.get("scenes", [])
    if not isinstance(items, list):
        raise ValueError("scenes must be a list")
    root = path.resolve().parent
    for i, item in enumerate(items, 1):
        if not isinstance(item, dict):
            raise ValueError("Each scene must be an object")
        image = item.get("image")
        if not isinstance(image, str) or not image.strip() or Path(image).is_absolute():
            raise ValueError(f"Scene {i}: expected a relative image path")
        picture = (root / image).resolve()
        if not picture.is_relative_to(root) or not picture.is_file():
            raise ValueError(f"Scene {i}: image is missing or outside episode directory: {image}")
        motion = item.get("ken_burns", "zoom_in")
        if motion not in ("zoom_in", "zoom_out", "static"):
            raise ValueError(f"Scene {i}: unsupported ken_burns value")
        label = item.get("title", f"장면 {i}")
        if not isinstance(label, str) or not label.strip():
            raise ValueError(f"Scene {i}: title must be nonempty text")
        scenes.append(Scene(label, picture, motion, _time(item.get("start_seconds"), "start_seconds"),
                            _time(item.get("end_seconds"), "end_seconds")))
    return Episode(title, obj["narration"], scenes or [Scene(title, None)])


def frame_plan(scenes: list[Scene], samples: int) -> list[tuple[int, int]]:
    """Return half-open shot intervals; never truncate the voice track."""
    total = (samples * FPS + RATE - 1) // RATE
    explicit = any(s.start is not None or s.end is not None for s in scenes)
    if not explicit:
        bounds = [round(i * total / len(scenes)) for i in range(len(scenes) + 1)]
        spans = list(zip(bounds, bounds[1:]))
    else:
        if any(s.start is None or s.end is None for s in scenes):
            raise ValueError("Use start_seconds and end_seconds on every scene or none")
        spans = [(round(s.start * FPS), round(s.end * FPS)) for s in scenes]
        if spans[0][0] != 0 or any(a[1] != b[0] for a, b in zip(spans, spans[1:])):
            raise ValueError("Explicit scene times must start at zero and be contiguous")
        if abs(spans[-1][1] - total) > 1:
            raise ValueError("Scene timeline does not match narration; omit times to auto-fit")
        spans[-1] = (spans[-1][0], total)
    if any(end <= start for start, end in spans):
        raise ValueError("Each scene requires at least one video frame")
    return spans
