import { STATES, poincare } from '../../../lib/qcomm/polarisation.js'

/**
 * Plain helpers shared by the Polarisation Optics and Detectors figures
 * (Po...) and PolarisationQubitLab: the oblique view of the Poincaré sphere,
 * with S1 (H/V) to the right, S3 (R/L) up and S2 (D/A) toward the reader,
 * and number formatting. No JSX.
 */

/** Screen position of a Poincaré point [S1, S2, S3]. */
export function project([s1, s2, s3], cx, cy, r) {
  return [cx + r * (s1 - 0.42 * s2), cy - r * (s3 - 0.32 * s2)]
}

/** A named state's Poincaré point. */
export const pointOf = (key) => poincare(STATES[key])

/** "(0.87, 0.00, 0.50)" with real minus signs. */
export function triple(v, d = 2) {
  const f = (x) => {
    const r = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x
    return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(d)}`
  }
  return `(${v.map(f).join(', ')})`
}
