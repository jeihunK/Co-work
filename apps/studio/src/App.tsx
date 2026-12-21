import { useMemo, useState } from 'react'
import { FileText, Images, Clapperboard, UploadCloud } from 'lucide-react'
import type { EpisodeManifest, StudioEpisode } from './types/episode'
import { CODEX_EP01_DEMO, SAMPLE_EPISODE_01, SAMPLE_SCENE_PREVIEWS } from './data/sampleEpisode'
import { analyzeScript } from './lib/scriptParser'
import { toCanonicalManifest, validateEpisodeManifest } from './lib/schemaValidator'
import { HeaderBar } from './components/HeaderBar'
import { ScriptWorkspace } from './components/ScriptWorkspace'
import { StoryboardWorkspace } from './components/StoryboardWorkspace'
import { RenderPreviewPanel } from './components/RenderPreviewPanel'
import { MetadataPanel } from './components/MetadataPanel'

type StudioTab = 'script' | 'storyboard' | 'render' | 'metadata'

export function App() {
  const [episode, setEpisode] = useState<StudioEpisode>(SAMPLE_EPISODE_01)
  const [activeTab, setActiveTab] = useState<StudioTab>('script')
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current))
    }, 3400)
  }

  const analysis = useMemo(() => analyzeScript(episode.narration), [episode.narration])
  const canonicalManifest = useMemo(() => toCanonicalManifest(episode), [episode])
  const validation = useMemo(
    () => validateEpisodeManifest(canonicalManifest),
    [canonicalManifest],
  )

  const handleExportJson = () => {
    const json = JSON.stringify(canonicalManifest, null, 2)
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${episode.id || 'episode'}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast(
      validation.valid
        ? `${episode.id || 'episode'}.json 내보내기 완료 (Schema Valid ✓)`
        : `${episode.id || 'episode'}.json 내보내기 완료 (스키마 오류 ${validation.errors.length}건 확인 필요)`,
    )
  }

  const handleImportJson = async (file: File) => {
    try {
      const raw = await file.text()
      const parsed = JSON.parse(raw) as EpisodeManifest
      const check = validateEpisodeManifest(parsed)
      if (!check.valid) {
        showToast(`JSON 스키마 오류: ${check.errors[0]}`)
        return
      }
      const hydrated: StudioEpisode = {
        ...parsed,
        scenes: parsed.scenes.map((scene, index) => ({
          ...scene,
          id: scene.id || `scene-${String(index + 1).padStart(2, '0')}`,
          previewUrl: SAMPLE_SCENE_PREVIEWS[index % SAMPLE_SCENE_PREVIEWS.length],
        })),
      }
      setEpisode(hydrated)
      showToast(`"${file.name}" 프로젝트를 불러왔습니다. (Schema Valid ✓)`)
    } catch {
      showToast('올바른 JSON 형식이 아닙니다. episode.json 파일을 확인해 주세요.')
    }
  }

  const handleUploadTxt = async (file: File) => {
    try {
      const text = await file.text()
      setEpisode((prev) => ({
        ...prev,
        title: prev.title || file.name.replace(/\.txt$/i, ''),
        narration: text,
      }))
      showToast(`"${file.name}" 대본을 불러왔습니다.`)
    } catch {
      showToast('대본 파일을 읽는 중 오류가 발생했습니다.')
    }
  }

  const tabs: Array<{
    id: StudioTab
    ko: string
    en: string
    icon: typeof FileText
    badge: string
  }> = [
    {
      id: 'script',
      ko: '1. 대본 작업실',
      en: 'Script',
      icon: FileText,
      badge: `${analysis.spokenChars.toLocaleString()}자`,
    },
    {
      id: 'storyboard',
      ko: '2. 스토리보드',
      en: 'Storyboard',
      icon: Images,
      badge: `${episode.scenes.length}장면`,
    },
    {
      id: 'render',
      ko: '3. 렌더 & 미리보기',
      en: 'Render',
      icon: Clapperboard,
      badge: '16:9',
    },
    {
      id: 'metadata',
      ko: '4. 유튜브 업로드',
      en: 'Metadata',
      icon: UploadCloud,
      badge: 'US AdSense',
    },
  ]

  return (
    <div className="studio-shell">
      <HeaderBar
        estimatedTotalSeconds={analysis.estimatedTotalSeconds}
        spokenChars={analysis.spokenChars}
        validation={validation}
        onImportJson={handleImportJson}
        onExportJson={handleExportJson}
        onLoadFullSample={() => {
          setEpisode(SAMPLE_EPISODE_01)
          showToast('Episode #1 전체 샘플(8장면)을 불러왔습니다.')
        }}
        onLoadCodexDemo={() => {
          setEpisode(CODEX_EP01_DEMO)
          showToast('Codex Episode #1 데모(3장면)를 불러왔습니다.')
        }}
      />

      <nav className="studio-nav-bar" aria-label="Studio workflow sections">
        <div className="studio-nav-inner" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                className="tab-btn"
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{tab.ko}</span>
                <span className="tab-en">{tab.en}</span>
                <span className="tab-count">{tab.badge}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <main className="studio-main">
        {!validation.valid && (
          <div className="alert-danger" role="alert" style={{ marginBottom: 18 }}>
            <strong>공유 스키마 검증 오류 (`shared/schemas/episode.schema.json`):</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {validation.errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
          {activeTab === 'script' && (
            <ScriptWorkspace
              title={episode.title}
              narration={episode.narration}
              analysis={analysis}
              onChangeTitle={(title) => setEpisode((prev) => ({ ...prev, title }))}
              onChangeNarration={(narration) =>
                setEpisode((prev) => ({ ...prev, narration }))
              }
              onUploadTxt={handleUploadTxt}
            />
          )}

          {activeTab === 'storyboard' && (
            <StoryboardWorkspace
              scenes={episode.scenes}
              estimatedTotalSeconds={analysis.estimatedTotalSeconds}
              onChangeScenes={(scenes) => setEpisode((prev) => ({ ...prev, scenes }))}
              onNotify={showToast}
            />
          )}

          {activeTab === 'render' && (
            <RenderPreviewPanel
              episode={episode}
              analysis={analysis}
              schemaValid={validation.valid}
              onChangeAudio={(audio) => setEpisode((prev) => ({ ...prev, audio }))}
              onChangeSubtitles={(subtitles) =>
                setEpisode((prev) => ({ ...prev, subtitles }))
              }
              onExportJson={handleExportJson}
              onNotify={showToast}
            />
          )}

          {activeTab === 'metadata' && (
            <MetadataPanel
              metadata={episode.metadata ?? {}}
              analysis={analysis}
              scenes={episode.scenes}
              onChangeMetadata={(metadata) =>
                setEpisode((prev) => ({ ...prev, metadata }))
              }
              onNotify={showToast}
            />
          )}
        </div>
      </main>

      <footer className="studio-footer">
        <div className="studio-footer-inner">
          <span>
            Contract: <code>shared/schemas/episode.schema.json</code> (Draft 2020-12) ·
            Compatible with Codex <code>pipeline/</code>
          </span>
          <span>U.S.-Registered YouTube AdSense · Senior-Readable 16:9 Long-Form Studio</span>
        </div>
      </footer>

      {toast && (
        <div className="studio-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
