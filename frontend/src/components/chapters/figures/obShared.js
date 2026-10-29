/**
 * Small helpers shared by the Optical Bench figures (Ob...) and its lab.
 */

/** A polarisation description as a short phrase. */
export function describeText(p) {
  if (p.kind === 'none') return 'no light'
  if (p.kind === 'linear') return `linear at ${p.angle.toFixed(0)}°`
  if (p.kind === 'circular') return 'circular'
  return `elliptical, s3 = ${p.s3.toFixed(2)}`
}

/** A number with a real minus sign. */
export const num = (v, d = 3) => {
  if (v == null || !Number.isFinite(v)) return '·'
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}
