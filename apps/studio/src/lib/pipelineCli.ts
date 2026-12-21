/**
 * Copy-ready local CLI for the Python pipeline.
 * Image paths in episode.json are resolved relative to the manifest folder,
 * so scene generation must write next to the exported JSON (not a separate --output-dir).
 */
export function buildPipelineCliCommand(episodeSlug: string): string {
  const slug = episodeSlug.trim() || 'episode'
  return [
    '# Run from the repository root after saving the exported episode JSON.',
    '# 1. Generate 16:9 scene PNGs next to the manifest (images/scene-XX.png).',
    `python -m pipeline.images ${slug}.json --provider placeholder`,
    '',
    '# 2. Render 1080p MP4 + senior-readable SRT/ASS + chapters.txt',
    `python -m pipeline render --input ${slug}.json --output build/${slug}/out`,
  ].join('\n')
}
