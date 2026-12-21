import { useRef } from 'react'
import {
  FileUp,
  Timer,
  AlertCircle,
  Bookmark,
  Megaphone,
  PauseCircle,
} from 'lucide-react'
import {
  CHARS_PER_MINUTE,
  formatTimestamp,
  type ScriptAnalysis,
} from '../lib/scriptParser'

interface ScriptWorkspaceProps {
  title: string
  narration: string
  analysis: ScriptAnalysis
  onChangeTitle: (next: string) => void
  onChangeNarration: (next: string) => void
  onUploadTxt: (file: File) => void
}

const TARGET_MIN_MINUTES = 30
const TARGET_MAX_MINUTES = 60

export function ScriptWorkspace({
  title,
  narration,
  analysis,
  onChangeTitle,
  onChangeNarration,
  onUploadTxt,
}: ScriptWorkspaceProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const txtInputRef = useRef<HTMLInputElement | null>(null)

  const insertCueAtCursor = (snippet: string) => {
    const el = textareaRef.current
    if (!el) {
      onChangeNarration(`${narration}${snippet}`)
      return
    }
    const start = el.selectionStart ?? narration.length
    const end = el.selectionEnd ?? narration.length
    const next = `${narration.slice(0, start)}${snippet}${narration.slice(end)}`
    onChangeNarration(next)
    requestAnimationFrame(() => {
      el.focus()
      const nextPos = start + snippet.length
      el.setSelectionRange(nextPos, nextPos)
    })
  }

  const estimatedMinutes = analysis.estimatedTotalSeconds / 60
  const progressPct = Math.min(100, Math.round((estimatedMinutes / TARGET_MIN_MINUTES) * 100))

  const runtimeTargetNote =
    estimatedMinutes < 5
      ? '샘플 발췌 분량 (롱폼 목표: 30–60분 / ~8,400–16,800자)'
      : estimatedMinutes < TARGET_MIN_MINUTES
        ? `30분 롱폼 목표까지 약 ${Math.max(0, Math.round((TARGET_MIN_MINUTES - estimatedMinutes) * CHARS_PER_MINUTE)).toLocaleString()}자 추가 권장`
        : estimatedMinutes <= TARGET_MAX_MINUTES
          ? '30–60분 롱폼 권장 구간에 잘 맞습니다!'
          : '60분 초과 — 1부/2부 분할 업로드를 고려해 보세요.'

  return (
    <section aria-labelledby="script-workspace-heading">
      <div className="panel-header">
        <div className="panel-heading">
          <h2 id="script-workspace-heading">대본 작업실 · Episode Script Workspace</h2>
          <p>
            한국어 낭독 대본을 작성하거나 <code>.txt</code> 파일을 업로드하세요.{' '}
            <code>[잠시 멈춤 X초]</code>와 <code>[MID-ROLL]</code> 마커가 실시간으로
            계산됩니다.
          </p>
        </div>

        <div>
          <input
            ref={txtInputRef}
            id="upload-script-txt-input"
            type="file"
            accept=".txt,text/plain"
            style={{ display: 'none' }}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onUploadTxt(file)
              event.target.value = ''
            }}
          />
          <button
            id="btn-upload-txt"
            type="button"
            className="btn"
            onClick={() => txtInputRef.current?.click()}
          >
            <FileUp size={15} aria-hidden="true" />
            대본 .txt 불러오기 · Upload .txt
          </button>
        </div>
      </div>

      <div className="workspace-two-col">
        {/* Left: Title + Cue Toolbar + Editor */}
        <div className="surface-card">
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="episode-title-input" className="field-label">
              <span>에피소드 대표 제목</span>
              <span className="field-label-en">Episode Title</span>
            </label>
            <input
              id="episode-title-input"
              type="text"
              className="text-input"
              value={title}
              onChange={(event) => onChangeTitle(event.target.value)}
              placeholder="예: “순자야, 너 맞지?” 시장에서 다시 만난 첫사랑"
            />
          </div>

          <div>
            <label htmlFor="narration-textarea" className="field-label">
              <span>낭독 대본 (한국어)</span>
              <span className="field-label-en">
                Korean Narration · ~{CHARS_PER_MINUTE} chars/min
              </span>
            </label>

            <div className="cue-toolbar" role="toolbar" aria-label="Pacing cue insertion">
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginRight: 4 }}>
                지시문 삽입:
              </span>
              <button
                id="cue-pause-15"
                type="button"
                className="cue-pill"
                onClick={() => insertCueAtCursor(' [잠시 멈춤 1.5초] ')}
              >
                + [잠시 멈춤 1.5초]
              </button>
              <button
                id="cue-pause-25"
                type="button"
                className="cue-pill"
                onClick={() => insertCueAtCursor(' [잠시 멈춤 2.5초] ')}
              >
                + [잠시 멈춤 2.5초]
              </button>
              <button
                id="cue-midroll"
                type="button"
                className="cue-pill"
                onClick={() => insertCueAtCursor(' [MID-ROLL: 광고 지점] ')}
              >
                + [MID-ROLL]
              </button>
              <button
                id="cue-chapter"
                type="button"
                className="cue-pill"
                onClick={() => insertCueAtCursor('\n\n# 새 장면 제목\n')}
              >
                + # 챕터 제목
              </button>
            </div>

            <textarea
              ref={textareaRef}
              id="narration-textarea"
              className="text-area script-editor-area"
              value={narration}
              onChange={(event) => onChangeNarration(event.target.value)}
              placeholder="한국어 시니어 로맨스 대본을 입력하거나 .txt 파일을 불러오세요..."
              spellCheck={false}
            />
          </div>
        </div>

        {/* Right: Live Telemetry & Parsed Directives */}
        <aside className="surface-card" aria-label="Live script metrics">
          <div className="metric-grid">
            <div className="metric-box">
              <span className="metric-label">낭독 글자 수 · Spoken Chars</span>
              <div id="metric-spoken-chars" className="metric-value">
                {analysis.spokenChars.toLocaleString()}자
              </div>
              <div className="metric-sub">
                공백 제외 {analysis.spokenCharsNoSpaces.toLocaleString()}자
              </div>
            </div>

            <div className="metric-box">
              <span className="metric-label">예상 러닝타임 · Est. Runtime</span>
              <div id="metric-est-runtime" className="metric-value">
                {formatTimestamp(analysis.estimatedTotalSeconds)}
              </div>
              <div className="metric-sub">
                약 {estimatedMinutes.toFixed(1)}분 ({CHARS_PER_MINUTE}자/분)
              </div>
            </div>

            <div className="metric-box">
              <span className="metric-label">
                <PauseCircle size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                멈춤 큐 · Pause Cues
              </span>
              <div id="metric-pause-count" className="metric-value">
                {analysis.pauseCount}회
              </div>
              <div className="metric-sub">
                총 +{analysis.totalPauseSeconds.toFixed(1)}초 무음 삽입
              </div>
            </div>

            <div className="metric-box">
              <span className="metric-label">
                <Megaphone size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                미드롤 · Mid-Rolls
              </span>
              <div id="metric-midroll-count" className="metric-value">
                {analysis.midrolls.length}곳
              </div>
              <div className="metric-sub">낭독 제외 · 광고 마커</div>
            </div>
          </div>

          <div className="surface-recessed" style={{ marginBottom: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              <span>
                <Timer size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                롱폼 분량 진행률 (30–60분 목표)
              </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{progressPct}%</span>
            </div>
            <div className="runtime-bar-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
              <div className="runtime-bar-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
              {runtimeTargetNote}
            </div>
          </div>

          {analysis.issues.length > 0 && (
            <div className="alert-danger" role="alert" style={{ marginBottom: 16 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AlertCircle size={15} />
                대본 지시문 오류 · Script Syntax Issues
              </strong>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {analysis.issues.map((issue, idx) => (
                  <li key={`${issue.line}-${idx}`}>
                    Line {issue.line}: {issue.messageKo}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.86rem', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Megaphone size={14} color="var(--accent-amber)" />
              감지된 미드롤 마커 · Mid-Roll Markers ({analysis.midrolls.length})
            </h3>
            {analysis.midrolls.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                대본에 <code>[MID-ROLL]</code>을 넣으면 YouTube Studio 광고 타임스탬프로 자동 정리됩니다.
              </p>
            ) : (
              <ul className="marker-list">
                {analysis.midrolls.map((marker, idx) => (
                  <li key={`${marker.timestampSeconds}-${idx}`} className="marker-item">
                    <span>{marker.label}</span>
                    <span className="marker-time marker-badge-midroll">
                      {formatTimestamp(marker.timestampSeconds)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: '0.86rem', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Bookmark size={14} color="var(--accent-pine)" />
              감지된 챕터 · Chapters ({analysis.chapters.length})
            </h3>
            {analysis.chapters.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                <code># 1장. 제목</code> 또는 <code>[CHAPTER: 제목]</code>을 추가하거나 스토리보드 장면 제목을 챕터로 사용합니다.
              </p>
            ) : (
              <ul className="marker-list">
                {analysis.chapters.map((chapter, idx) => (
                  <li key={`${chapter.timestampSeconds}-${idx}`} className="marker-item">
                    <span>{chapter.label}</span>
                    <span className="marker-time">
                      {formatTimestamp(chapter.timestampSeconds)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
