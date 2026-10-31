/**
 * Formatting helpers shared by the Material Growth figures (Gr...) and
 * GrowthLab. Plain JS, no JSX.
 */
import { num } from './nlShared.js'

/** Three significant figures, no exponent, with a real minus sign. */
export function sig3(v) {
  if (v === 0) return '0'
  const d = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v)) + 1e-12))
  return num(v, d)
}

/** A length in metres, in the unit that reads best. */
export function length(m) {
  if (m < 1e-6) return `${sig3(m * 1e9)} nm`
  if (m < 1e-3) return `${sig3(m * 1e6)} µm`
  if (m < 1) return `${sig3(m * 1e3)} mm`
  if (m < 1e3) return `${sig3(m)} m`
  return `${sig3(m * 1e-3)} km`
}

/** A time in seconds, in the unit that reads best. */
export function duration(s) {
  if (s < 1e-6) return `${sig3(s * 1e9)} ns`
  if (s < 1e-3) return `${sig3(s * 1e6)} µs`
  if (s < 1) return `${sig3(s * 1e3)} ms`
  if (s < 3600) return `${sig3(s)} s`
  return `${sig3(s / 3600)} h`
}

/** A pressure in Pa as a power of ten when it is one, else three figures. */
export function pressure(p) {
  const e = Math.log10(p)
  if (Math.abs(e - Math.round(e)) < 1e-9) {
    const r = Math.round(e)
    if (r === 0) return '1 Pa'
    const sup = String(r).split('').map((c) => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }[c])).join('')
    return `10${sup} Pa`
  }
  return `${sig3(p)} Pa`
}

/** A small seeded generator, so a scatter is the same on every render. */
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
