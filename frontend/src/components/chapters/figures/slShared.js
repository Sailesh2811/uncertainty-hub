/**
 * Number formatting shared by the States of Light figures (Sl...).
 */

/** A number with a real minus sign, or '·' when there is none. */
export function fmt(v, d = 2) {
  if (v == null || !Number.isFinite(v)) return '·'
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}

/** Plain-text name of a state for an aria label. */
export const STATE_NAMES = { vacuum: 'vacuum', coherent: 'coherent', fock: 'Fock', thermal: 'thermal', squeezed: 'squeezed vacuum' }
