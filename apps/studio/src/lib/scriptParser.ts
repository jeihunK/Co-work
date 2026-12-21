import type { EpisodeChapter, StudioScene } from '../types/episode'

export const CHARS_PER_MINUTE = 280
const SUBTITLE_MAX_COLUMNS = 44 // Matches pipeline/script.py WIDTH = 44

export interface SpeechEvent {
  type: 'speech'
  lines: string[]
  text: string
  startSeconds: number
  endSeconds: number
  charCount: number
}

export interface PauseEvent {
  type: 'pause'
  seconds: number
  startSeconds: number
  endSeconds: number
  raw: string
}

export interface MarkerEvent {
  type: 'marker'
  kind: 'midroll' | 'chapter'
  label: string
  timestampSeconds: number
  raw: string
}

export type ScriptEvent = SpeechEvent | PauseEvent | MarkerEvent

export interface ScriptParseIssue {
  line: number
  messageKo: string
  messageEn: string
  token: string
}

export interface ScriptAnalysis {
  events: ScriptEvent[]
  spokenChars: number
  spokenCharsNoSpaces: number
  rawChars: number
  pauseCount: number
  totalPauseSeconds: number
  estimatedSpeechSeconds: number
  estimatedTotalSeconds: number
  midrolls: MarkerEvent[]
  chapters: MarkerEvent[]
  issues: ScriptParseIssue[]
}

/** Approximate East Asian display width matching pipeline/script.py columns(). */
export function displayColumns(text: string): number {
  let width = 0
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    if (
      (code >= 0x1100 && code <= 0x11ff) ||
      (code >= 0x3000 && code <= 0x9fff) ||
      (code >= 0xac00 && code <= 0xd7af) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xff01 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6)
    ) {
      width += 2
    } else {
      width += 1
    }
  }
  return width
}

function wrapSentenceToRows(sentence: string): string[] {
  const trimmed = sentence.trim()
  if (!trimmed) return []
  const rows: string[] = []
  let current = ''
  for (const word of trimmed.split(/\s+/)) {
    if (current && displayColumns(`${current} ${word}`) <= SUBTITLE_MAX_COLUMNS) {
      current = `${current} ${word}`
      continue
    }
    if (current) {
      rows.push(current)
      current = ''
    }
    for (const char of word) {
      if (current && displayColumns(`${current}${char}`) > SUBTITLE_MAX_COLUMNS) {
        rows.push(current)
        current = ''
      }
      current += char
    }
  }
  if (current) rows.push(current)
  return rows
}

function splitSpeechCues(text: string): string[][] {
  const cues: string[][] = []
  const sentences = text.split(/(?<=[.!?。！？])\s+|\n+/)
  for (const sentence of sentences) {
    const rows = wrapSentenceToRows(sentence)
    for (let i = 0; i < rows.length; i += 2) {
      cues.push(rows.slice(i, i + 2))
    }
  }
  return cues
}

/**
 * Parses Korean narration script using the exact same direction grammar as pipeline/script.py:
 * - [잠시 멈춤 X초]
 * - [MID-ROLL] or [MID-ROLL: label]
 * - [CHAPTER: label] or [장: label]
 * - # Chapter Heading
 */
