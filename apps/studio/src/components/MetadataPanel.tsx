import { useMemo } from 'react'
import {
  Copy,
  ShieldCheck,
  AlertTriangle,
  ListVideo,
  MessageSquareHeart,
  Megaphone,
  PlusCircle,
} from 'lucide-react'
import type { AffiliateCta, EpisodeMetadata, StudioScene } from '../types/episode'
import {
  containsDisallowedAffiliate,
  deriveYouTubeChapters,
  formatChaptersText,
  formatTimestamp,
  type ScriptAnalysis,
} from '../lib/scriptParser'

interface MetadataPanelProps {
  metadata: EpisodeMetadata
  analysis: ScriptAnalysis
  scenes: StudioScene[]
  onChangeMetadata: (next: EpisodeMetadata) => void
  onNotify: (message: string) => void
}

export function MetadataPanel({
  metadata,
  analysis,
  scenes,
  onChangeMetadata,
  onNotify,
}: MetadataPanelProps) {
  const chapters = useMemo(
    () => deriveYouTubeChapters(analysis, scenes),
    [analysis, scenes],
  )
  const chaptersText = useMemo(() => formatChaptersText(chapters), [chapters])

  const titles = metadata.titles ?? { A: '', B: '' }
  const monetization = metadata.monetization ?? {
    adsense_region: 'US' as const,
    super_thanks_enabled: true,
    affiliate_cta: 'none' as AffiliateCta,
  }

  const iherbCtaBlock =
    monetization.affiliate_cta === 'iherb'
      ? `\n\n🌿 시니어 건강·숙면 차 추천 (iHerb · U.S. 정산): ${
          monetization.iherb_url?.trim() || 'https://www.iherb.com/'
        }`
      : ''

  const fullDescription = `${metadata.description ?? ''}${iherbCtaBlock}`
  const hasCoupangViolation = containsDisallowedAffiliate(
    `${titles.A}\n${titles.B}\n${fullDescription}\n${metadata.pinned_comment ?? ''}`,
  )

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      onNotify(`${label} 복사 완료!`)
    } catch {
      onNotify('클립보드 복사를 사용할 수 없는 환경입니다.')
    }
  }

  const insertChaptersIntoDescription = () => {
    const base = metadata.description ?? ''
    if (base.includes('⏱️ 챕터')) {
      onNotify('설명란에 이미 챕터 섹션이 포함되어 있습니다.')
      return
    }
    const updated = `${base.trim()}\n\n⏱️ 챕터 타임스탬프\n${chaptersText}`
    onChangeMetadata({ ...metadata, description: updated })
    onNotify('설명란에 챕터 타임스탬프를 추가했습니다.')
  }

  return (
    <section aria-labelledby="youtube-metadata-heading">
      <div className="panel-header">
        <div className="panel-heading">
          <h2 id="youtube-metadata-heading">유튜브 업로드 메타데이터 · YouTube Upload Metadata</h2>
          <p>
            A/B 한국어 제목, 챕터 타임스탬프, 영상 설명란, 고정 댓글과 미드롤 광고 지점을
            한 번에 복사할 수 있습니다.
          </p>
        </div>
      </div>

      <div className="policy-banner">
        <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>수익화 정책 가드레일 · U.S. AdSense Monetization Policy</strong>
          <div style={{ marginTop: 2 }}>
            미국 등록 YouTube AdSense · Super Thanks · 선택형 iHerb CTA만 허용됩니다.{' '}
            <strong>쿠팡 파트너스(Coupang Partners) 링크는 포함하지 않습니다.</strong>
          </div>
        </div>
      </div>

      {hasCoupangViolation && (
        <div className="alert-danger" role="alert" style={{ marginBottom: 18 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={16} />
            정책 위반 감지: 쿠팡 파트너스(Coupang) 문구가 감지되었습니다.
          </strong>
          <p style={{ margin: '4px 0 0' }}>
            미국 AdSense 정산 정책에 따라 쿠팡 파트너스 링크나 언급을 제거해 주세요.
          </p>
        </div>
      )}

      <div className="workspace-equal-col">
        {/* Left Column: A/B Titles + Description + Monetization */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="surface-card">
            <h3 style={{ margin: '0 0 14px', fontSize: '0.98rem' }}>
              A/B 한국어 제목 테스트 · A/B Korean Titles
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div className="field-label">
                  <span>제목 A (감정·대화 훅)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="field-label-en">{titles.A.length}자</span>
                    <button
                      id="btn-copy-title-a"
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText('제목 A', titles.A)}
                    >
                      <Copy size={12} /> 복사
                    </button>
                  </span>
                </div>
                <input
                  id="input-title-a"
                  type="text"
                  className="text-input"
                  value={titles.A}
                  onChange={(event) =>
                    onChangeMetadata({
                      ...metadata,
                      titles: { ...titles, A: event.target.value },
                    })
                  }
                />
              </div>

              <div>
                <div className="field-label">
                  <span>제목 B (서사·반전 훅)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="field-label-en">{titles.B.length}자</span>
                    <button
                      id="btn-copy-title-b"
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText('제목 B', titles.B)}
                    >
                      <Copy size={12} /> 복사
                    </button>
                  </span>
                </div>
                <input
                  id="input-title-b"
                  type="text"
                  className="text-input"
                  value={titles.B}
                  onChange={(event) =>
                    onChangeMetadata({
                      ...metadata,
                      titles: { ...titles, B: event.target.value },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="surface-card">
            <div className="field-label" style={{ marginBottom: 8 }}>
              <span>영상 설명란 · Video Description</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  id="btn-insert-chapters"
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={insertChaptersIntoDescription}
                >
                  <PlusCircle size={13} /> 챕터 삽입
                </button>
                <button
                  id="btn-copy-description"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => copyText('영상 설명란', fullDescription)}
                >
                  <Copy size={13} /> 설명 복사
                </button>
              </div>
            </div>

            <textarea
              id="textarea-description"
              rows={8}
              className="text-area"
              value={metadata.description ?? ''}
              onChange={(event) =>
                onChangeMetadata({ ...metadata, description: event.target.value })
              }
            />

            <div className="surface-recessed" style={{ marginTop: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  선택형 제휴 CTA · Optional Affiliate CTA
                </span>
                <div className="segmented-control" role="group" aria-label="Affiliate CTA">
                  <button
                    id="cta-none"
                    type="button"
                    className={`segmented-btn ${
                      monetization.affiliate_cta !== 'iherb' ? 'active' : ''
                    }`}
                    onClick={() =>
                      onChangeMetadata({
                        ...metadata,
                        monetization: {
                          ...monetization,
                          adsense_region: 'US',
                          affiliate_cta: 'none',
                        },
                      })
                    }
                  >
                    없음 (Super Thanks만)
                  </button>
                  <button
                    id="cta-iherb"
                    type="button"
                    className={`segmented-btn ${
                      monetization.affiliate_cta === 'iherb' ? 'active' : ''
                    }`}
                    onClick={() =>
                      onChangeMetadata({
                        ...metadata,
                        monetization: {
                          ...monetization,
                          adsense_region: 'US',
                          affiliate_cta: 'iherb',
                        },
                      })
                    }
                  >
                    iHerb CTA 추가
                  </button>
                </div>
              </div>

              {monetization.affiliate_cta === 'iherb' && (
                <div style={{ marginTop: 10 }}>
                  <label htmlFor="input-iherb-url" className="field-label">
                    <span>iHerb 추천 링크</span>
                    <span className="field-label-en">iHerb URL</span>
                  </label>
                  <input
                    id="input-iherb-url"
                    type="url"
                    className="text-input"
                    value={monetization.iherb_url ?? ''}
                    onChange={(event) =>
                      onChangeMetadata({
                        ...metadata,
                        monetization: {
                          ...monetization,
                          adsense_region: 'US',
                          affiliate_cta: 'iherb',
                          iherb_url: event.target.value,
                        },
                      })
                    }
                    placeholder="https://www.iherb.com/?rcode=YOURCODE"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Chapters + Pinned Comment + Mid-Roll Guide */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="surface-card">
            <div className="field-label" style={{ marginBottom: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ListVideo size={16} color="var(--accent-pine)" />
                챕터 타임스탬프 · Chapter Timestamps ({chapters.length})
              </span>
              <button
                id="btn-copy-chapters"
                type="button"
                className="btn btn-sm"
                onClick={() => copyText('챕터 타임스탬프', chaptersText)}
              >
                <Copy size={13} /> 복사
              </button>
            </div>
            <pre className="code-block" style={{ margin: 0 }}>
              {chaptersText}
            </pre>
          </div>

          <div className="surface-card">
            <div className="field-label" style={{ marginBottom: 8 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquareHeart size={16} color="var(--accent-primary)" />
                고정 댓글 템플릿 · Pinned Comment (Super Thanks)
              </span>
              <button
                id="btn-copy-pinned"
                type="button"
                className="btn btn-sm"
                onClick={() => copyText('고정 댓글', metadata.pinned_comment ?? '')}
              >
                <Copy size={13} /> 복사
              </button>
            </div>
            <textarea
              id="textarea-pinned-comment"
              rows={4}
              className="text-area"
              value={metadata.pinned_comment ?? ''}
              onChange={(event) =>
                onChangeMetadata({ ...metadata, pinned_comment: event.target.value })
              }
            />
          </div>

          <div className="surface-card">
            <div className="field-label" style={{ marginBottom: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Megaphone size={16} color="var(--accent-amber)" />
                YouTube Studio 미드롤 광고 삽입표 · Mid-Roll Guide
              </span>
              {analysis.midrolls.length > 0 && (
                <button
                  id="btn-copy-midrolls"
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    copyText(
                      '미드롤 타임스탬프',
                      analysis.midrolls
                        .map((m) => `${formatTimestamp(m.timestampSeconds)} ${m.label}`)
                        .join('\n'),
                    )
                  }
                >
                  <Copy size={12} /> 복사
                </button>
              )}
            </div>

            {analysis.midrolls.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
                대본 작업실에서 <code>[MID-ROLL]</code> 마커를 추가하면 여기에 광고 삽입
                시점이 표시됩니다.
              </p>
            ) : (
              <ul className="marker-list">
                {analysis.midrolls.map((m, idx) => (
                  <li key={`${m.timestampSeconds}-${idx}`} className="marker-item">
                    <span>{m.label}</span>
                    <span className="marker-time marker-badge-midroll">
                      {formatTimestamp(m.timestampSeconds)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
