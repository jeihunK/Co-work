from __future__ import annotations

import json
from pathlib import Path
import wave

import pytest

from pipeline.captions import Cue, clock, write_captions
from pipeline.episode import Scene, frame_plan, load_episode
from pipeline.render import audio, write_markers
from pipeline.script import Marker, Pause, RATE, Speech, columns, parse
from pipeline.voice import synthesize

SAMPLE = Path(__file__).resolve().parents[1] / "examples" / "media-smoke"


def test_parser_separates_controls() -> None:
    assert parse("# 첫 장\n봄. [잠시 멈춤 1.5초] [MID-ROLL 광고] 밤.") == [
        Marker("chapter", "첫 장"), Speech(("봄.",)), Pause(36000),
        Marker("midroll", "광고"), Speech(("밤.",))]


@pytest.mark.parametrize("direction", ["[잠시 멈춤 -1초]", "[MID-ROLLING]", "[잠시 멈춤 2초", "[wat]"])
def test_invalid_directions_fail_before_tts(direction: str) -> None:
    with pytest.raises(ValueError):
        parse("아침. " + direction)


def test_korean_cues_fit_two_short_lines() -> None:
    cues = parse("한국어 " * 75 + "가" * 100 + ".")
    assert len(cues) > 2
    assert all(isinstance(c, Speech) and 1 <= len(c.lines) <= 2
               and all(columns(line) <= 44 for line in c.lines) for c in cues)


def test_ass_literal_caption_and_clock(tmp_path: Path) -> None:
    write_captions(tmp_path, [Cue(RATE*60, RATE*60+RATE//2, (r"{내용}\N", "둘"))])
    ass = (tmp_path / "captions.ass").read_text()
    assert r"｛내용｝＼N\N둘" in ass
    assert "Dialogue: 1,0:01:00.00,0:01:00.50,Text" in ass
    assert "Dialogue: 0,0:01:00.00,0:01:00.50,Panel" in ass
    assert clock(3601 * RATE, "chapter") == "01:00:01"
    assert "00:01:00,000 --> 00:01:00,500" in (tmp_path / "captions.srt").read_text()


def test_exact_silence_and_marker_sample(tmp_path: Path) -> None:
    voices = tmp_path / "voices"
    voices.mkdir()
    for n in (1,2):
        with wave.open(str(voices / f"{n:04d}.wav"), "wb") as f:
            f.setparams((1,2,RATE,0,"NONE","not compressed"))
            f.writeframes(b"\x10\x01" * 800)
    total, cues, markers = audio(parse("하나[잠시 멈춤 1.5초][MID-ROLL]둘"), "recorded", tmp_path, voices)
    assert total == 37600 and markers == [(36800, Marker("midroll", "MID-ROLL"))]
    assert [(x.start, x.end) for x in cues] == [(0, 800), (36800, 37600)]
    with wave.open(str(tmp_path / "narration.wav"), "rb") as f:
        f.setpos(800)
        assert f.readframes(36000) == bytes(72000)


def test_text_and_json(tmp_path: Path) -> None:
    txt = tmp_path / "script.txt"
    txt.write_text("한국어", encoding="utf-8-sig")
    assert load_episode(txt).narration == "한국어"
    ep = load_episode(SAMPLE / "episode.json")
    assert ep.scenes[0].image == SAMPLE / "letter.png"
    manifest = tmp_path / "episode.json"
    manifest.write_text(json.dumps({"narration":"봄", "scenes":[{"image":"../escape.png"}]}))
    with pytest.raises(ValueError, match="outside"):
        load_episode(manifest)


def test_frame_boundaries() -> None:
    scenes = [Scene("하나",None),Scene("둘",None)]
    assert frame_plan(scenes, RATE*3) == [(0,38),(38,75)]
    timed = [Scene("a",None,start=0,end=1.5),Scene("b",None,start=1.5,end=3)]
    assert frame_plan(timed, RATE*3) == [(0,38),(38,75)]
    with pytest.raises(ValueError, match="match narration"):
        frame_plan(timed,RATE*4)
    with pytest.raises(ValueError, match="contiguous"):
        frame_plan([Scene("a",None,start=1,end=2)],RATE*2)


def test_script_chapters_override_scene_names(tmp_path: Path) -> None:
    ep = load_episode(SAMPLE / "episode.json")
    write_markers(tmp_path,ep,[(0,25),(25,50)],[(RATE,Marker("chapter","재회")),(RATE,Marker("midroll","광고"))],2*RATE)
    assert (tmp_path / "chapters.txt").read_text().splitlines() == ["00:00 저녁의 편지","00:01 재회"]
    assert json.loads((tmp_path / "midrolls.json").read_text())[0]["time_seconds"] == 1.0


@pytest.mark.parametrize("backend,var", [("openai","OPENAI_API_KEY"),("elevenlabs","ELEVENLABS_VOICE_ID")])
def test_missing_keys_are_actionable(monkeypatch: pytest.MonkeyPatch, tmp_path: Path,
                                     backend: str, var: str) -> None:
    monkeypatch.delenv(var, raising=False)
    with pytest.raises(ValueError, match=var):
        synthesize(backend, "테스트",1,tmp_path,None)


def test_paid_adapter_payloads(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    calls: list[tuple] = []
    monkeypatch.setattr("pipeline.voice._request", lambda *args: calls.append(args))
    monkeypatch.setenv("OPENAI_API_KEY", "test")
    monkeypatch.setenv("ELEVENLABS_API_KEY", "test")
    monkeypatch.setenv("ELEVENLABS_VOICE_ID", "voice/one")
    for provider in ("openai", "elevenlabs"):
        synthesize(provider, "안녕", 1, tmp_path, None)
    assert calls[0][1]["input"] == calls[1][1]["text"] == "안녕"
    assert calls[0][2]["Authorization"] == "Bearer test"
    assert calls[1][0].endswith("voice%2Fone") and calls[1][2]["xi-api-key"] == "test"
