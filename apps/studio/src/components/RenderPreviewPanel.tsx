import { useEffect, useMemo, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Clapperboard,
  CheckCircle2,
  Loader2,
  Circle,
  Download,
  Copy,
  Terminal,
  FileText,
  Film,
} from 'lucide-react'
import type {
  EpisodeAudioConfig,
  EpisodeSubtitleConfig,
  StudioEpisode,
  TtsProvider,
} from '../types/episode'
import { SAMPLE_SCENE_PREVIEWS } from '../data/sampleEpisode'
import {
  deriveYouTubeChapters,
  formatChaptersText,
  formatTimestamp,
  generateSrtContent,
  resolveSceneTimeline,
  type PauseEvent,
  type ScriptAnalysis,
  type SpeechEvent,
} from '../lib/scriptParser'

interface RenderPreviewPanelProps {
  episode: StudioEpisode
  analysis: ScriptAnalysis
  schemaValid: boolean
  onChangeAudio: (next: EpisodeAudioConfig) => void
  onChangeSubtitles: (next: EpisodeSubtitleConfig) => void
  onExportJson: () => void
  onNotify: (message: string) => void
}

type StepStatus = 'idle' | 'running' | 'done'

interface PipelineStepState {
  id: 'parse' | 'tts' | 'subtitles' | 'ffmpeg'
  labelKo: string
  labelEn: string
  detail: string
  status: StepStatus
}

const INITIAL_STEPS: PipelineStepState[] = [
  {
    id: 'parse',
    labelKo: '1. 대본 파싱',
    labelEn: 'Parse',
    detail: '문장 분리, 멈춤 큐·미드롤 마커 추출',
    status: 'idle',
  },
  {
    id: 'tts',
    labelKo: '2. 한국어 TTS',
    labelEn: 'TTS',
    detail: '시니어 낭독 속도 및 무음 구간 합성',
    status: 'idle',
  },
  {
    id: 'subtitles',
    labelKo: '3. 시니어 자막',
    labelEn: 'Subtitles',
    detail: '큰 글씨 SRT/ASS (최대 2줄) 생성',
    status: 'idle',
  },
  {
    id: 'ffmpeg',
    labelKo: '4. FFmpeg 합성',
    labelEn: 'FFmpeg',
    detail: '1080p 16:9 Ken Burns + 자막 번인',
    status: 'idle',
  },
]

function triggerTextDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function RenderPreviewPanel({
  episode,
  analysis,
  schemaValid,
  onChangeAudio,
  onChangeSubtitles,
  onExportJson,
  onNotify,
}: RenderPreviewPanelProps) {
  const [playhead, setPlayhead] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [renderMode, setRenderMode] = useState<'dry-run' | 'local-cli'>('dry-run')
  const [steps, setSteps] = useState<PipelineStepState[]>(INITIAL_STEPS)
  const [isRendering, setIsRendering] = useState(false)
  const [renderCompletedAt, setRenderCompletedAt] = useState<string | null>(null)
  const [renderLog, setRenderLog] = useState<string[]>([])

  const totalDuration = Math.max(4, analysis.estimatedTotalSeconds)
  const sceneTimeline = useMemo(
    () => resolveSceneTimeline(episode.scenes, totalDuration),
    [episode.scenes, totalDuration],
  )

  const srtContent = useMemo(() => generateSrtContent(analysis), [analysis])
  const chaptersText = useMemo(
    () => formatChaptersText(deriveYouTubeChapters(analysis, episode.scenes)),
    [analysis, episode.scenes],
  )

  const clampedPlayhead = Math.min(playhead, totalDuration)

  // Playback tick at 10fps for smooth preview scrubbing
  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      setPlayhead((prev) => {
        const next = prev + 0.1
        if (next >= totalDuration) {
          setIsPlaying(false)
          return 0
        }
        return next
      })
    }, 100)
    return () => window.clearInterval(timer)
  }, [isPlaying, totalDuration])

  const activeSceneEntry = useMemo(() => {
    return (
      sceneTimeline.find(
        (entry) => clampedPlayhead >= entry.startSeconds && clampedPlayhead < entry.endSeconds,
      ) ?? sceneTimeline[sceneTimeline.length - 1]
    )
  }, [sceneTimeline, clampedPlayhead])

  const activeSpeech = useMemo(
    () =>
      analysis.events.find(
        (ev): ev is SpeechEvent =>
          ev.type === 'speech' &&
          clampedPlayhead >= ev.startSeconds &&
          clampedPlayhead < ev.endSeconds,
      ),
    [analysis.events, clampedPlayhead],
  )

  const activePause = useMemo(
    () =>
      analysis.events.find(
        (ev): ev is PauseEvent =>
          ev.type === 'pause' &&
          clampedPlayhead >= ev.startSeconds &&
          clampedPlayhead < ev.endSeconds,
      ),
    [analysis.events, clampedPlayhead],
  )

  const runDryRunRender = async () => {
    if (isRendering) return
    setIsRendering(true)
    setRenderCompletedAt(null)
    setRenderLog([])
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: 'idle' })))

    const stageLogs: Array<{ id: PipelineStepState['id']; log: string; delay: number }> = [
      {
        id: 'parse',
        log: `[Parse] ${analysis.events.filter((e) => e.type === 'speech').length} spoken cues · ${analysis.pauseCount} pauses (+${analysis.totalPauseSeconds.toFixed(1)}s) · ${analysis.midrolls.length} mid-roll markers`,
        delay: 420,
      },
      {
        id: 'tts',
        log: `[TTS] Provider=${episode.audio?.tts_provider ?? 'edge'} · Voice=${episode.audio?.voice ?? 'ko-KR-SunHiNeural'} · Rate=${episode.audio?.rate ?? '-8%'} (dry-run timing estimate: ${formatTimestamp(totalDuration)})`,
        delay: 520,
      },
      {
        id: 'subtitles',
        log: `[Subtitles] Generated senior-readable SRT (${srtContent.split('\n\n').filter(Boolean).length} cues, font ${episode.subtitles?.font_size ?? 58}px, max ${episode.subtitles?.max_lines ?? 2} lines)`,
        delay: 460,
      },
      {
        id: 'ffmpeg',
        log: `[FFmpeg] Dry-run storyboard timeline verified: ${episode.scenes.length} scenes @ 1920×1080 16:9 ready for H.264/AAC composition`,
        delay: 540,
      },
    ]

    for (const stage of stageLogs) {
      setSteps((prev) =>
        prev.map((step) =>
          step.id === stage.id ? { ...step, status: 'running' } : step,
        ),
      )
      await new Promise((resolve) => window.setTimeout(resolve, stage.delay))
      setSteps((prev) =>
        prev.map((step) =>
          step.id === stage.id ? { ...step, status: 'done' } : step,
        ),
      )
      setRenderLog((prev) => [...prev, stage.log])
    }

    setIsRendering(false)
    setRenderCompletedAt(new Date().toLocaleTimeString('ko-KR'))
    setPlayhead(0)
    setIsPlaying(true)
    onNotify('모의 렌더(Dry-Run)가 완료되었습니다. 자막(.srt)과 챕터를 다운로드하거나 16:9 미리보기를 재생하세요.')
  }

  const episodeSlug = episode.id || 'episode'
  const cliCommand = `# 1. Generate 16:9 scene PNGs (offline placeholder or openai/gemini)\npython -m pipeline.images ${episodeSlug}.json --provider placeholder --output-dir build/${episodeSlug}\n\n# 2. Render 1080p MP4 + senior-readable SRT/ASS + chapters.txt\npython -m pipeline render --input ${episodeSlug}.json --output build/${episodeSlug}/out`

  const copyCliCommand = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand)
      onNotify('로컬 파이프라인 CLI 명령어를 복사했습니다.')
    } catch {
      onNotify('클립보드 복사를 사용할 수 없는 환경입니다.')
    }
  }

  const activeImageSrc =
    activeSceneEntry?.scene.previewUrl || SAMPLE_SCENE_PREVIEWS[0]
  const activeKbMode = activeSceneEntry?.scene.ken_burns ?? 'zoom_in'
  const subtitleScalePx = Math.round(((episode.subtitles?.font_size ?? 58) / 58) * 21)

  return (
    <section aria-labelledby="render-preview-heading">
      <div className="panel-header">
        <div className="panel-heading">
          <h2 id="render-preview-heading">렌더 & 미리보기 · Render & Preview</h2>
          <p>
            시니어 가독성 큰 자막과 Ken Burns 16:9 화면을 미리 확인하고, 모의 렌더(Dry-Run)
            또는 로컬 Python 파이프라인 명령으로 최종 MP4·SRT를 제작합니다.
          </p>
        </div>

        <div className="segmented-control" role="group" aria-label="Render mode">
          <button
            id="render-mode-dryrun"
            type="button"
            className={`segmented-btn ${renderMode === 'dry-run' ? 'active' : ''}`}
            onClick={() => setRenderMode('dry-run')}
          >
            모의 렌더 · Dry-Run
          </button>
          <button
            id="render-mode-cli"
            type="button"
            className={`segmented-btn ${renderMode === 'local-cli' ? 'active' : ''}`}
            onClick={() => setRenderMode('local-cli')}
          >
            로컬 파이프라인 · Local CLI
          </button>
        </div>
      </div>

      <div className="workspace-two-col">
        {/* Left: 16:9 Cinema Preview + Pipeline Stepper */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="cinema-stage">
            <div className="cinema-viewport">
              <img
                src={activeImageSrc}
                alt={activeSceneEntry?.scene.title || 'Preview frame'}
                className={`cinema-viewport-img ${isPlaying ? `kb-${activeKbMode}` : ''}`}
              />

              <div className="cinema-hud-top">
                <span className="cinema-pill">
                  16:9 · 1080p PREVIEW · {activeSceneEntry?.scene.title || '장면 1'}
                </span>
                <span className="cinema-pill">
                  {formatTimestamp(clampedPlayhead)} / {formatTimestamp(totalDuration)}
                </span>
              </div>

              <div className="senior-subtitle-stage" aria-live="polite">
                {activePause ? (
                  <span className="pause-indicator-pill">
                    무음 구간 · {activePause.raw} (자막 숨김)
                  </span>
                ) : activeSpeech ? (
                  <div className="senior-subtitle-box">
                    {activeSpeech.lines.map((line, i) => (
                      <span
                        key={i}
                        className={`senior-subtitle-line ${
                          episode.subtitles?.high_contrast === false ? 'standard' : ''
                        }`}
                        style={{ fontSize: `${subtitleScalePx}px` }}
                      >
                        {line}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="senior-subtitle-box">
                    <span
                      className="senior-subtitle-line"
                      style={{ fontSize: `${subtitleScalePx}px` }}
                    >
                      재생 버튼을 눌러 시니어 큰 자막 미리보기를 확인하세요
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="cinema-controls">
              <input
                id="preview-scrubber"
                type="range"
                className="cinema-scrubber"
                min={0}
                max={totalDuration}
                step={0.1}
                value={clampedPlayhead}
                aria-label="Preview timeline scrubber"
                onChange={(event) => setPlayhead(Number(event.target.value))}
              />

              <div className="cinema-control-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    id="btn-toggle-play"
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setIsPlaying((prev) => !prev)}
                  >
                    {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                    {isPlaying ? '일시정지 · Pause' : '미리보기 재생 · Play'}
                  </button>
                  <button
                    id="btn-reset-playhead"
                    type="button"
                    className="btn btn-sm"
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      borderColor: 'rgba(255,255,255,0.2)',
                      color: '#f7efe4',
                    }}
                    onClick={() => {
                      setIsPlaying(false)
                      setPlayhead(0)
                    }}
                  >
                    <RotateCcw size={13} />
                    처음으로
                  </button>
                </div>

                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.76rem',
                    color: '#d9c8b4',
                  }}
                >
                  Motion: {activeKbMode} · Subtitle: {episode.subtitles?.font_size ?? 58}px
                </span>
              </div>
            </div>
          </div>

          {/* Pipeline Runner Card */}
          <div className="surface-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>
                  렌더 파이프라인 진행 상태 · Pipeline Progress
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  Parse → TTS → Subtitles → FFmpeg 단계를 순서대로 검증합니다.
                </p>
              </div>

              <button
                id="btn-run-dry-render"
                type="button"
                className="btn btn-pine"
                disabled={isRendering || !schemaValid}
                onClick={runDryRunRender}
              >
                {isRendering ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <Clapperboard size={15} />
                )}
                {isRendering ? '렌더링 진행 중...' : '모의 렌더 실행 · Run Dry-Run'}
              </button>
            </div>

            {!schemaValid && (
              <div className="alert-danger" style={{ marginTop: 12 }}>
                스키마 오류가 있어 렌더를 실행할 수 없습니다. 상단 Schema Issues를 먼저
                확인하세요.
              </div>
            )}

            <div className="pipeline-steps" role="list" aria-label="Render pipeline stages">
              {steps.map((step) => (
                <div key={step.id} role="listitem" className={`pipeline-step ${step.status}`}>
                  <div className="pipeline-step-title">
                    {step.status === 'done' ? (
                      <CheckCircle2 size={15} color="var(--accent-pine)" />
                    ) : step.status === 'running' ? (
                      <Loader2 size={15} color="var(--accent-primary)" />
                    ) : (
                      <Circle size={14} color="var(--ink-muted)" />
                    )}
                    <span>{step.labelKo}</span>
                  </div>
                  <div className="pipeline-step-desc">{step.detail}</div>
                </div>
              ))}
            </div>

            {renderLog.length > 0 && (
              <div className="code-block" aria-live="polite">
                {renderLog.join('\n')}
              </div>
            )}

            {renderMode === 'local-cli' && (
              <div style={{ marginTop: 16 }}>
                <div className="field-label">
                  <span>
                    <Terminal size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                    로컬 Python 파이프라인 실행 명령 (Codex `pipeline/`)
                  </span>
                  <button
                    id="btn-copy-cli"
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={copyCliCommand}
                  >
                    <Copy size={13} />
                    명령어 복사
                  </button>
                </div>
                <pre className="code-block" style={{ margin: 0 }}>
                  {cliCommand}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Right: Audio/Subtitle Settings + Download Outputs */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="surface-card">
            <h3 style={{ margin: '0 0 14px', fontSize: '0.96rem' }}>
              음성 & 시니어 자막 설정 · Audio & Captions
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label htmlFor="tts-provider-select" className="field-label">
                  <span>한국어 TTS 엔진</span>
                  <span className="field-label-en">TTS Provider</span>
                </label>
                <select
                  id="tts-provider-select"
                  className="select-input"
                  value={episode.audio?.tts_provider ?? 'edge'}
                  onChange={(event) =>
                    onChangeAudio({
                      ...episode.audio,
                      tts_provider: event.target.value as TtsProvider,
                    })
                  }
                >
                  <option value="edge">Edge TTS (무료 기본 · ko-KR-SunHiNeural)</option>
                  <option value="openai">OpenAI TTS (API Key 필요)</option>
                  <option value="elevenlabs">ElevenLabs (API Key 필요)</option>
                  <option value="recorded">오프라인 녹음 파일 (Recorded WAV)</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label htmlFor="tts-rate-select" className="field-label">
                    <span>낭독 속도</span>
                    <span className="field-label-en">Rate</span>
                  </label>
                  <select
                    id="tts-rate-select"
                    className="select-input"
                    value={episode.audio?.rate ?? '-8%'}
                    onChange={(event) =>
                      onChangeAudio({ ...episode.audio, rate: event.target.value })
                    }
                  >
                    <option value="-15%">-15% (아주 천천히)</option>
                    <option value="-8%">-8% (50+ 권장)</option>
                    <option value="0%">0% (보통)</option>
                    <option value="+5%">+5% (약간 빠르게)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="subtitle-size-select" className="field-label">
                    <span>자막 크기</span>
                    <span className="field-label-en">ASS px</span>
                  </label>
                  <select
                    id="subtitle-size-select"
                    className="select-input"
                    value={episode.subtitles?.font_size ?? 58}
                    onChange={(event) =>
                      onChangeSubtitles({
                        ...episode.subtitles,
                        font_size: Number(event.target.value),
                      })
                    }
                  >
                    <option value={48}>48px (기본)</option>
                    <option value={58}>58px (시니어 권장)</option>
                    <option value={68}>68px (특대형 · TV)</option>
                  </select>
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  paddingTop: 4,
                }}
              >
                <input
                  id="high-contrast-checkbox"
                  type="checkbox"
                  checked={episode.subtitles?.high_contrast ?? true}
                  onChange={(event) =>
                    onChangeSubtitles({
                      ...episode.subtitles,
                      high_contrast: event.target.checked,
                    })
                  }
                />
                <span>고대비 크림/노랑 자막 + 진한 외곽선 (모바일·TV 시니어 최적화)</span>
              </label>
            </div>
          </div>

          <div className="surface-card">
            <h3 style={{ margin: '0 0 6px', fontSize: '0.96rem' }}>
              결과물 다운로드 · Output Files
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
              {renderCompletedAt
                ? `최근 모의 렌더 완료: ${renderCompletedAt}`
                : '모의 렌더를 실행하거나 현재 대본 기준 SRT·JSON을 바로 내려받을 수 있습니다.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                id="btn-download-srt"
                type="button"
                className="btn"
                onClick={() => {
                  triggerTextDownload(`${episodeSlug}.srt`, srtContent)
                  onNotify(`${episodeSlug}.srt 자막 파일을 다운로드했습니다.`)
                }}
              >
                <FileText size={15} />
                자막 파일 다운로드 ({episodeSlug}.srt)
              </button>

              <button
                id="btn-download-chapters"
                type="button"
                className="btn"
                onClick={() => {
                  triggerTextDownload(`${episodeSlug}-chapters.txt`, chaptersText)
                  onNotify('YouTube 챕터 타임스탬프(.txt)를 다운로드했습니다.')
                }}
              >
                <Download size={15} />
                챕터 타임스탬프 다운로드 (chapters.txt)
              </button>

              <button
                id="btn-download-manifest-from-render"
                type="button"
                className="btn btn-primary"
                onClick={onExportJson}
              >
                <Film size={15} />
                파이프라인용 {episodeSlug}.json 내보내기
              </button>
            </div>

            <div className="surface-recessed" style={{ marginTop: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 6 }}>
                SRT 자막 미리보기 (상위 2개 큐)
              </div>
              <pre
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.73rem',
                  color: 'var(--ink-secondary)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {srtContent.split('\n\n').slice(0, 2).join('\n\n') || '(대본을 입력하세요)'}
              </pre>
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