export function analyzeScript(text: string): ScriptAnalysis {
  const tokenRegex = /(\[[^\]\n]*\]|^#{1,6}[ \t]+[^\n]+)/gm
  const events: ScriptEvent[] = []
  const issues: ScriptParseIssue[] = []
  const midrolls: MarkerEvent[] = []
  const chapters: MarkerEvent[] = []

  let cursor = 0
  let currentSeconds = 0
  let spokenChars = 0
  let spokenCharsNoSpaces = 0
  let pauseCount = 0
  let totalPauseSeconds = 0
  let estimatedSpeechSeconds = 0

  const lineNumberAt = (index: number): number =>
    text.slice(0, index).split('\n').length

  const pushPlainText = (chunk: string, startIndex: number) => {
    if (!chunk) return
    if (chunk.includes('[') || chunk.includes(']')) {
      issues.push({
        line: lineNumberAt(startIndex),
        token: chunk.trim().slice(0, 40),
        messageKo: '닫히지 않았거나 잘못된 대괄호([ ]) 지시문이 있습니다.',
        messageEn: 'Unmatched bracket in script direction.',
      })
    }
    const cleanChunk = chunk.replace(/[[\]]/g, '')
    const cues = splitSpeechCues(cleanChunk)
    for (const lines of cues) {
      const cueText = lines.join(' ')
      const chars = cueText.length
      const noSpaces = cueText.replace(/\s+/g, '').length
      // Estimate duration at ~280 Korean chars/min (minimum 1.2s per cue for comfortable senior pacing)
      const duration = Math.max(1.2, (chars / CHARS_PER_MINUTE) * 60)
      const start = currentSeconds
      const end = currentSeconds + duration
      events.push({
        type: 'speech',
        lines,
        text: cueText,
        startSeconds: start,
        endSeconds: end,
        charCount: chars,
      })
      spokenChars += chars
      spokenCharsNoSpaces += noSpaces
      estimatedSpeechSeconds += duration
      currentSeconds = end
    }
  }

  let match: RegExpExecArray | null
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > cursor) {
      pushPlainText(text.slice(cursor, match.index), cursor)
    }

    const token = match[0]
    if (token.startsWith('#')) {
      const label = token.replace(/^#{1,6}[ \t]+/, '').trim()
      const marker: MarkerEvent = {
        type: 'marker',
        kind: 'chapter',
        label,
        timestampSeconds: currentSeconds,
        raw: token,
      }
      events.push(marker)
      chapters.push(marker)
    } else if (token.startsWith('[') && token.endsWith(']')) {
      const inside = token.slice(1, -1).trim()
      const pauseMatch = inside.match(/^잠시\s*멈춤\s*(\d+(?:\.\d+)?)\s*초$/)
      const midrollMatch = inside.match(/^MID-ROLL(?=$|[\s:–-])\s*[:–-]?\s*(.*)$/i)
      const chapterMatch = inside.match(/^(?:CHAPTER|장)\s*:\s*(.+)$/i)

      if (pauseMatch) {
        const seconds = Number.parseFloat(pauseMatch[1])
        if (!Number.isFinite(seconds) || seconds > 3600) {
          issues.push({
            line: lineNumberAt(match.index),
            token,
            messageKo: '멈춤 시간은 3600초(1시간) 이하의 숫자여야 합니다.',
            messageEn: 'Individual pause duration cannot exceed 3600 seconds.',
          })
        } else {
          const pauseEvent: PauseEvent = {
            type: 'pause',
            seconds,
            startSeconds: currentSeconds,
            endSeconds: currentSeconds + seconds,
            raw: token,
          }
          events.push(pauseEvent)
          pauseCount += 1
          totalPauseSeconds += seconds
          currentSeconds += seconds
        }
      } else if (midrollMatch) {
        const marker: MarkerEvent = {
          type: 'marker',
          kind: 'midroll',
          label: midrollMatch[1].trim() || `미드롤 광고 #${midrolls.length + 1}`,
          timestampSeconds: currentSeconds,
          raw: token,
        }
        events.push(marker)
        midrolls.push(marker)
      } else if (chapterMatch) {
        const marker: MarkerEvent = {
          type: 'marker',
          kind: 'chapter',
          label: chapterMatch[1].trim(),
          timestampSeconds: currentSeconds,
          raw: token,
        }
        events.push(marker)
        chapters.push(marker)
      } else {
        issues.push({
          line: lineNumberAt(match.index),
          token,
          messageKo: `인식할 수 없는 지시문입니다: ${token}`,
          messageEn: `Unknown or malformed script direction: ${token}`,
        })
      }
    }

    cursor = match.index + token.length
  }

  if (cursor < text.length) {
    pushPlainText(text.slice(cursor), cursor)
  }

  if (!events.some((event) => event.type === 'speech')) {
    issues.push({
      line: 1,
      token: '',
      messageKo: '대본에 최소 한 문장 이상의 낭독 텍스트가 필요합니다.',
      messageEn: 'Narration must contain at least one spoken cue.',
    })
  }

  return {
    events,
    spokenChars,
    spokenCharsNoSpaces,
    rawChars: text.length,
    pauseCount,
    totalPauseSeconds,
    estimatedSpeechSeconds,
    estimatedTotalSeconds: currentSeconds,
    midrolls,
    chapters,
    issues,
  }
}

