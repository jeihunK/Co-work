"""Deterministic, local title cards. No downloaded fonts or network dependency."""
from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

_ASSETS = Path(__file__).parent / "assets"
_FONTS = [
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "C:/Windows/Fonts/malgun.ttf",
    "/System/Library/Fonts/AppleSDGothicNeo.ttc",
]


def _font(title, size):
    requested = os.environ.get("STORYBOARD_FONT")
    candidates = [requested] if requested else _FONTS
    for name in candidates:
        if name and Path(name).is_file():
            return ImageFont.truetype(name, size)
    if requested:
        raise ValueError("STORYBOARD_FONT must point to a readable TTF/OTF/TTC font.")
    supported = (_ASSETS / "demo-chars.txt").read_text(encoding="utf-8")
    if any(not c.isascii() and c not in supported for c in title):
        raise ValueError("For this title install a Korean font or set STORYBOARD_FONT to its file path.")
    return ImageFont.truetype(str(_ASSETS / "demo-subset.otf"), size)


def _lines(text, font, limit):
    lines = []
    line = ""
    for char in " ".join(text.split()):
        if line and font.getlength(line + char) > limit:
            lines.append(line.strip())
            line = ""
        line += char
    if line.strip():
        lines.append(line.strip())
    return lines


def draw_card(number: int, title: str, size: tuple[int, int]) -> Image.Image:
    # Earthy colorway, an afternoon sun and layered rooflines.
    sky, sun, far, near = [
        ("#edcda8", "#f8e4bd", "#bf8b68", "#98715b"),
        ("#e8bc97", "#f7d594", "#b88768", "#976550"),
        ("#ead4ad", "#f4deaa", "#b09a76", "#887b63"),
    ][(number - 1) % 3]
    image = Image.new("RGB", size, sky)
    d = ImageDraw.Draw(image)
    x = 1200 + (number % 4) * 110
    d.ellipse((x, 91, x + 290, 381), fill=sun)
    d.polygon([(0, 425), (340, 340), (840, 494), (1310, 315), (1920, 482), (1920, 680), (0, 680)], fill=far)
    d.polygon([(0, 500), (460, 430), (1120, 543), (1685, 403), (1920, 452), (1920, 680), (0, 680)], fill=near)
    d.rectangle((0, 606, 1920, 1080), fill="#312824")
    cream = "#f5e6cf"
    label = _font("SCENE", 35)
    d.text((108, 652), f"STORYBOARD     /     SCENE {number:02d}", fill="#e1b68a", font=label)
    for pts in (88, 72, 56, 44, 32):
        font = _font(title, pts)
        lines = _lines(title, font, 1668)
        if len(lines) * (pts + 20) <= 242:
            break
    else:
        raise ValueError("Scene title is too long for a readable storyboard card.")
    for index, line in enumerate(lines):
        d.text((102, 754 + index * (pts + 20)), line, fill=cream, font=font, anchor="lt")
    d.line((108, 1010, 1810, 1010), fill="#916e56", width=2)
    return image
