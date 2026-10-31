/**
 * Shared helpers for the Quantum Neural Networks figures (Qn*.jsx) and the
 * QNN lab: number formatting with a real minus sign, a linear-x log-y scale,
 * and the grid a decision map is drawn on.
 */

/** A fixed-point number with a real minus sign. */
export function fmt(v, d = 3) {
  if (v == null || !Number.isFinite(v)) return '·'
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}

/** An accuracy as a fraction with three places. */
export const acc = (a) => a.toFixed(3)

/** Linear x, log10 y, for the trainability plot. */
export function linLog({ W, H, padL = 34, padR = 10, padT = 10, padB = 26, x0, x1, y0, y1 }) {
  const ly0 = Math.log10(y0)
  const ly1 = Math.log10(y1)
  const sx = (x) => padL + ((W - padL - padR) * (x - x0)) / (x1 - x0)
  const sy = (y) => H - padB - ((H - padT - padB) * (Math.log10(y) - ly0)) / (ly1 - ly0)
  return { sx, sy, left: padL, right: W - padR, top: padT, bottom: H - padB }
}

/** Cell centres of a G × G grid over [−1, 1]², for a decision map. */
export function grid(G) {
  const out = []
  for (let i = 0; i < G; i += 1) {
    for (let j = 0; j < G; j += 1) out.push([-1 + (2 * j + 1) / G, 1 - (2 * i + 1) / G])
  }
  return out
}
