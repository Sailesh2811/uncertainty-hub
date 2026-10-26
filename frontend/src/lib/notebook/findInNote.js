// Finding text inside one note.
//
// The browser's own Ctrl+F cannot do this job here, and it is worth being
// precise about why rather than treating an in-app find as a nicety. A note's
// code cells are Monaco editors: Monaco renders only the lines currently in
// view and keeps the rest out of the DOM, so native find walks straight past a
// program the reader is certain they wrote. What a cell last printed is in a
// scrolling pane with the same problem. So on the one surface where this
// notebook keeps its most searchable material, the browser's find quietly
// reports nothing, which is worse than refusing.
//
// This walks the ProseMirror document instead, which holds everything: prose,
// every code cell's source and last output, circuit names, plot data. It is
// pure over the doc so it can be tested without an editor.
//
// Granularity differs by kind, on purpose:
//
//   - prose matches are per occurrence, because a text range can be selected
//     and highlighted exactly where it sits.
//   - an atom node (a code cell, a circuit, a plot) is one match however many
//     times the term appears inside it. The content is behind a node view we
//     cannot put a caret into, so the smallest thing we can point at is the
//     cell, and listing "4 of 37" when 30 of those are one cell would be
//     counting something the reader cannot step through.

/** What each match kind is called in the find bar. */
export const MATCH_LABEL = {
  text: 'text',
  code: 'code',
  output: 'output',
  circuit: 'circuit',
  plot: 'plot',
}

// Atom node types that carry searchable text in their attributes, and how to
// read it. Order inside each entry decides which kind is reported when a term
// is in both the source and its output.
const ATOM_FIELDS = {
  runnableCode: [
    ['code', (attrs) => attrs.code],
    ['output', (attrs) => attrs.lastResult?.output],
  ],
  circuitNode: [['circuit', (attrs) => attrs.name]],
  dataPlot: [['plot', (attrs) => [attrs.title, attrs.xLabel, attrs.yLabel, attrs.data].filter(Boolean).join(' ')]],
}

/**
 * Every match for `query` in `doc`, in document order.
 *
 * Each entry is `{ from, to, kind, node }`: `from`/`to` are document positions
 * for the selection, and `node` is true when the match is a whole atom node,
 * which the caller selects as a node rather than as a text range.
 */
export function findMatches(doc, query) {
  const q = (query || '').trim().toLowerCase()
  const matches = []
  if (!doc || q.length === 0) return matches

  doc.descendants((node, pos) => {
    if (node.isText) {
      const hay = (node.text || '').toLowerCase()
      let at = hay.indexOf(q)
      while (at !== -1) {
        matches.push({ from: pos + at, to: pos + at + q.length, kind: 'text', node: false })
        at = hay.indexOf(q, at + q.length)
      }
      return false
    }

    const fields = ATOM_FIELDS[node.type?.name]
    if (!fields) return true // a container: keep walking into it

    for (const [kind, read] of fields) {
      const value = String(read(node.attrs || {}) || '').toLowerCase()
      if (!value.includes(q)) continue
      matches.push({ from: pos, to: pos + node.nodeSize, kind, node: true })
      break // one match per cell, whichever field hit first
    }
    return false // an atom: nothing inside it is a document position
  })

  return matches
}

/**
 * Step through matches, wrapping at both ends.
 *
 * Wrapping is what makes a find bar usable without a "search from top" button:
 * pressing next at the last hit is a request for the first one, not a request
 * to stop.
 */
export function stepIndex(current, total, delta) {
  if (total <= 0) return 0
  return ((current + delta) % total + total) % total
}

/** "3 of 12", or what to say when there is nothing to count. */
export function describeMatches(index, total, query) {
  if (!query.trim()) return ''
  if (total === 0) return 'No matches'
  return `${index + 1} of ${total}`
}
