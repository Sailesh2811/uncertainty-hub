/**
 * Shared drawing helpers for the Differential Equations figures (De...).
 * The Axes component is in DeAxes.jsx.
 * A plot is a box with linear scales; `path` turns samples into an SVG path.
 */

export const svgStyle = (rem = 22) => ({ maxWidth: `${rem}rem`, display: 'block', margin: '0 auto', width: '100%' })

/** Linear scales for a plot box. */
export function scales({ W, H, padL = 30, padR = 10, padT = 10, padB = 24, x0, x1, y0, y1 }) {
  const sx = (x) => padL + ((W - padL - padR) * (x - x0)) / (x1 - x0)
  const sy = (y) => H - padB - ((H - padT - padB) * (y - y0)) / (y1 - y0)
  return { sx, sy, left: padL, right: W - padR, top: padT, bottom: H - padB }
}

/** Sample f on [a, b] at n + 1 points and return an SVG path, clipped to [lo, hi]. */
export function path(f, a, b, sx, sy, n = 200, lo = -Infinity, hi = Infinity) {
  let d = ''
  for (let i = 0; i <= n; i += 1) {
    const x = a + ((b - a) * i) / n
    const y = Math.min(hi, Math.max(lo, f(x)))
    d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`
  }
  return d
}

/** A minus sign that is a real minus, for tick labels. */
export const signed = (v, digits = 0) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`
