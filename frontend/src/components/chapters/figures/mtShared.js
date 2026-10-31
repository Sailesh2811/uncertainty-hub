/**
 * Number formatting for the Quantum Measurement Theory figures (Mt...) and
 * lab. Powers of ten are written with superscript digits so no caret ever
 * reaches the page.
 */

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/** 1.62e-19 → "1.62 × 10⁻¹⁹". */
export function sci(v, digits = 2) {
  if (!Number.isFinite(v) || v === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(v)))
  const m = v / 10 ** e
  const exp = String(e).split('').map((ch) => SUP[ch]).join('')
  return `${m.toFixed(digits)} × 10${exp}`
}
