import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ImagePlus,
  Copy,
  Sparkles,
  Clock,
} from 'lucide-react'
import type { KenBurnsMode, StudioScene } from '../types/episode'
import { SAMPLE_SCENE_PREVIEWS, VISUAL_STYLE_GUIDE } from '../data/sampleEpisode'
import { formatTimestamp, resolveSceneTimeline } from '../lib/scriptParser'

interface StoryboardWorkspaceProps {
  scenes: StudioScene[]
  estimatedTotalSeconds: number
  onChangeScenes: (next: StudioScene[]) => void
  onNotify: (message: string) => void
}

const KEN_BURNS_OPTIONS: Array<{ value: KenBurnsMode; labelKo: string; labelEn: string }> = [
  { value: 'zoom_in', labelKo: '확대', labelEn: 'Zoom In' },
  { value: 'zoom_out', labelKo: '축소', labelEn: 'Zoom Out' },
  { value: 'static', labelKo: '고정', labelEn: 'Static' },
]

export function StoryboardWorkspace({
  scenes,
  estimatedTotalSeconds,
  onChangeScenes,
  onNotify,
}: StoryboardWorkspaceProps) {
  const isManualTiming = scenes.some(
    (s) => typeof s.start_seconds === 'number' || typeof s.end_seconds === 'number',
  )
  const resolvedTimeline = resolveSceneTimeline(scenes, estimatedTotalSeconds)

  const updateScene = (index: number, patch: Partial<StudioScene>) => {
    const next = scenes.map((scene, i) => (i === index ? { ...scene, ...patch } : scene))
    onChangeScenes(next)
  }

  const moveScene = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= scenes.length) return
    const next = [...scenes]
    const [removed] = next.splice(index, 1)
    next.splice(target, 0, removed)
    onChangeScenes(next)
  }

  const removeScene = (index: number) => {
    if (scenes.length <= 1) {
      onNotify('최소 1개 이상의 장면이 필요합니다. (At least 1 scene is required.)')
      return
    }
    onChangeScenes(scenes.filter((_, i) => i !== index))
  }

  const addScene = () => {
    const nextNum = scenes.length + 1
    const padded = String(nextNum).padStart(2, '0')
    const lastEnd =
      isManualTiming && scenes.length > 0
        ? (scenes[scenes.length - 1].end_seconds ?? 0)
        : undefined
    const newScene: StudioScene = {
      id: `scene-${padded}`,
      title: `새 장면 ${nextNum}`,
      prompt:
        '따뜻한 오후 햇살이 비치는 한국 시니어 드라마 16:9 와이드 샷. 잔잔하고 현실적인 표정, 자연스러운 필름 질감.',
      image: `images/scene-${padded}.png`,
      previewUrl: SAMPLE_SCENE_PREVIEWS[(nextNum - 1) % SAMPLE_SCENE_PREVIEWS.length],
      ken_burns: nextNum % 2 === 0 ? 'zoom_out' : 'zoom_in',
      ...(isManualTiming && lastEnd !== undefined
        ? { start_seconds: lastEnd, end_seconds: lastEnd + 30 }
        : {}),
    }
    onChangeScenes([...scenes, newScene])
    onNotify(`장면 ${padded} 카드를 추가했습니다.`)
  }

  const toggleTimingMode = (manual: boolean) => {
    if (!manual) {
      onChangeScenes(
        scenes.map(({ start_seconds: _s, end_seconds: _e, ...rest }) => rest),
      )
      onNotify('자동 시간 분배(Auto-fit) 모드로 전환했습니다.')
      return
    }
    const timeline = resolveSceneTimeline(scenes, estimatedTotalSeconds)
    onChangeScenes(
      timeline.map(({ scene, startSeconds, endSeconds }) => ({
        ...scene,
        start_seconds: Math.round(startSeconds),
        end_seconds: Math.max(Math.round(startSeconds) + 1, Math.round(endSeconds)),
      })),
    )
    onNotify('수동 타임스탬프 모드로 전환했습니다. (모든 장면이 연속되어야 합니다.)')
  }

  const handleImageUpload = (index: number, file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        updateScene(index, {
          previewUrl: reader.result,
          image: `images/${safeName}`,
        })
        onNotify(`장면 ${String(index + 1).padStart(2, '0')} 미리보기 이미지를 적용했습니다.`)
      }
    }
    reader.readAsDataURL(file)
  }

  const copyPromptWithStyle = async (prompt: string) => {
    const full = `${prompt}\n\n[Style Guide] ${VISUAL_STYLE_GUIDE}`
    try {
      await navigator.clipboard.writeText(full)
      onNotify('AI 이미지 프롬프트(스타일 가이드 포함)를 복사했습니다.')
    } catch {
      onNotify('클립보드 복사를 사용할 수 없는 환경입니다.')
    }
  }

  return (
    <section aria-labelledby="storyboard-heading">
      <div className="panel-header">
        <div className="panel-heading">
          <h2 id="storyboard-heading">스토리보드 & 장면 프롬프트 · Storyboard & Scenes</h2>
          <p>
            16:9 장면 카드({scenes.length}개 · 롱폼 권장 8–12개), AI 이미지 프롬프트,
            이미지 업로드 및 Ken Burns 모션을 관리합니다.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="segmented-control" role="group" aria-label="Scene timestamp mode">
            <button
              id="timing-mode-autofit"
              type="button"
              className={`segmented-btn ${!isManualTiming ? 'active' : ''}`}
              onClick={() => toggleTimingMode(false)}
            >
              자동 분배 · Auto-fit
            </button>
            <button
              id="timing-mode-manual"
              type="button"
              className={`segmented-btn ${isManualTiming ? 'active' : ''}`}
              onClick={() => toggleTimingMode(true)}
            >
              직접 지정 · Manual
            </button>
          </div>

          <button id="btn-add-scene" type="button" className="btn btn-primary" onClick={addScene}>
            <Plus size={15} aria-hidden="true" />
            장면 카드 추가 · Add Scene
          </button>
        </div>
      </div>

      {scenes.length < 8 || scenes.length > 12 ? (
        <div className="alert-warning" style={{ marginBottom: 16 }}>
          현재 <strong>{scenes.length}개</strong> 장면이 구성되어 있습니다. 30–60분 시니어
          로맨스 본편은 <strong>8–12개 장면 카드</strong> 구성을 권장합니다. (짧은 1분
          데모는 3개 장면도 스키마 통과)
        </div>
      ) : null}

      <div className="storyboard-grid">
        {scenes.map((scene, index) => {
          const slot = resolvedTimeline[index]
          const mode: KenBurnsMode = scene.ken_burns ?? 'zoom_in'
          const sceneNum = String(index + 1).padStart(2, '0')
          const imageSrc =
            scene.previewUrl ||
            SAMPLE_SCENE_PREVIEWS[index % SAMPLE_SCENE_PREVIEWS.length]

          return (
            <article key={scene.id || `scene-${index}`} className="scene-card">
              <div className="scene-frame-wrap">
                <img
                  src={imageSrc}
                  alt={`Scene ${sceneNum}: ${scene.title}`}
                  className={`scene-frame-img kb-${mode}`}
                />
                <div className="scene-frame-overlay">
                  <div className="scene-overlay-top">
                    <span className="scene-number-badge">
                      SCENE {sceneNum} · 16:9
                    </span>
                    {slot && (
                      <span className="scene-time-badge">
                        <Clock size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
                        {formatTimestamp(slot.startSeconds)} – {formatTimestamp(slot.endSeconds)}
                      </span>
                    )}
                  </div>

                  <div className="scene-overlay-actions">
                    <label className="scene-upload-btn">
                      <ImagePlus size={13} aria-hidden="true" />
                      이미지 업로드 · Upload
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          if (file) handleImageUpload(index, file)
                          event.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="scene-card-body">
                <div className="scene-card-header-row">
                  <div style={{ flex: 1 }}>
                    <label
                      htmlFor={`scene-title-${index}`}
                      className="field-label"
                      style={{ marginBottom: 4 }}
                    >
                      <span>장면 제목 · Scene Title</span>
                    </label>
                    <input
                      id={`scene-title-${index}`}
                      type="text"
                      className="text-input"
                      value={scene.title}
                      onChange={(event) => updateScene(index, { title: event.target.value })}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 4, alignSelf: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={index === 0}
                      onClick={() => moveScene(index, -1)}
                      aria-label={`Move scene ${sceneNum} up`}
                      title="위로 이동"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={index === scenes.length - 1}
                      onClick={() => moveScene(index, 1)}
                      aria-label={`Move scene ${sceneNum} down`}
                      title="아래로 이동"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => removeScene(index)}
                      aria-label={`Delete scene ${sceneNum}`}
                      title="장면 삭제"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="field-label">
                    <span>
                      <Sparkles size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                      16:9 AI 이미지 프롬프트
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyPromptWithStyle(scene.prompt ?? '')}
                    >
                      <Copy size={12} />
                      스타일 포함 복사
                    </button>
                  </div>
                  <textarea
                    id={`scene-prompt-${index}`}
                    rows={3}
                    className="text-area"
                    value={scene.prompt ?? ''}
                    onChange={(event) => updateScene(index, { prompt: event.target.value })}
                    placeholder="장면의 인물, 계절, 조명, 구도를 구체적으로 적어 주세요..."
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    gap: 12,
                    alignItems: 'end',
                  }}
                >
                  <div>
                    <label htmlFor={`scene-image-path-${index}`} className="field-label">
                      <span>상대 이미지 경로</span>
                      <span className="field-label-en">Relative Path</span>
                    </label>
                    <input
                      id={`scene-image-path-${index}`}
                      type="text"
                      className="text-input"
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}
                      value={scene.image}
                      onChange={(event) => updateScene(index, { image: event.target.value })}
                    />
                  </div>

                  <div>
                    <span className="field-label">Ken Burns 모션</span>
                    <div className="segmented-control" role="group" aria-label={`Scene ${sceneNum} Ken Burns motion`}>
                      {KEN_BURNS_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`segmented-btn ${mode === opt.value ? 'active' : ''}`}
                          onClick={() => updateScene(index, { ken_burns: opt.value })}
                          title={opt.labelEn}
                        >
                          {opt.labelKo}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {isManualTiming && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: 10,
                      paddingTop: 6,
                      borderTop: '1px dashed var(--border-subtle)',
                    }}
                  >
                    <div>
                      <label htmlFor={`scene-start-${index}`} className="field-label">
                        <span>시작(초) · start_seconds</span>
                      </label>
                      <input
                        id={`scene-start-${index}`}
                        type="number"
                        min={0}
                        step={1}
                        className="text-input"
                        style={{ fontFamily: 'var(--font-mono)' }}
                        value={scene.start_seconds ?? 0}
                        onChange={(event) =>
                          updateScene(index, {
                            start_seconds: Math.max(0, Number(event.target.value) || 0),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label htmlFor={`scene-end-${index}`} className="field-label">
                        <span>종료(초) · end_seconds</span>
                      </label>
                      <input
                        id={`scene-end-${index}`}
                        type="number"
                        min={1}
                        step={1}
                        className="text-input"
                        style={{ fontFamily: 'var(--font-mono)' }}
                        value={scene.end_seconds ?? 30}
                        onChange={(event) =>
                          updateScene(index, {
                            end_seconds: Math.max(1, Number(event.target.value) || 1),
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
