"""Compose measured narration, subtitles and stills as a 1080p H.264/AAC episode."""
from __future__ import annotations

import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import wave

from .captions import Cue, clock, write_captions
from .episode import Episode, FPS, Scene, frame_plan, load_episode
from .script import Event, Marker, Pause, RATE, parse
from .voice import synthesize


def ff(args: list[str], folder: Path) -> None:
    command = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
               "-filter_threads", "2", "-filter_complex_threads", "2", *args]
    proc = subprocess.run(command, cwd=folder, capture_output=True, text=True,
                          encoding="utf-8", errors="replace")
    if proc.returncode:
        raise RuntimeError("FFmpeg failed: " + proc.stderr.strip()[-1800:])


def audio(events: list[Event], provider: str, folder: Path, voices: Path | None
          ) -> tuple[int, list[Cue], list[tuple[int, Marker]]]:
    cursor = 0
    cues: list[Cue] = []
    marks: list[tuple[int, Marker]] = []
    with wave.open(str(folder / "narration.wav"), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        for ev in events:
            if isinstance(ev, Marker):
                marks.append((cursor, ev))
            elif isinstance(ev, Pause):
                left = ev.samples
                while left:
                    count = min(left, RATE)
                    out.writeframesraw(bytes(2 * count))
                    left -= count
                cursor += ev.samples
            else:
                src = synthesize(provider, ev.text, len(cues) + 1, folder, voices)
                ff(["-i", str(src), "-map", "0:a:0", "-ar", str(RATE), "-ac", "1",
                    "-c:a", "pcm_s16le", "cue.wav"], folder)
                with wave.open(str(folder / "cue.wav"), "rb") as clip:
                    n = clip.getnframes()
                    if not n:
                        raise ValueError("Speech service returned empty audio")
                    while block := clip.readframes(65536):
                        out.writeframesraw(block)
                cues.append(Cue(cursor, cursor + n, ev.lines))
                cursor += n
    return cursor, cues, marks


def _metadata_value(s: str) -> str:
    return " ".join(s.splitlines()).replace("\\", "\\\\").replace("=", "\\=").replace("#", "\\#").replace(";", "\\;")


def write_markers(folder: Path, ep: Episode, spans: list[tuple[int, int]],
                  marks: list[tuple[int, Marker]], total: int) -> None:
    explicit = [(at, m.label) for at, m in marks if m.kind == "chapter" and at < total]
    if explicit:
        chapters = ([] if explicit[0][0] == 0 else [(0, ep.title)]) + explicit
    else:
        chapters = [(a * RATE // FPS, s.title) for (a, _), s in zip(spans, ep.scenes)]
    # A second heading at the same audio sample supersedes the first.
    chapters = list(dict(chapters).items())
    (folder / "chapters.txt").write_text("".join(
        f"{clock(at, 'chapter')} {' '.join(label.splitlines())}\n" for at, label in chapters), encoding="utf-8")
    (folder / "midrolls.json").write_text(json.dumps(
        [{"time_seconds": at / RATE, "label": m.label} for at, m in marks if m.kind == "midroll"],
        ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    meta = [";FFMETADATA1", "title=" + _metadata_value(ep.title)]
    for idx, (start, name) in enumerate(chapters):
        end = chapters[idx + 1][0] if idx + 1 < len(chapters) else total
        meta.extend(["[CHAPTER]", f"TIMEBASE=1/{RATE}", f"START={start}", f"END={end}",
                     f"title={_metadata_value(name)}"])
    (folder / "chapters.ffmeta").write_text("\n".join(meta) + "\n", encoding="utf-8")


def shot(folder: Path, scene: Scene, index: int, start: int, end: int) -> str:
    frames = end - start
    # Feed exactly one still to zoompan, rather than an unbounded image stream.
    if scene.image:
        codecs = {".png": "png", ".jpg": "mjpeg", ".jpeg": "mjpeg", ".webp": "webp"}
        codec = codecs.get(scene.image.suffix.lower())
        if codec is None:
            raise ValueError("Scene image must be PNG, JPEG or WebP")
        source = ["-f", "image2", "-pattern_type", "none", "-c:v", codec, "-i", str(scene.image)]
    else:
        source = ["-f", "lavfi", "-i", "color=c=0x263445:s=1920x1080:r=1:d=1"]
    progress = f"on/{max(frames - 1, 1)}"
    zoom = {"static": "1", "zoom_in": f"1+0.065*{progress}",
            "zoom_out": f"1.065-0.065*{progress}"}[scene.motion]
    # Offset subtitles to their global clock before burning each independently encoded shot.
    vf = ("scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,"
          f"setsar=1,zoompan=z='{zoom}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':"
          f"d={frames}:s=1920x1080:fps={FPS},setpts=PTS+{start},ass=captions.ass,setpts=PTS-STARTPTS")
    name = f"shot-{index:05d}.mp4"
    ff([*source, "-vf", vf, "-frames:v", str(frames), "-an", "-c:v", "libx264",
        "-preset", "veryfast", "-crf", "21", "-threads", "2", "-pix_fmt", "yuv420p", name], folder)
    return name


def render(source: Path, output: Path, provider: str, voices: Path | None = None,
           bgm: Path | None = None) -> Path:
    episode = load_episode(source)
    events = parse(episode.narration)
    if not shutil.which("ffmpeg"):
        raise ValueError("ffmpeg not found on PATH (libass and libx264 required)")
    if bgm and not bgm.is_file():
        raise ValueError(f"BGM file does not exist: {bgm}")
    dest = output.resolve()
    dest.mkdir(parents=True, exist_ok=True)
    deliver = ("episode.mp4", "captions.srt", "captions.ass", "chapters.txt", "midrolls.json")
    if any((dest / n).exists() for n in deliver):
        raise ValueError("Output files already exist; choose a fresh --output directory")
    with tempfile.TemporaryDirectory(prefix=".render-", dir=dest) as tmp:
        folder = Path(tmp)
        count, cues, marks = audio(events, provider, folder, voices.resolve() if voices else None)
        spans = frame_plan(episode.scenes, count)
        write_captions(folder, cues)
        write_markers(folder, episode, spans, marks, count)
        files = [shot(folder, s, i, *span) for i, (s, span) in enumerate(zip(episode.scenes, spans))]
        # MP4 format duration reported by an H.264 encoder can stop on its last PTS.
        # Supply exact durations to concat so each shot begins one frame AFTER the last.
        (folder / "shots.txt").write_text("".join(
            f"file '{name}'\nduration {(end-start)/FPS:.6f}\n"
            for name, (start, end) in zip(files, spans)), encoding="ascii")
        inputs = ["-f", "concat", "-safe", "1", "-i", "shots.txt", "-i", "narration.wav",
                  "-f", "ffmetadata", "-i", "chapters.ffmeta"]
        if bgm:
            inputs += ["-stream_loop", "-1", "-i", str(bgm.resolve())]
            # Voice drives the sidechain; split before mixing so narration stays uncompressed.
            mix = ("[1:a]asplit=2[voice][key];[3:a]volume=0.10[bed];"
                   "[bed][key]sidechaincompress=threshold=0.035:ratio=8:attack=20:release=350[ducked];"
                   "[voice][ducked]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[audio]")
            audio_map = ["-filter_complex", mix, "-map", "[audio]"]
        else:
            audio_map = ["-map", "1:a:0"]
        ff([*inputs, "-map", "0:v:0", *audio_map, "-map_metadata", "2", "-map_chapters", "2",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
            "-movflags", "+faststart", "episode.mp4"], folder)
        for name in deliver:
            (folder / name).replace(dest / name)
    return dest / "episode.mp4"
