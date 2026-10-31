/**
 * Axis scales and the SVG style shared by the Statistics and Noise figures
 * (Sn*.jsx) and NoiseLab. Kept apart from snShared.jsx, which exports only
 * components.
 */

export const svgStyle = (rem = 22) => ({ maxWidth: `${rem}rem`, display: 'block', margin: '0 auto', width: '100%' })

/** A linear map from [d0, d1] to [r0, r1]. */
export const lin = (d0, d1, r0, r1) => (v) => r0 + ((r1 - r0) * (v - d0)) / (d1 - d0)

/** A log10 map from [d0, d1] to [r0, r1]. */
export const logScale = (d0, d1, r0, r1) => {
  const a = Math.log10(d0)
  const b = Math.log10(d1)
  return (v) => r0 + ((r1 - r0) * (Math.log10(v) - a)) / (b - a)
}

/** Points for an SVG polyline. */
export const points = (xs, ys, sx, sy) => xs.map((x, i) => `${sx(x).toFixed(1)},${sy(ys[i]).toFixed(1)}`).join(' ')
