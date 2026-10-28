/**
 * Log axes shared by the Sensors in the Field figures. Plain JS, no JSX.
 * logScale(lo, hi, a, b) maps a value in [lo, hi] (log spaced) onto [a, b].
 */
export const logScale = (lo, hi, a, b) => (v) => {
  const t = (Math.log10(Math.max(v, 1e-300)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))
  return a + (b - a) * t
}

/** Integer decades between lo and hi, inclusive. */
export const decades = (lo, hi) => {
  const out = []
  for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e += 1) out.push(e)
  return out
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
/** "10⁻⁶" for a decade label. */
export const tenTo = (e) => `10${String(e).split('').map((c) => SUP[c]).join('')}`

/** An SVG path through points, skipping non-finite ones. */
export const pathOf = (pts) => pts
  .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
  .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`)
  .join(' ')

/** n log-spaced values between lo and hi. */
export const logSpace = (lo, hi, n) => Array.from({ length: n }, (_, i) => lo * (hi / lo) ** (i / (n - 1)))
