export type KenBurnsMode = 'zoom_in' | 'zoom_out' | 'static'

export type TtsProvider = 'edge' | 'openai' | 'elevenlabs' | 'recorded'

export type AffiliateCta = 'none' | 'iherb'

export interface EpisodeScene {
  id?: string
  title: string
  prompt?: string
  image: string
  ken_burns?: KenBurnsMode
  start_seconds?: number
  end_seconds?: number
}

export interface StudioScene extends EpisodeScene {
  /** Client-only preview image URL (data URL or bundled sample asset); stripped on episode.json export. */
  previewUrl?: string
}

export interface EpisodeAudioConfig {
  tts_provider?: TtsProvider
  voice?: string
  rate?: string
  bgm_path?: string
  bgm_volume_db?: number
}

export interface EpisodeSubtitleConfig {
  font_family?: string
  font_size?: number
  max_lines?: number
  high_contrast?: boolean
}

export interface EpisodeChapter {
  timestamp_seconds: number
  label: string
}

export interface EpisodeMonetization {
  adsense_region?: 'US'
  super_thanks_enabled?: boolean
  affiliate_cta?: AffiliateCta
  iherb_url?: string
}

export interface EpisodeMetadata {
  titles?: {
    A: string
    B: string
  }
  description?: string
  pinned_comment?: string
  chapters?: EpisodeChapter[]
  tags?: string[]
  monetization?: EpisodeMonetization
}

/** Canonical manifest matching shared/schemas/episode.schema.json */
export interface EpisodeManifest {
  schema_version?: '1.0'
  id?: string
  title: string
  narration: string
  scenes: EpisodeScene[]
  audio?: EpisodeAudioConfig
  subtitles?: EpisodeSubtitleConfig
  metadata?: EpisodeMetadata
}

/** Studio working state extending EpisodeManifest with local UI preview URLs */
export interface StudioEpisode extends Omit<EpisodeManifest, 'scenes'> {
  scenes: StudioScene[]
}
