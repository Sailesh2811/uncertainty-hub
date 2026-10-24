// Running a notebook code cell, in one place.
//
// The single-cell Run button and "Run all code" both go through runCell, so
// the two can never disagree about what a run records. Three rules live here:
//
//   1. A run that never started (out of runs, offline, session expired) is
//      not a result. It returns { failed, message } and the caller must leave
//      the cell's lastResult alone: writing our sentence over the last good
//      output deleted the result a learner was writing up.
//   2. A result remembers which code produced it (codeHash), so a cell whose
//      code changed since can say its output is out of date.
//   3. Plots leave the note. Each PNG is uploaded to the notebook's asset
//      bucket and stored as { url }; base64 stays only when the upload fails,
//      so a note is never left without its plot.

import { executeCode } from '../executeCode.js'
import { uploadBase64Png } from './assets.js'

// FNV-1a, 32 bit, as 8 hex chars. Not security: a change detector for code.
export function codeHash(code) {
  let h = 0x811c9dc5
  const s = String(code ?? '')
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/** True when the result was produced by different code than the cell holds. */
export function isStale(lastResult, code) {
  return Boolean(lastResult?.codeHash) && lastResult.codeHash !== codeHash(code)
}

/** An <img> src for a stored plot: a { url } object or legacy base64. */
export function imageSrc(img) {
  if (img && typeof img === 'object') return img.url || ''
  if (typeof img !== 'string') return ''
  if (/^(https?:|data:)/.test(img)) return img
  return `data:image/png;base64,${img}`
}

/**
 * The program a cell actually sends. With `withAbove`, the code of every cell
 * above it runs first, in order, so a later cell can use their variables.
 * Each run is still a fresh interpreter: this is concatenation, not a kernel.
 */
export function programFor(code, { withAbove = false, above = [] } = {}) {
  if (!withAbove || above.length === 0) return code
  return [...above, code].join('\n\n')
}

// The code of every runnable cell before position `pos`, in document order.
// Shared with "Run all code", which walks the same nodes.
export function codeCellsBefore(doc, pos) {
  const out = []
  doc.descendants((n, p) => {
    if (p >= pos) return false
    if (n.type.name === 'runnableCode') out.push(n.attrs.code || '')
    return n.type.name !== 'runnableCode'
  })
  return out
}

/**
 * Run one cell. Resolves to either
 *   { failed: true, message, status }  the run did not happen; keep lastResult
 *   { lastResult }                     what to store on the cell
 */
export async function runCell(code, { withAbove = false, above = [], noteId = null, upload = uploadBase64Png } = {}) {
  const program = programFor(code, { withAbove, above })
  const result = await executeCode(program, { surface: 'notebook' })
  if (result.failed) return { failed: true, message: result.stderr, status: result.status ?? null }

  const images = []
  for (const b64 of result.images || []) {
    try {
      images.push({ url: await upload(b64, noteId) })
    } catch {
      images.push(b64)
    }
  }

  return {
    lastResult: {
      status: result.ok ? 'ok' : 'error',
      output: result.stdout,
      error: result.stderr,
      images,
      counts: result.counts || [],
      durationMs: result.durationMs,
      runAt: Date.now(),
      codeHash: codeHash(code),
      withAbove: Boolean(withAbove && above.length),
    },
  }
}
