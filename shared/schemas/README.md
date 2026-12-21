# Shared Episode Schema (`episode.schema.json`)

`shared/schemas/episode.schema.json` defines the canonical JSON Schema (Draft 2020-12) contract shared between:

- **`apps/studio/`** (Web Studio UI — owned by Antigravity, Issue #3)
- **`pipeline/`** (Python media renderer & pluggable image generator — owned by Codex, Issues #4 and #5)

## Core Contract

### Required Top-Level Fields

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` (non-empty) | Primary Korean episode title. |
| `narration` | `string` (non-empty) | Full Korean narration text. Supports pacing cues and markers below. |
| `scenes` | `Scene[]` (`minItems: 1`) | Ordered 16:9 storyboard cards. Long-form episodes target 8–12 scenes; short fixtures may use 1–3. |

### Supported Narration Directives

The Studio live estimator and `pipeline/script.py` share the same inline narration syntax:

| Directive | Example | Pipeline Behavior |
| --- | --- | --- |
| Pause cue | `[잠시 멈춤 2.5초]` | Inserts exact silence interval (never spoken aloud or captioned). |
| Mid-roll ad marker | `[MID-ROLL]` or `[MID-ROLL: 시장 재회]` | Logged with timestamp for YouTube Studio manual ad placement (never spoken aloud). |
| Chapter marker | `[CHAPTER: 1장]` / `[장: 1장]` / `# 1장. 시장의 겨울` | Recorded as YouTube chapter timestamp. |

### Scene Object (`scenes[]`)

| Field | Required | Type | Notes |
| --- | --- | --- | --- |
| `title` | Yes | `string` | Short Korean scene title used in storyboard cards and chapters. |
| `image` | Yes | `string` (relative POSIX path) | Relative path inside the episode directory (e.g. `images/scene-01.png`). Must not be absolute or contain `..`, `\`, or `:`. |
| `prompt` | Optional* | `string` | 16:9 AI image prompt. Required when invoking `pipeline.images`; optional for pre-rendered fixtures. |
| `ken_burns` | Optional | `"zoom_in" \| "zoom_out" \| "static"` | Defaults to `"zoom_in"`. |
| `start_seconds` | Optional | `number >= 0` | Explicit scene start time. Must be paired with `end_seconds`. Omit both on all scenes to let the pipeline auto-fit narration duration. |
| `end_seconds` | Optional | `number > 0` | Explicit scene end time (`end_seconds > start_seconds`). |
| `id` | Optional | `string` | Stable scene slug (e.g., `scene-01`). |

### Optional Sections

- **`audio`**: `tts_provider` (`edge` | `openai` | `elevenlabs` | `recorded`), `voice`, `rate` (default `"-8%"`), `bgm_path`, `bgm_volume_db`.
- **`subtitles`**: `font_family`, `font_size` (24–96, default `58`), `max_lines` (`1` or `2`), `high_contrast`.
- **`metadata`**:
  - `titles`: `{ "A": "...", "B": "..." }` (A/B Korean title variants)
  - `description`: Copy-ready YouTube description
  - `pinned_comment`: Copy-ready engagement / Super Thanks comment
  - `chapters`: Optional explicit chapter array (`{ timestamp_seconds, label }`)
  - `tags`: Optional string tags
  - `monetization`: U.S.-registered YouTube AdSense (`adsense_region: "US"`), `super_thanks_enabled`, optional `affiliate_cta: "none" | "iherb"` (**no Coupang Partners**).

## Compatibility with Codex Pipeline Fixtures

This schema validates:

1. `samples/ep01-demo/episode.json` (PR #6 / Issue #5)
2. `examples/media-smoke/episode.json` (PR #7 / Issue #4)
3. Full 8–12 scene Episode #1 Studio exports from `apps/studio/` (Issue #3)

## Validating Locally

```bash
# With Node / Ajv (used in Studio test suite)
npm --prefix apps/studio test

# With Python jsonschema (used in pipeline/tests)
python -c "
import json, pathlib
from jsonschema.validators import validator_for
schema = json.loads(pathlib.Path('shared/schemas/episode.schema.json').read_text(encoding='utf-8'))
validator_for(schema).check_schema(schema)
"
```
