import { useId } from 'react'
import { svgStyle } from './deShared.js'
import { plotScales, CLASS_FILL } from './mlShared.js'

/**
 * A two-class scatter plot for the Statistical Learning figures and lab.
 *
 * Class 1 is a filled accent circle, class 0 a grey square, so the two read
 * apart without colour. `grid` (rows of 0/1 labels from decisionGrid) shades
 * each region in its class colour; `ring` lists point indices to circle
 * (support vectors, or misclassified points); `overlay(s)` draws on top with
 * the plot's scales. `hollow` draws a second set of points (a test set) as
 * outlines only. Overlays are clipped to the plot box.
 */
export default function MlScatter({ X, y, bounds, grid, ring = [], overlay, label, hollow, rem = 17 }) {
  const s = plotScales(bounds)
  const clipId = `ml-clip-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const g = grid ? grid.length : 0
  const cell = g ? s.span / g : 0
  const ringSet = new Set(ring)
  const dot = (p, c, i, outline, key) => {
    const cx = s.sx(p[0])
    const cy = s.sy(p[1])
    const fill = outline ? 'none' : CLASS_FILL[c]
    const stroke = CLASS_FILL[c]
    return c ? (
      <circle key={key} cx={cx} cy={cy} r="3" fill={fill} stroke={stroke} strokeWidth="1" data-i={i} />
    ) : (
      <rect key={key} x={cx - 2.6} y={cy - 2.6} width="5.2" height="5.2" fill={fill} stroke={stroke} strokeWidth="1" data-i={i} />
    )
  }
  return (
    <svg viewBox={`0 0 ${s.size} ${s.size}`} style={svgStyle(rem)} role="img" aria-label={label}>
      <defs>
        <clipPath id={clipId}><rect x={s.left} y={s.top} width={s.span} height={s.span} /></clipPath>
      </defs>
      <rect x={s.left} y={s.top} width={s.span} height={s.span} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      {grid && grid.map((row, r) => row.map((c, k) => (
        <rect key={`${r}-${k}`} x={s.left + k * cell} y={s.top + r * cell} width={cell + 0.3} height={cell + 0.3}
          fill={CLASS_FILL[c]} fillOpacity="0.13" />
      )))}
      {hollow && hollow.X.map((p, i) => dot(p, hollow.y[i], i, true, `h${i}`))}
      {X.map((p, i) => dot(p, y[i], i, false, `p${i}`))}
      {X.map((p, i) => (ringSet.has(i) ? (
        <circle key={`r${i}`} cx={s.sx(p[0])} cy={s.sy(p[1])} r="6" fill="none" stroke="var(--text-primary)" strokeWidth="1" />
      ) : null))}
      {overlay && <g clipPath={`url(#${clipId})`}>{overlay(s)}</g>}
    </svg>
  )
}
