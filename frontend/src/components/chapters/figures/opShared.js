/** Number formatting shared by the Potentials in One Dimension figures (Op...) and its lab. */

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'

/**
 * 0.909 prints as 0.909, 0.02355 as 0.0236, and 1.419e-4 as "1.42 × 10⁻⁴"
 * (Unicode superscripts, so no caret reaches the page).
 */
export function sci(v) {
  if (!Number.isFinite(v)) return '·'
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 0.1) return v.toFixed(3)
  if (a >= 0.001) return v.toPrecision(3)
  const [m, e] = v.toExponential(2).split('e')
  const exp = Number(e)
  return `${m} × 10${exp < 0 ? '⁻' : ''}${[...String(Math.abs(exp))].map((c) => SUP[c]).join('')}`
}
