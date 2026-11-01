/**
 * Formatting and drawing helpers shared by the Phonons figures (Ph...) and
 * PhononLab. Plain JS, no JSX.
 */

/** A number with a real minus sign and fixed digits. */
export const num = (v, d = 3) => {
  const r = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v
  return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(d)}`
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/** A number as "6.2 × 10⁻⁶", with Unicode superscripts, plain from 0.01 to 9999. */
export function sci(v, d = 1) {
  if (v === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(v)))
  if (e >= -2 && e <= 3) return num(v, Math.max(0, d + 1 - e))
  const m = v / 10 ** e
  return `${num(m, d)} × 10${String(e).split('').map((c) => SUP[c]).join('')}`
}

/** k as a multiple of π/a, e.g. "0.50π/a". */
export const kLabel = (k, a = 1) => `${num(k / (Math.PI / a), 2)}π/a`

/** Sample f on [x0, x1] into an SVG path. */
export function curve(f, x0, x1, sx, sy, n = 160) {
  let d = ''
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n
    d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(f(x)).toFixed(1)}`
  }
  return d
}

/** |v/u| and the phase of atom 2 relative to atom 1, or which sublattice is still. */
export function relativeMotion(mode) {
  const um = Math.hypot(...mode.u)
  const vm = Math.hypot(...mode.v)
  if (um < 1e-9) return { still: 1 }
  if (vm < 1e-9) return { still: 2 }
  const deg = Math.round((Math.atan2(mode.v[1], mode.v[0]) * 180) / Math.PI)
  return { size: vm / um, deg: Math.abs(deg) === 180 ? 180 : deg }
}

/** The relative motion of a diatomic mode in words. */
export function relativeText(mode) {
  const r = relativeMotion(mode)
  if (r.still) return `atom ${r.still} at rest`
  return `${num(r.size, 2)} times as far, ${r.deg}° apart`
}
