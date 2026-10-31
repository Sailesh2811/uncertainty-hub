import Axes from './DeAxes.jsx'
import { scales, path, svgStyle } from './exShared.js'

/**
 * A bench plot for the Ex figures and the quantum experiments lab: readings
 * as dots, an optional fitted line and an optional model curve, on linear
 * axes. Points outside the box are left out rather than drawn on its edge.
 */
export default function ExPlot({
  label, points = [], line = null, curve = null, x0, x1, y0, y1,
  xTicks = [], yTicks = [], xLabel, yLabel, fmtX = String, fmtY = String,
  W = 280, Hh = 170, rem = 22, extend = null, children,
}) {
  const s = scales({ W, H: Hh, padL: 34, padR: 10, padT: 10, padB: 26, x0, x1, y0, y1 })
  const inside = (p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1
  const lx0 = extend ? extend[0] : x0
  const lx1 = extend ? extend[1] : x1
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} style={svgStyle(rem)} role="img" aria-label={label}>
      <Axes s={s} xTicks={xTicks} yTicks={yTicks} xLabel={xLabel} yLabel={yLabel} fmtX={fmtX} fmtY={fmtY} />
      {curve && <path d={path(curve, x0, x1, s.sx, s.sy, 300, y0, y1)} fill="none" stroke="var(--border-strong)" strokeWidth="1" />}
      {line && (
        <path d={path((x) => line.slope * x + line.intercept, lx0, lx1, s.sx, s.sy, 2, y0, y1)}
          fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
      )}
      {points.filter(inside).map((p, i) => (
        <circle key={i} cx={s.sx(p.x)} cy={s.sy(p.y)} r="2.6" fill="var(--signal)" />
      ))}
      {children && children(s)}
    </svg>
  )
}
