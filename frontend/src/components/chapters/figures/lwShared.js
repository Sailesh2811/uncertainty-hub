/**
 * Shared pieces for the Lattice-Based Cryptography figures (Lw...) and the
 * LatticeLab: the plane the 2D lattices are drawn on, the basis choices, and
 * number formatting with real minus signs.
 */
import { GOOD_BASIS, BAD_BASIS } from '../../../lib/pqc/lattice.js'

export const BASES = { good: GOOD_BASIS, bad: BAD_BASIS }
export const BASIS_OPTIONS = [
  { value: 'good', label: 'Good basis' },
  { value: 'bad', label: 'Bad basis' },
]

/** Chip options for the noise-budget and signature figures and the lab. */
export const Q_OPTIONS = [{ value: 3329, label: 'q = 3329' }, { value: 257, label: 'q = 257' }, { value: 97, label: 'q = 97' }]
export const K_OPTIONS = [{ value: 2, label: 'k = 2' }, { value: 3, label: 'k = 3' }]
export const ETA_OPTIONS = [{ value: 2, label: 'η = 2' }, { value: 3, label: 'η = 3' }]
export const COUNT_OPTIONS = [{ value: 1000, label: '1,000' }, { value: 5000, label: '5,000' }, { value: 20000, label: '20,000' }]
export const REJECT_OPTIONS = [{ value: false, label: 'No rejection' }, { value: true, label: 'Rejection' }]

/** The window every 2D lattice figure shows: x from −2 to 24, y from −2 to 20. */
export const WINDOW = { x0: -2, x1: 24, y0: -2, y1: 20 }

/** Scales for a square-ish plane of width W and height H over the window. */
export function plane(W = 260, H = 226, pad = 14, win = WINDOW) {
  const sx = (x) => pad + ((W - 2 * pad) * (x - win.x0)) / (win.x1 - win.x0)
  const sy = (y) => H - pad - ((H - 2 * pad) * (y - win.y0)) / (win.y1 - win.y0)
  const inside = ([x, y]) => x >= win.x0 && x <= win.x1 && y >= win.y0 && y <= win.y1
  return { W, H, sx, sy, inside, win }
}

/** A number with a real minus sign and fixed decimals. */
export const num = (v, d = 2) => `${v < -0.5 * 10 ** -d ? '−' : ''}${Math.abs(v).toFixed(d)}`

/** An integer vector as (a, b) with real minus signs. */
export const vec = (v, d = 0) => `(${v.map((x) => num(x, d)).join(', ')})`
