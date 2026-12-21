"""Sample-clock captions. Two ASS layers provide both a backing box and an outline."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from .script import RATE


@dataclass(frozen=True)
class Cue:
    start: int  # PCM sample index at RATE
    end: int
    lines: tuple[str, ...]


def clock(samples: int, kind: str = "srt") -> str:
    unit = {"srt": 1000, "ass": 100, "chapter": 1}[kind]
    value = ((samples * unit + RATE // 2) // RATE
             if kind != "chapter" else samples // RATE)
    whole, frac = divmod(value, unit)
    hours, rem = divmod(whole, 3600)
    mins, secs = divmod(rem, 60)
    if kind == "ass":
        return f"{hours}:{mins:02}:{secs:02}.{frac:02}"
    if kind == "chapter":
        return f"{hours:02}:{mins:02}:{secs:02}" if hours else f"{mins:02}:{secs:02}"
    return f"{hours:02}:{mins:02}:{secs:02},{frac:03}"


def write_captions(folder: Path, cues: list[Cue]) -> None:
    # Voice text must never be interpreted as an ASS override or an explicit line break.
    escape = str.maketrans({"\\": "＼", "{": "｛", "}": "｝"})
    (folder / "captions.srt").write_text("\n\n".join(
        f"{i}\n{clock(c.start)} --> {clock(c.end)}\n" + "\n".join(c.lines)
        for i, c in enumerate(cues, 1)) + "\n", encoding="utf-8")
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Panel,Noto Sans CJK KR,72,&HFFFFFFFF,&HFFFFFFFF,&H58000000,&H58000000,-1,0,0,0,100,100,0,0,3,9,0,2,84,84,74,1
Style: Text,Noto Sans CJK KR,72,&H00DCFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,2,84,84,74,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for c in cues:
        content = r"\N".join(line.translate(escape) for line in c.lines)
        for layer, style in enumerate(("Panel", "Text")):
            events.append(f"Dialogue: {layer},{clock(c.start, 'ass')},{clock(c.end, 'ass')},"
                          f"{style},,0,0,0,,{content}")
    (folder / "captions.ass").write_text(header + "\n".join(events) + "\n", encoding="utf-8")
