import Ajv2020 from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import episodeSchema from '@shared/schemas/episode.schema.json'
import type { EpisodeManifest, StudioEpisode } from '../types/episode'
import { containsDisallowedAffiliate } from './scriptParser'

const ajv = new Ajv2020({ allErrors: true, strict: false })
addFormats(ajv)

const validateManifestSchema = ajv.compile(episodeSchema)

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

/** Strips client-only fields (like previewUrl) and produces a clean canonical manifest. */
export function toCanonicalManifest(episode: StudioEpisode): EpisodeManifest {
  const scenes = episode.scenes.map((scene) => {
    const clean: EpisodeManifest['scenes'][number] = {
      title: scene.title.trim(),
      image: scene.image.trim(),
    }
    if (scene.id?.trim()) clean.id = scene.id.trim()
    if (scene.prompt?.trim()) clean.prompt = scene.prompt.trim()
    if (scene.ken_burns) clean.ken_burns = scene.ken_burns
    if (
      typeof scene.start_seconds === 'number' &&
      Number.isFinite(scene.start_seconds) &&
      typeof scene.end_seconds === 'number' &&
      Number.isFinite(scene.end_seconds)
    ) {
      clean.start_seconds = scene.start_seconds
      clean.end_seconds = scene.end_seconds
    }
    return clean
  })

  const manifest: EpisodeManifest = {
    schema_version: '1.0',
    title: episode.title.trim(),
    narration: episode.narration,
    scenes,
  }

  if (episode.id?.trim()) {
    manifest.id = episode.id.trim()
  }

  if (episode.audio) {
    const audio: NonNullable<EpisodeManifest['audio']> = {}
    if (episode.audio.tts_provider) audio.tts_provider = episode.audio.tts_provider
    if (episode.audio.voice?.trim()) audio.voice = episode.audio.voice.trim()
    if (episode.audio.rate?.trim()) audio.rate = episode.audio.rate.trim()
    if (episode.audio.bgm_path?.trim()) audio.bgm_path = episode.audio.bgm_path.trim()
    if (typeof episode.audio.bgm_volume_db === 'number') {
      audio.bgm_volume_db = episode.audio.bgm_volume_db
    }
    if (Object.keys(audio).length > 0) manifest.audio = audio
  }

  if (episode.subtitles) {
    manifest.subtitles = { ...episode.subtitles }
  }

  if (episode.metadata) {
    const metadata: NonNullable<EpisodeManifest['metadata']> = {}
    if (episode.metadata.titles?.A?.trim() && episode.metadata.titles?.B?.trim()) {
      metadata.titles = {
        A: episode.metadata.titles.A.trim(),
        B: episode.metadata.titles.B.trim(),
      }
    }
    if (episode.metadata.description !== undefined) {
      metadata.description = episode.metadata.description
    }
    if (episode.metadata.pinned_comment !== undefined) {
      metadata.pinned_comment = episode.metadata.pinned_comment
    }
    if (episode.metadata.chapters && episode.metadata.chapters.length > 0) {
      metadata.chapters = episode.metadata.chapters
    }
    if (episode.metadata.tags && episode.metadata.tags.length > 0) {
      metadata.tags = episode.metadata.tags.filter((t) => t.trim().length > 0)
    }
    if (episode.metadata.monetization) {
      const m = episode.metadata.monetization
      metadata.monetization = {
        adsense_region: 'US',
        super_thanks_enabled: m.super_thanks_enabled ?? true,
        affiliate_cta: m.affiliate_cta ?? 'none',
        ...(m.affiliate_cta === 'iherb' && m.iherb_url?.trim()
          ? { iherb_url: m.iherb_url.trim() }
          : {}),
      }
    }
    if (Object.keys(metadata).length > 0) manifest.metadata = metadata
  }

  return manifest
}

export function validateEpisodeManifest(manifest: unknown): ValidationResult {
  const validSchema = validateManifestSchema(manifest)
  const errors: string[] = []
  const warnings: string[] = []

  if (!validSchema && validateManifestSchema.errors) {
    for (const err of validateManifestSchema.errors) {
      const path = err.instancePath || '/'
      errors.push(`${path}: ${err.message ?? 'Invalid value'}`)
    }
  }

  if (manifest && typeof manifest === 'object') {
    const obj = manifest as EpisodeManifest

    // Semantic scene timestamp consistency check (matches pipeline/episode.py frame_plan)
    if (Array.isArray(obj.scenes) && obj.scenes.length > 0) {
      const hasAnyTime = obj.scenes.some(
        (s) => s.start_seconds !== undefined || s.end_seconds !== undefined,
      )
      const hasAllTimes = obj.scenes.every(
        (s) =>
          typeof s.start_seconds === 'number' && typeof s.end_seconds === 'number',
      )
      if (hasAnyTime && !hasAllTimes) {
        errors.push(
          '/scenes: Provide start_seconds and end_seconds on every scene, or omit them on all scenes to auto-fit.',
        )
      } else if (hasAllTimes) {
        if ((obj.scenes[0].start_seconds ?? 0) !== 0) {
          errors.push('/scenes/0/start_seconds: Explicit scene timeline must start at 0.')
        }
        for (let i = 0; i < obj.scenes.length; i++) {
          const s = obj.scenes[i]
          if ((s.end_seconds as number) <= (s.start_seconds as number)) {
            errors.push(`/scenes/${i}: end_seconds must be greater than start_seconds.`)
          }
          if (i > 0 && s.start_seconds !== obj.scenes[i - 1].end_seconds) {
            errors.push(
              `/scenes/${i}/start_seconds: Explicit scene timestamps must be contiguous with scene ${i}.`,
            )
          }
        }
      }

      if (obj.scenes.length < 8 || obj.scenes.length > 12) {
        warnings.push(
          `현재 장면 수 ${obj.scenes.length}개 (롱폼 권장: 8–12개 장면 / Recommended: 8–12 scenes).`,
        )
      }
    }

    // Monetization policy check: U.S. AdSense only, no Coupang Partners
    const metaText = [
      obj.metadata?.description ?? '',
      obj.metadata?.pinned_comment ?? '',
      obj.metadata?.titles?.A ?? '',
      obj.metadata?.titles?.B ?? '',
    ].join('\n')
    if (containsDisallowedAffiliate(metaText)) {
      errors.push(
        '/metadata: Coupang Partners (쿠팡 파트너스) links or references are not allowed under U.S. AdSense monetization policy.',
      )
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}
