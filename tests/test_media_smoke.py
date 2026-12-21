"""A real offline CLI/mux/decode test. No provider imports, network or paid keys."""
from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

import pytest

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = ROOT / "examples/media-smoke"


@pytest.mark.skipif(os.getenv("RUN_MEDIA_SMOKE") != "1", reason="set RUN_MEDIA_SMOKE=1 for 1080p encode")
def test_1080p_real_cli(tmp_path: Path) -> None:
    assert shutil.which("ffmpeg") and shutil.which("ffprobe")
    bgm = tmp_path / "music.wav"
    subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","sine=f=160:d=1",str(bgm)],check=True)
    out = tmp_path / "renders"
    subprocess.run([sys.executable,"-m","pipeline","render","--input",str(SAMPLE / "episode.json"),
                    "--output",str(out),"--tts","recorded","--voice-dir",str(SAMPLE / "voice"),
                    "--bgm",str(bgm)],cwd=ROOT,check=True)
    video = str(out / "episode.mp4")
    probe = json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format",
                                                "-show_chapters","-of","json",video]))
    v, a = probe["streams"][:2]
    assert (v["codec_name"],v["width"],v["height"],v["pix_fmt"]) == ("h264",1920,1080,"yuv420p")
    assert v["avg_frame_rate"] == "25/1"
    assert a["codec_name"] == "aac" and abs(float(probe["format"]["duration"])-15) < 0.1
    assert len(probe["chapters"]) == 2
    assert len((out / "chapters.txt").read_text().splitlines()) == 2
    captions = (out / "captions.srt").read_text()
    assert "서랍에서" in captions and "MID-ROLL" not in captions and "잠시 멈춤" not in captions
    # Verify burned-in light glyphs in both shots, absent during the deliberate gap.
    def bright(time: str) -> int:
        pixels = subprocess.check_output(["ffmpeg","-v","error","-ss",time,"-i",video,"-frames:v","1",
            "-vf","crop=1920:300:0:740,scale=480:75,format=gray","-f","rawvideo","pipe:1"])
        return sum(p > 210 for p in pixels)
    assert min(bright("1.0"), bright("12.0")) > bright("9.0")+100
    decode = subprocess.run(["ffmpeg","-v","error","-xerror","-i",video,"-map","0:v","-map","0:a",
                             "-f","null","-"],capture_output=True,check=True)
    assert decode.stderr == b""
