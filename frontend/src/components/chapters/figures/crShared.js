/**
 * Formatting shared by the Crystal Structure figures (Cr...) and CrystalLab.
 */

/** A number with a real minus sign and fixed digits. */
export const fix = (v, d = 2) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`

/** Angle between two 2D vectors in degrees. */
export function angleBetween(u, v) {
  const c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI
}

/** The 2D lattice options, as chips. */
export const LATTICE_OPTIONS = [
  { value: 'square', label: 'Square' },
  { value: 'rectangular', label: 'Rectangular' },
  { value: 'centred', label: 'Centred rectangular' },
  { value: 'hexagonal', label: 'Hexagonal' },
  { value: 'oblique', label: 'Oblique' },
]

export const STRUCTURE_OPTIONS = [
  { value: 'sc', label: 'Simple cubic' },
  { value: 'bcc', label: 'BCC' },
  { value: 'fcc', label: 'FCC' },
  { value: 'diamond', label: 'Diamond' },
]

/** The defaults every 2D lattice figure uses, so the numbers agree across figures. */
export const LATTICE_DEFAULTS = { a: 1, ratio: 1.5, gamma: 70 }
