import { useRef } from 'react'
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  Film,
  Sparkles,
  Clock,
} from 'lucide-react'
import type { ValidationResult } from '../lib/schemaValidator'
import { formatTimestamp } from '../lib/scriptParser'

interface HeaderBarProps {
  estimatedTotalSeconds: number
  spokenChars: number
  validation: ValidationResult
  onImportJson: (file: File) => void
  onExportJson: () => void
  onLoadFullSample: () => void
  onLoadCodexDemo: () => void
}

export function HeaderBar({
  estimatedTotalSeconds,
  spokenChars,
  validation,
  onImportJson,
  onExportJson,
  onLoadFullSample,
  onLoadCodexDemo,
}: HeaderBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <Film size={20} strokeWidth={2.2} />
          </div>
          <div className="brand-titles">
            <h1>마음극장 Studio</h1>
            <p className="brand-subtitle">
              Senior Romance Long-Form Video Studio · 16:9 오디오 스토리 제작실
            </p>
          </div>
        </div>

        <div className="header-status-group">
          <span
            className="status-chip mono"
            title="Estimated narration duration at ~280 chars/min plus pause cues"
          >
            <Clock size={14} aria-hidden="true" />
            예상 {formatTimestamp(estimatedTotalSeconds)} · {spokenChars.toLocaleString()}자
          </span>

          <span
            id="schema-status-badge"
            className={`status-chip ${validation.valid ? 'valid' : 'invalid'}`}
            title={
              validation.valid
                ? 'Matches shared/schemas/episode.schema.json'
                : validation.errors.join('\n')
            }
          >
            {validation.valid ? (
              <>
                <CheckCircle2 size={14} aria-hidden="true" />
                Schema Valid
              </>
            ) : (
              <>
                <AlertTriangle size={14} aria-hidden="true" />
                Schema Issues ({validation.errors.length})
              </>
            )}
          </span>
        </div>

        <div className="header-actions">
          <input
            ref={fileInputRef}
            id="import-episode-json-input"
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onImportJson(file)
              event.target.value = ''
            }}
          />

          <button
            id="btn-load-sample-ep01"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLoadFullSample}
            title="Load full 8-scene Episode #1 sample project"
          >
            <Sparkles size={14} aria-hidden="true" />
            EP #1 (8장면)
          </button>

          <button
            id="btn-load-codex-demo"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLoadCodexDemo}
            title="Load Codex 3-scene Episode #1 fixture (samples/ep01-demo)"
          >
            Codex 3장면
          </button>

          <button
            id="btn-import-json"
            type="button"
            className="btn btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} aria-hidden="true" />
            불러오기
          </button>

          <button
            id="btn-export-json"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onExportJson}
          >
            <Download size={14} aria-hidden="true" />
            episode.json 내보내기
          </button>
        </div>
      </div>
    </header>
  )
}
