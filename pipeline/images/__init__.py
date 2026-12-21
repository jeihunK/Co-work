"""Import generate_episode from a Studio backend, or run python -m pipeline.images."""
import json
from pathlib import Path, PureWindowsPath
from tempfile import NamedTemporaryFile

from .providers import ImageError, PROVIDERS, SIZE, STYLE, render_scene

__all__ = ["generate_episode", "render_scene", "PROVIDERS", "SIZE", "STYLE", "ImageError"]


def generate_episode(manifest, provider="placeholder", output_dir=None, *, overwrite=False):
    """Write one PNG per scene. Validate the whole batch before any billable work."""
    manifest = Path(manifest)
    doc = json.loads(manifest.read_text(encoding="utf-8"))
    scenes = doc.get("scenes") if isinstance(doc, dict) else None
    if not isinstance(scenes, list) or not scenes:
        raise ImageError("Episode must contain a nonempty scenes array.")
    root = Path(output_dir if output_dir is not None else manifest.parent).resolve()
    if provider not in PROVIDERS:
        raise ImageError(f"Unknown provider {provider!r}; choices: {', '.join(PROVIDERS)}.")
    adapter = PROVIDERS[provider]()
    jobs = []
    seen = set()
    for idx, s in enumerate(scenes, 1):
        if not isinstance(s, dict) or not all(isinstance(s.get(k), str) and s[k].strip()
                                               for k in ("title", "prompt", "image")):
            raise ImageError(f"Scene {idx} requires nonempty title, prompt and image strings.")
        name = s["image"]
        parts = Path(name).parts
        if (not parts or ".." in parts or "\\" in name or ":" in name or
                Path(name).is_absolute() or PureWindowsPath(name).anchor):
            raise ImageError(f"Scene {idx}: image must be a relative PNG path inside the output folder.")
        out = (root / name).resolve()
        if not out.is_relative_to(root) or out.suffix.lower() != ".png":
            raise ImageError(f"Scene {idx}: image must be a relative PNG path inside the output folder.")
        if out in seen:
            raise ImageError(f"Scene {idx} repeats an image path.")
        if out.exists() and (not out.is_file() or not overwrite):
            raise ImageError(f"Output already exists: {out}. Use a fresh --output-dir or --overwrite.")
        seen.add(out)
        jobs.append((idx, s["title"], s["prompt"], out))
    for idx, title, prompt, out in jobs:
        out.parent.mkdir(parents=True, exist_ok=True)
        image = render_scene(adapter, idx, title, prompt)
        with NamedTemporaryFile(dir=out.parent, prefix=".storyboard-", delete=False) as f:
            tmp = Path(f.name)
        try:
            image.save(tmp, format="PNG")
            tmp.replace(out)
        finally:
            tmp.unlink(missing_ok=True)
    return [job[3] for job in jobs]
