// A line diff between two versions of a note, for "Compare with current" in
// the history panel. Restoring a version replaces what is on screen, so the
// reader should be able to see what would change before deciding.
//
// Plain longest-common-subsequence over lines: notes are short enough that the
// quadratic table is a few milliseconds, and a library would be a dependency
// for one panel. Past MAX_LINES on either side the diff refuses rather than
// freezing the tab, and the panel says so.

export const MAX_LINES = 2500

/** A note's blocks as the lines a reader would recognise. */
export function noteToLines(content) {
  const out = []
  for (const block of content || []) {
    if (block.type === 'text') out.push(...String(block.markdown || '').split('\n'))
    else if (block.type === 'code') out.push(`\`\`\`${block.framework || 'python'}`, ...String(block.code || '').split('\n'), '```')
    else if (block.type === 'circuit') out.push(`[Circuit${block.name ? `: ${block.name}` : ''}]`)
    else if (block.type === 'plot') out.push(`[Plot${block.title ? `: ${block.title}` : ''}]`, ...String(block.data || '').split('\n'))
    else if (block.type === 'sketch') out.push('[Sketch]')
  }
  return out
}

/**
 * Lines of `before` and `after` as a sequence of { type, text }, where type is
 * 'same', 'del' (only in before) or 'add' (only in after). Null when either
 * side is too long to compare.
 */
export function diffLines(before, after) {
  const a = before || []
  const b = after || []
  if (a.length > MAX_LINES || b.length > MAX_LINES) return null
  const n = a.length
  const m = b.length
  // lcs[i][j] = LCS length of a[i:] and b[j:], one flat row-major table.
  const w = m + 1
  const lcs = new Int32Array((n + 1) * w)
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i * w + j] = a[i] === b[j] ? lcs[(i + 1) * w + j + 1] + 1 : Math.max(lcs[(i + 1) * w + j], lcs[i * w + j + 1])
    }
  }
  const out = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ type: 'same', text: a[i] }); i++; j++ }
    else if (lcs[(i + 1) * w + j] >= lcs[i * w + j + 1]) { out.push({ type: 'del', text: a[i] }); i++ }
    else { out.push({ type: 'add', text: b[j] }); j++ }
  }
  while (i < n) out.push({ type: 'del', text: a[i++] })
  while (j < m) out.push({ type: 'add', text: b[j++] })
  return out
}

/** Counts for the summary line. */
export function diffStats(diff) {
  let added = 0
  let removed = 0
  for (const d of diff || []) {
    if (d.type === 'add') added++
    else if (d.type === 'del') removed++
  }
  return { added, removed }
}

/**
 * Collapse long unchanged runs to a few lines of context either side, so a
 * one-line change in a long note does not scroll for pages.
 */
export function withContext(diff, context = 2) {
  if (!diff) return diff
  const keep = new Array(diff.length).fill(false)
  diff.forEach((d, k) => {
    if (d.type === 'same') return
    for (let x = Math.max(0, k - context); x <= Math.min(diff.length - 1, k + context); x++) keep[x] = true
  })
  const out = []
  let skipped = 0
  diff.forEach((d, k) => {
    if (keep[k]) {
      if (skipped) { out.push({ type: 'skip', count: skipped }); skipped = 0 }
      out.push(d)
    } else {
      skipped++
    }
  })
  if (skipped) out.push({ type: 'skip', count: skipped })
  return out
}
