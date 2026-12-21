# 마음극장 Studio (`apps/studio`)

Web Studio UI for our **Korean Senior Romance Long-Form YouTube Video Automation App** (16:9 audio-story videos for Korean 50+ viewers, U.S.-registered YouTube AdSense).

## Quick Start

From the repository root (or inside `apps/studio/`):

```bash
npm --prefix apps/studio install
npm run dev
```

The Studio opens with **Sample Episode #1** (*“순자야, 너 맞지?” 남편 삼 년 뒤 시장에서 다시 만난 첫사랑, 그가 내민 낡은 봉투*) pre-loaded across 8 storyboard scenes, plus a 1-click toggle to load Codex's 3-scene `samples/ep01-demo` fixture.

## Included MVP Workspaces

1. **대본 작업실 (Episode Script Workspace)**: Paste or upload Korean `.txt` narration, insert `[잠시 멈춤 X초]`, `[MID-ROLL]`, and `# Chapter` cues at cursor, and monitor live Korean character count + estimated runtime (`~280 chars/min + pause time`).
2. **스토리보드 (Storyboard & Scene Prompts)**: Manage 8–12 16:9 scene cards with AI image prompts (with shared Korean senior drama art style copy), local image upload preview, Ken Burns motion toggle (`zoom_in` / `zoom_out` / `static`), and auto-fit or manual timestamp ranges.
3. **렌더 & 미리보기 (Render & Preview Panel)**: Live 16:9 senior-readable Korean subtitle preview player, 4-stage pipeline dry-run runner (`Parse → TTS → Subtitles → FFmpeg`), copy-ready local Python CLI commands for `pipeline/`, and direct `.srt`, `chapters.txt`, and `episode.json` downloads.
4. **유튜브 업로드 (YouTube Upload Metadata Panel)**: Copy-ready A/B Korean titles, auto-synced chapter timestamps, description template with U.S. AdSense / Super Thanks / optional iHerb CTA (with active **no Coupang Partners** policy guardrail), pinned comment template, and mid-roll ad placement sheet.

## Shared Contract Validation

All exports and imports validate directly against [`shared/schemas/episode.schema.json`](../../shared/schemas/episode.schema.json) (JSON Schema Draft 2020-12).

```bash
npm test      # Runs Vitest schema contract & Korean script parser tests
npm run build # Runs TypeScript check + production Vite bundle
```
