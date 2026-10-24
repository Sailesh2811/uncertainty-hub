// Why a note matched a search.
//
// `searchNotes` matches against the whole note: title, folder, tags, prose,
// code, the output a code cell last printed, circuit names, plot data. The
// dashboard card then showed the first line of the first text block, whatever
// the query was. So searching "statevector" returned four notes and showed
// four opening lines with the word in none of them, and the reader had to open
// each one to find out which was the one they meant. The match was real and
// invisible, which reads as a broken search.
//
// This finds the matching passage and says where it came from. Two rules:
//
//   - A match in something already on the card (the title, a tag, the folder)
//     returns null. The card highlights those in place, and an excerpt
//     repeating the title under the title is noise, not an answer.
//   - The window is centred on the match and cut at word boundaries, so the
//     term is visible rather than one character before the ellipsis.

const DEFAULT_RADIUS = 48
const MAX_LENGTH = 180

// Shown as "in code", "in output" and so on. A block kind the reader would not
// recognise from the card's own badges is not worth naming.
const WHERE_LABEL = {
  text: 'in the text',
  code: 'in code',
  output: 'in output',
  circuit: 'in a circuit',
  plot: 'in a plot',
}

export function whereLabel(where) {
  return WHERE_LABEL[where] || ''
}

function terms(query) {
  return (query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
}

/** Light markdown flattening, matching the dashboard's own snippet cleanup. */
function flattenMarkdown(md) {
  return (md || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The earliest position any term appears at, or -1. */
function firstHit(haystack, list) {
  let at = -1
  for (const t of list) {
    const i = haystack.indexOf(t)
    if (i >= 0 && (at === -1 || i < at)) at = i
  }
  return at
}

/**
 * A window of `text` around position `at`, cut at word boundaries and marked
 * with an ellipsis on whichever side was cut.
 */
export function windowAround(text, at, hitLength, radius = DEFAULT_RADIUS) {
  if (text.length <= MAX_LENGTH) return text

  let start = Math.max(0, at - radius)
  let end = Math.min(text.length, at + hitLength + radius)

  // Do not cut a word in half: step out to the nearest space. Only outward, so
  // the match itself can never be trimmed away by this.
  if (start > 0) {
    const space = text.lastIndexOf(' ', start)
    start = space === -1 ? start : space + 1
  }
  if (end < text.length) {
    const space = text.indexOf(' ', end)
    end = space === -1 ? text.length : space
  }

  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`
}

/**
 * The passage of `note` that matched `query`, as `{ text, where }`.
 *
 * Returns null when there is nothing worth showing: no query, no match, or a
 * match only in the fields the card already draws.
 */
export function matchExcerpt(note, query) {
  const list = terms(query)
  if (!note || list.length === 0) return null

  // Already on the card. Searching a tag should not fill the snippet line with
  // the tag the reader can see two rows down.
  const onCard = [note.title, note.folder, ...(note.tags || [])].join(' ').toLowerCase()
  const coveredByCard = list.every((t) => onCard.includes(t))
  if (coveredByCard) return null

  for (const block of note.content || []) {
    // Each candidate is the readable form of one field, paired with the label
    // the card will print beside it.
    const candidates = []
    if (block.type === 'text') {
      candidates.push(['text', flattenMarkdown(block.markdown)])
    } else if (block.type === 'code') {
      candidates.push(['code', (block.code || '').replace(/\s+/g, ' ').trim()])
      candidates.push(['output', (block.lastResult?.output || '').replace(/\s+/g, ' ').trim()])
    } else if (block.type === 'circuit') {
      candidates.push(['circuit', block.name || ''])
    } else if (block.type === 'plot') {
      candidates.push(['plot', [block.title, block.xLabel, block.yLabel, block.data].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()])
    }

    for (const [where, text] of candidates) {
      if (!text) continue
      const at = firstHit(text.toLowerCase(), list)
      if (at === -1) continue
      const hit = list.find((t) => text.toLowerCase().indexOf(t) === at) || ''
      return { text: windowAround(text, at, hit.length), where }
    }
  }

  return null
}