export function formatTimestamp(totalSeconds: number, forceHours = false): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  if (hours > 0 || forceHours) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`
  }
  return `${mm}:${ss}`
}

export function formatSrtTime(totalSeconds: number): string {
  const totalMs = Math.max(0, Math.round(totalSeconds * 1000))
  const hours = Math.floor(totalMs / 3_600_000)
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000)
  const seconds = Math.floor((totalMs % 60_000) / 1000)
  const ms = totalMs % 1000
  return (
    `${String(hours).padStart(2, '0')}:` +
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')},` +
    `${String(ms).padStart(3, '0')}`
  )
}

export function generateSrtContent(analysis: ScriptAnalysis): string {
  const speechEvents = analysis.events.filter(
    (event): event is SpeechEvent => event.type === 'speech',
  )
  return speechEvents
    .map(
      (cue, index) =>
        `${index + 1}\n${formatSrtTime(cue.startSeconds)} --> ${formatSrtTime(cue.endSeconds)}\n${cue.lines.join('\n')}`,
    )
    .join('\n\n')
}

export function resolveSceneTimeline(
  scenes: StudioScene[],
  totalDurationSeconds: number,
): Array<{ scene: StudioScene; startSeconds: number; endSeconds: number }> {
  if (scenes.length === 0) return []
  const safeTotal = Math.max(totalDurationSeconds, scenes.length * 4)
  const hasExplicit = scenes.every(
    (scene) =>
      typeof scene.start_seconds === 'number' &&
      typeof scene.end_seconds === 'number' &&
      scene.end_seconds > scene.start_seconds,
  )
  if (hasExplicit) {
    return scenes.map((scene) => ({
      scene,
      startSeconds: scene.start_seconds as number,
      endSeconds: scene.end_seconds as number,
    }))
  }
  const slot = safeTotal / scenes.length
  return scenes.map((scene, index) => ({
    scene,
    startSeconds: index * slot,
    endSeconds: (index + 1) * slot,
  }))
}

export function deriveYouTubeChapters(
  analysis: ScriptAnalysis,
  scenes: StudioScene[],
): EpisodeChapter[] {
  if (analysis.chapters.length > 0) {
    const derived = analysis.chapters.map((chapter) => ({
      timestamp_seconds: Math.floor(chapter.timestampSeconds),
      label: chapter.label,
    }))
    if (derived[0].timestamp_seconds > 0) {
      derived.unshift({
        timestamp_seconds: 0,
        label: scenes[0]?.title || '오프닝',
      })
    }
    return derived
  }
  const timeline = resolveSceneTimeline(scenes, analysis.estimatedTotalSeconds)
  return timeline.map(({ scene, startSeconds }, index) => ({
    timestamp_seconds: index === 0 ? 0 : Math.floor(startSeconds),
    label: scene.title || `장면 ${index + 1}`,
  }))
}

export function formatChaptersText(chapters: EpisodeChapter[]): string {
  const needsHours = chapters.some((c) => c.timestamp_seconds >= 3600)
  return chapters
    .map((c) => `${formatTimestamp(c.timestamp_seconds, needsHours)} ${c.label}`)
    .join('\n')
}

export function containsDisallowedAffiliate(text: string): boolean {
  return /쿠팡|coupang/i.test(text)
}
