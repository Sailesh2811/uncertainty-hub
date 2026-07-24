// Small pure helpers shared across notebook navigation/organization features.

// Headings across all text blocks → a flat outline. Each entry knows which
// block it lives in so the UI can scroll to it.
export function extractOutline(note) {
  const out = []
  for (const block of note?.content || []) {
    if (block.type !== 'text' || !block.markdown) continue
    for (const rawLine of block.markdown.split('\n')) {
      const m = rawLine.match(/^(#{1,3})\s+(.+)$/)
      if (!m) continue
      const text = m[2]
        .replace(/[*_`~]/g, '')
        .replace(/\[\[([^\]]+)\]\]/g, '$1')
        .replace(/\$[^$]+\$/g, '')
        .trim()
      if (text) out.push({ level: m[1].length, text, blockId: block.id })
    }
  }
  return out
}

// Deterministic tag colour: same tag → same hue, every session. Returns inline
// style props tuned for the dark theme.
export function tagColor(tag) {
  let hash = 0
  for (let i = 0; i < tag.length; i += 1) hash = (hash * 31 + tag.charCodeAt(i)) | 0
  const hue = Math.abs(hash) % 360
  return {
    color: `hsl(${hue} 70% 74%)`,
    background: `hsl(${hue} 60% 50% / 0.14)`,
    borderColor: `hsl(${hue} 60% 55% / 0.4)`,
  }
}
