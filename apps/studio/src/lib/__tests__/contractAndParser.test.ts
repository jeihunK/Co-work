import { describe, expect, it } from 'vitest'
import {
  analyzeScript,
  containsDisallowedAffiliate,
  deriveYouTubeChapters,
  formatChaptersText,
  generateSrtContent,
} from '../scriptParser'
import { toCanonicalManifest, validateEpisodeManifest } from '../schemaValidator'
import { buildPipelineCliCommand } from '../pipelineCli'
import { CODEX_EP01_DEMO, SAMPLE_EPISODE_01 } from '../../data/sampleEpisode'
import ep01DemoFixture from '../../../../../samples/ep01-demo/episode.json'
import mediaSmokeFixture from '../../../../../examples/media-smoke/episode.json'

describe('shared/schemas/episode.schema.json contract', () => {
  it('validates the full 8-scene Studio Sample Episode #1 export', () => {
    const manifest = toCanonicalManifest(SAMPLE_EPISODE_01)
    const result = validateEpisodeManifest(manifest)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
    expect(manifest.scenes).toHaveLength(8)
    expect('previewUrl' in manifest.scenes[0]).toBe(false)
  })

  it('validates the checked-in samples/ep01-demo/episode.json fixture', () => {
    const result = validateEpisodeManifest(ep01DemoFixture)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
    expect(ep01DemoFixture.scenes).toHaveLength(3)
  })

  it('validates the checked-in examples/media-smoke/episode.json fixture', () => {
    const result = validateEpisodeManifest(mediaSmokeFixture)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('validates the Codex PR #6 samples/ep01-demo/episode.json fixture', () => {
    const codexEp01Fixture = {
      title: '순자야, 너 맞지? 남편 삼 년 뒤 시장에서 다시 만난 첫사랑, 그가 내민 낡은 봉투',
      narration: CODEX_EP01_DEMO.narration,
      scenes: [
        {
          title: '반으로 자르지 못한 무',
          prompt: SAMPLE_EPISODE_01.scenes[0].prompt,
          image: 'images/scene-01.png',
          ken_burns: 'zoom_in',
        },
        {
          title: '동전을 막아 선 구두',
          prompt: SAMPLE_EPISODE_01.scenes[1].prompt,
          image: 'images/scene-02.png',
          ken_burns: 'static',
        },
        {
          title: '파란 실 세 땀',
          prompt: SAMPLE_EPISODE_01.scenes[2].prompt,
          image: 'images/scene-03.png',
          ken_burns: 'zoom_in',
        },
      ],
      metadata: {
        titles: {
          A: '“순자야, 너 맞지?” 시장에서 다시 만난 첫사랑이 건넨 낡은 봉투',
          B: '남편을 보낸 지 삼 년, 첫사랑의 봉투에서 남편의 바느질을 보았습니다',
        },
        description:
          '겨울 무 하나를 사러 간 순자가 옛사람을 만납니다. 이야기가 마음에 남으셨다면 Super Thanks로 다음 이야기를 응원하실 수 있어요.',
        pinned_comment: '여러분에게도 손끝으로 기억하는 사람이 있나요?',
      },
    }

    const result = validateEpisodeManifest(codexEp01Fixture)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('validates the Codex PR #7 examples/media-smoke/episode.json fixture', () => {
    const mediaSmokeFixture = {
      title: '저녁의 편지',
      narration:
        '오래된 서랍에서 편지 한 장을 찾았어요. [잠시 멈춤 1.5초][MID-ROLL: 편지] 먼 길을 돌아 오늘에야 도착한 마음이었죠. [잠시 멈춤 2.4초] 창밖으로 겨울 저녁의 불빛이 번졌습니다.',
      scenes: [
        { title: '서랍 속 편지', image: 'letter.png', ken_burns: 'zoom_in' },
        { title: '겨울의 창', image: 'window.png', ken_burns: 'zoom_out' },
      ],
    }

    const result = validateEpisodeManifest(mediaSmokeFixture)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('rejects parent traversal or absolute image paths and unsupported ken_burns values', () => {
    const badPath = validateEpisodeManifest({
      title: '잘못된 경로',
      narration: '테스트 문장입니다.',
      scenes: [{ title: '장면 1', image: '../secret.png', ken_burns: 'zoom_in' }],
    })
    expect(badPath.valid).toBe(false)

    const absPath = validateEpisodeManifest({
      title: '절대 경로',
      narration: '테스트 문장입니다.',
      scenes: [{ title: '장면 1', image: '/etc/passwd', ken_burns: 'zoom_in' }],
    })
    expect(absPath.valid).toBe(false)

    const badMotion = validateEpisodeManifest({
      title: '잘못된 모션',
      narration: '테스트 문장입니다.',
      scenes: [{ title: '장면 1', image: 'images/scene-01.png', ken_burns: 'pan_left' }],
    })
    expect(badMotion.valid).toBe(false)
  })

  it('rejects partial explicit timestamps and Coupang Partners mentions', () => {
    const partialTimes = validateEpisodeManifest({
      title: '부분 시간',
      narration: '테스트 문장입니다.',
      scenes: [
        { title: '1', image: 'a.png', start_seconds: 0, end_seconds: 10 },
        { title: '2', image: 'b.png' },
      ],
    })
    expect(partialTimes.valid).toBe(false)

    const coupangViolation = validateEpisodeManifest({
      title: '쿠팡 테스트',
      narration: '테스트 문장입니다.',
      scenes: [{ title: '1', image: 'a.png' }],
      metadata: {
        description: '이 링크는 쿠팡 파트너스 활동의 일환입니다.',
      },
    })
    expect(coupangViolation.valid).toBe(false)
    expect(containsDisallowedAffiliate('Coupang Partners')).toBe(true)
  })
})

describe('Korean script parser and SRT/chapter generation', () => {
  it('parses pauses, mid-rolls, and chapters without speaking directives aloud', () => {
    const sample = `# 1장. 시장의 겨울
순자는 겨울 무를 골랐다. [잠시 멈춤 1.5초]
[MID-ROLL: 첫 재회]
“순자야, 너 맞지?” [잠시 멈춤 2.5초]`

    const analysis = analyzeScript(sample)
    expect(analysis.issues).toEqual([])
    expect(analysis.pauseCount).toBe(2)
    expect(analysis.totalPauseSeconds).toBeCloseTo(4.0, 5)
    expect(analysis.midrolls).toHaveLength(1)
    expect(analysis.midrolls[0].label).toBe('첫 재회')
    expect(analysis.chapters).toHaveLength(1)
    expect(analysis.chapters[0].label).toBe('1장. 시장의 겨울')

    const srt = generateSrtContent(analysis)
    expect(srt).toContain('순자는 겨울 무를 골랐다.')
    expect(srt).not.toContain('MID-ROLL')
    expect(srt).not.toContain('잠시 멈춤')
  })

  it('derives chapter timestamps starting at 00:00', () => {
    const analysis = analyzeScript(SAMPLE_EPISODE_01.narration)
    const chapters = deriveYouTubeChapters(analysis, SAMPLE_EPISODE_01.scenes)
    expect(chapters.length).toBe(8)
    expect(chapters[0].timestamp_seconds).toBe(0)
    const formatted = formatChaptersText(chapters)
    expect(formatted.startsWith('00:00 ')).toBe(true)
  })

  it('flags malformed script directives', () => {
    const analysis = analyzeScript('안녕하세요 [알수없는태그] 반갑습니다.')
    expect(analysis.issues.length).toBeGreaterThan(0)
  })
})

describe('Studio local pipeline CLI', () => {
  it('generates scene images next to the exported manifest the renderer reads', () => {
    const command = buildPipelineCliCommand('ep01')
    expect(command).toContain('python -m pipeline.images ep01.json --provider placeholder')
    expect(command).not.toContain('--output-dir')
    expect(command).toContain('python -m pipeline render --input ep01.json --output build/ep01/out')
  })
})
