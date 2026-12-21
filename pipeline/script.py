"""Parse production directions before making any speech-service request."""
from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
import re
import unicodedata

RATE = 24000
WIDTH = 44  # Approximate display columns; Hangul generally uses two.


@dataclass(frozen=True)
class Speech:
    lines: tuple[str, ...]

    @property
    def text(self) -> str:
        return " ".join(self.lines)


@dataclass(frozen=True)
class Pause:
    samples: int


@dataclass(frozen=True)
class Marker:
    kind: str
    label: str


Event = Speech | Pause | Marker


def columns(text: str) -> int:
    return sum(0 if unicodedata.combining(c) else
               2 if unicodedata.east_asian_width(c) in ("W", "F") else 1 for c in text)


def _lines(sentence: str) -> list[str]:
    rows: list[str] = []
    current = ""
    for word in sentence.split():
        if current and columns(current + " " + word) <= WIDTH:
            current += " " + word
            continue
        if current:
            rows.append(current)
        current = ""
        for char in word:
            if current and columns(current + char) > WIDTH:
                rows.append(current)
                current = ""
            current += char
    if current:
        rows.append(current)
    return rows


def _speech(text: str) -> list[Speech]:
    output = []
    for sentence in re.split(r"(?<=[.!?。！？])\s+|\n+", text):
        rows = _lines(sentence)
        output.extend(Speech(tuple(rows[i:i + 2])) for i in range(0, len(rows), 2))
    return output


def parse(text: str) -> list[Event]:
    """One utterance TTS request per cue; directions never enter speech or captions."""
    chunks = re.split(r"(\[[^\]\n]*\]|(?m:^#{1,6}[ \t]+[^\n]+))", text)
    out: list[Event] = []
    for chunk in chunks:
        if chunk.startswith("#"):
            out.append(Marker("chapter", chunk.lstrip("#").strip()))
        elif chunk.startswith("[") and chunk.endswith("]"):
            inside = chunk[1:-1].strip()
            pause = re.fullmatch(r"잠시\s*멈춤\s*(\d+(?:\.\d+)?)\s*초", inside)
            mid = re.fullmatch(r"MID-ROLL(?=$|[\s:–-])\s*[:–-]?\s*(.*)", inside, re.I)
            chap = re.fullmatch(r"(?:CHAPTER|장)\s*:\s*(.+)", inside, re.I)
            if pause:
                seconds = Decimal(pause[1])
                if seconds > 3600:
                    raise ValueError("An individual pause cannot exceed one hour")
                out.append(Pause(int((seconds * RATE).to_integral_value(rounding=ROUND_HALF_UP))))
            elif mid:
                out.append(Marker("midroll", mid[1].strip() or "MID-ROLL"))
            elif chap:
                out.append(Marker("chapter", chap[1].strip()))
            else:
                raise ValueError(f"Unknown or malformed script direction: {chunk}")
        else:
            if "[" in chunk or "]" in chunk:
                raise ValueError("Unmatched bracket in script direction")
            out.extend(_speech(chunk))
    if not any(isinstance(x, Speech) for x in out):
        raise ValueError("Narration must contain at least one spoken cue")
    return out
