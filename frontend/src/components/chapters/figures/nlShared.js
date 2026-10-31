/**
 * Formatting and small drawing helpers shared by the Nonlinear Optimisation
 * figures (Nl...) and DescentLab. Plain JS, no JSX.
 */

/** A number with a real minus sign and fixed digits. */
export const num = (v, d = 2) => {
  const r = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v
  return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(d)}`
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/** A small or large number as "2.65 × 10⁻⁶", with Unicode superscripts. */
export function sci(v, d = 2) {
  if (v === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(v)))
  // Three significant figures (for d = 2) without an exponent from 0.1 to 9999.
  if (e >= -1 && e <= 3) return num(v, e < 0 ? d - e : Math.max(0, d - e))
  const m = v / 10 ** e
  return `${num(m, d)} × 10${String(e).split('').map((c) => SUP[c]).join('')}`
}

/** A whole number with thousands separators. */
export const whole = (v) => Math.round(v).toLocaleString('en-US')

/** A point as (x, y). */
export const pt = (p, d = 2) => `(${num(p[0], d)}, ${num(p[1], d)})`

export const METHOD_NAMES = {
  gd: 'Gradient descent, step 1/L',
  line: 'Gradient descent with line search',
  momentum: 'Heavy-ball momentum',
  newton: 'Newton',
}

export const METHOD_SHORT = { gd: 'Gradient', line: 'Line search', momentum: 'Momentum', newton: 'Newton' }

/** The SVG path of an iterate path, clipped to a plot box. */
export function iteratePath(points, sx, sy, max = 400) {
  return points.slice(0, max).map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join('')
}
