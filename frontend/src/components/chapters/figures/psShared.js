/**
 * Formatting and cached grids for the Phase Space figures (Ps...).
 * Grids are small (31 a side) so the chapter renders quickly in tests.
 */
import { grid, wigner, husimi, makeState } from '../../../lib/sensing/phaseSpace.js'

/** A number with a real minus sign and a fixed number of digits. */
export const fmt = (v, d = 3) => {
  const r = Number(v.toFixed(d))
  return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(d)}`
}

/** Levels kept for each preset: enough for the state, small enough to be quick. */
export const LEVELS = { vacuum: 6, fock1: 6, fock2: 6, coherent: 22, squeezed: 22, cat: 24, thermal: 24 }

const cache = new Map()

/** The Wigner (kind 'W') or Husimi (kind 'Q') grid of a preset, cached by key. */
export function presetGrid(key, kind = 'W', L = 4, n = 31) {
  const id = `${key}|${kind}|${L}|${n}`
  if (!cache.has(id)) {
    const rho = makeState(key, LEVELS[key])
    cache.set(id, grid((x, p) => (kind === 'W' ? wigner(rho, x, p) : husimi(rho, x, p)), L, n))
  }
  return cache.get(id)
}

/** The vacuum's one-standard-deviation circle in W: radius 1/√2. */
export const VACUUM_RADIUS = Math.SQRT1_2
