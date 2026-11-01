/**
 * Shared helpers for the Angular Momentum and Spin figures (Aj...). The
 * chip and slider components are in AjControls.jsx.
 */

export const svgStyle = (rem = 20) => ({ maxWidth: `${rem}rem`, display: 'block', margin: '0 auto', width: '100%' })

/** A number with a real minus sign. */
export const signed = (v, digits = 2) => {
  const r = Number(v.toFixed(digits))
  return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(digits)}`
}

/** An oblique view of a unit vector: x towards the reader, y right, z up. */
export function project([x, y, z], cx, cy, r) {
  return [cx + r * (y - 0.45 * x), cy - r * (z - 0.3 * x)]
}

/** A frequency in hertz, in the unit that keeps three figures. */
export function fmtHz(f) {
  if (f >= 1e9) return `${(f / 1e9).toFixed(2)} GHz`
  if (f >= 1e6) return `${(f / 1e6).toFixed(2)} MHz`
  if (f >= 1e3) return `${(f / 1e3).toFixed(2)} kHz`
  return `${f.toFixed(1)} Hz`
}

/** A time in seconds, in the unit that keeps three figures. */
export function fmtTime(t) {
  if (!Number.isFinite(t)) return '·'
  if (t < 1e-9) return `${(t * 1e12).toFixed(1)} ps`
  if (t < 1e-6) return `${(t * 1e9).toFixed(1)} ns`
  if (t < 1e-3) return `${(t * 1e6).toFixed(1)} µs`
  if (t < 1) return `${(t * 1e3).toFixed(2)} ms`
  return `${t.toFixed(2)} s`
}
