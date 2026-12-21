# Korean narration → 1080p episode

Run from the repository root. Python 3.10+ and FFmpeg/ffprobe with libass,
libx264, AAC, zoompan and sidechaincompress are required. Install **Noto Sans
CJK KR** (including Bold) so Korean subtitles are readable. For example:

```sh
# Debian / Ubuntu (or install equivalent binaries/fonts on Windows/macOS)
sudo apt install ffmpeg fonts-noto-cjk
python -m pip install -r pipeline/requirements-media.txt
python -m pipeline render --input path/to/episode.json --output out/episode-01
```

The default is **Edge**: Korean SunHi at −8%, no API key, internet required.
Spoken lines are sent to the selected provider. Use `--tts recorded` to keep
everything local; network failures never silently produce a mute track. Provide
a new output directory on every run. For licensed background audio append
`--bgm path/to/ambient.mp3`: the renderer loops it quietly, then ducks it
further under narration. No audio or video is uploaded.

## Inputs

A UTF-8 `.txt` script renders on a neutral background. Blank lines, sentences
and the width limit split speech into short subtitle cues. Optional Markdown
headings or `[CHAPTER: 편지]` set chapter names at measured audio positions.
Place `[잠시 멈춤 1.5초]` anywhere to insert exactly 36,000 silent samples at
24 kHz. `[MID-ROLL: 첫 번째 광고]` records a cue without inserting time.
Unknown bracketed directions are rejected rather than narrated.

For a storyboard, use the provisional interchange with #5 (the final schema
belongs to #3); see [a complete offline sample](../examples/media-smoke/episode.json):

```json
{
  "title": "오래된 편지",
  "narration": "창문을 열었습니다. [잠시 멈춤 1.5초] 봄이었습니다.",
  "scenes": [
    {"title": "창가", "image": "images/window.png", "prompt": "오후 햇살", "ken_burns": "zoom_in"}
  ]
}
```

Each image path is relative to the manifest folder, must stay inside it, and
must be an existing PNG, JPEG or WebP. `ken_burns` can be `zoom_in`,
`zoom_out` or `static`. Untimed shots divide the actual narration duration.
Alternatively provide numeric `start_seconds` and `end_seconds` for **every**
scene: start at 0, leave no gaps or overlaps and cover the actual audio length
within one 25 fps frame. Scene starts create chapters unless script headings
override them. Frame timing and captions are measured from decoded audio,
not estimated from character count. The renderer ignores `prompt` and
`metadata`; it does not generate images or publish to YouTube.

## Speech providers

Select one with `--tts NAME` or `TTS_PROVIDER`. Never put credentials in
the script, manifest or repository.

| Name | Configuration |
|------|---------------|
| `edge` | Optional `EDGE_VOICE` (default `ko-KR-SunHiNeural`) and `EDGE_RATE` (default `-8%`). |
| `openai` | `OPENAI_API_KEY`; optional `OPENAI_TTS_MODEL` (default `tts-1`), `OPENAI_TTS_VOICE` (default `nova`), `OPENAI_TTS_SPEED` (default `0.92`). |
| `elevenlabs` | `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID`; optional `ELEVENLABS_MODEL_ID` (default `eleven_multilingual_v2`). |
| `recorded` | `--voice-dir DIR` containing one `0001.wav`, `0002.wav`, … per spoken cue, never for pauses/markers. Use local Korean recordings to work offline. |

The last two network providers may charge per spoken cue. No automatic
provider fallback. For a paid provider, check access to the selected model
and select an appropriate Korean voice before rendering a long episode.

## Outputs and verification

- `episode.mp4`: 1920×1080/25 H.264 yuv420p + AAC; burned-in Korean
  captions and embedded chapter names.
- `captions.srt` and `captions.ass`: at most two lines, bold light-yellow
  type, four-pixel dark outline plus a separate translucent background panel.
- `chapters.txt`: copyable timestamp + title lines. `midrolls.json`: ad
  markers in seconds for manual placement; no upload or ad scheduling.

Reproduce the ~15-second **offline** smoke test; it includes original abstract
scene art and three Korean eSpeak NG recordings solely as test fixtures (not a
sample of the default neural voice):

```sh
python -m pipeline render --input examples/media-smoke/episode.json --output out/smoke \
  --tts recorded --voice-dir examples/media-smoke/voice
ffprobe -v error -show_streams -show_chapters out/smoke/episode.mp4
python -m pip install pytest
python -m pytest -q tests/test_media.py
RUN_MEDIA_SMOKE=1 python -m pytest -q tests/test_media_smoke.py
```

On PowerShell set `$env:RUN_MEDIA_SMOKE = "1"` first, then run pytest.
The smoke test also exercises BGM ducking, checks visible glyphs on both shots,
checks their absence during a pause and decodes the whole MP4. Timed silence
is sample-exact *before* lossy AAC; chapter listings display whole seconds.
Choose the provider ahead of time, especially for long scripts: recordings are
synthesized per caption and a failed render is not automatically resumed.
