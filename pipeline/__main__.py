from __future__ import annotations

import argparse
import os
from pathlib import Path
import sys

from .render import render


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="python -m pipeline")
    sub = p.add_subparsers(dest="command", required=True)
    cmd = sub.add_parser("render", help="render a narrated 1080p episode")
    cmd.add_argument("--input", type=Path, required=True, help="episode.json or UTF-8 script.txt")
    cmd.add_argument("--output", type=Path, required=True, help="output directory")
    cmd.add_argument("--tts", choices=("edge", "openai", "elevenlabs", "recorded"),
                     default=os.getenv("TTS_PROVIDER", "edge"))
    cmd.add_argument("--voice-dir", type=Path, help="numbered WAV clips for the recorded provider")
    cmd.add_argument("--bgm", type=Path, help="optional local soundtrack")
    args = p.parse_args(argv)
    try:
        print(render(args.input, args.output, args.tts, args.voice_dir, args.bgm))
    except (ValueError, OSError, RuntimeError) as exc:
        print(f"render: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
