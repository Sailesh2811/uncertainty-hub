/**
 * Shared pieces for the Integer Programming figures (Bb...) and the
 * BranchBoundLab: the plane the running example is drawn on, the status
 * colours of a branch-and-bound node, and number formatting.
 *
 * Status is shown by fill and outline, never by the error colour: a pruned
 * or infeasible node is a result of the search, not a fault.
 */
export { num } from '../../../lib/optimisation/integer.js'

/** The window every 2D figure of the running example shows. */
export const WINDOW = { x0: 0, x1: 7, y0: 0, y1: 6 }

/** Scales for a plane of width W and height H over the window. */
export function plane(W = 240, H = 210, padL = 24, padR = 10, padT = 10, padB = 22, win = WINDOW) {
  const sx = (x) => padL + ((W - padL - padR) * (x - win.x0)) / (win.x1 - win.x0)
  const sy = (y) => H - padB - ((H - padT - padB) * (y - win.y0)) / (win.y1 - win.y0)
  return { W, H, sx, sy, win, padL, padB }
}

/** How a node of each status is drawn. */
export const STATUS = {
  branched: { label: 'Branched', fill: 'var(--surface-soft)', stroke: 'var(--ch-accent)', dash: '' },
  integer: { label: 'Integer', fill: 'var(--ch-accent)', stroke: 'var(--ch-accent)', dash: '' },
  'integer-worse': { label: 'Integer, not better', fill: 'var(--surface-soft)', stroke: 'var(--ch-accent)', dash: '' },
  pruned: { label: 'Pruned by bound', fill: 'var(--surface-soft)', stroke: 'var(--text-muted)', dash: '3 2' },
  infeasible: { label: 'Infeasible', fill: 'var(--surface-muted)', stroke: 'var(--text-muted)', dash: '1 2' },
}

/** A point as (a, b) with up to 2 decimals and real minus signs. */
export const pt = (p, d = 2) => `(${p.map((v) => {
  const r = Number(v.toFixed(d))
  return `${r < 0 ? '−' : ''}${Math.abs(r)}`
}).join(', ')})`

/** A whole-number cut a · (x, y) ≥ b written the way the chapter writes it, as ≤ with positive coefficients. */
export function cutText({ a, b }) {
  const [p, q] = a.map((v) => -v)
  const term = (c, v) => (c === 1 ? v : `${c}${v}`)
  return `${term(p, 'x')} + ${term(q, 'y')} ≤ ${-b}`
}
