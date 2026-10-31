import { useState } from 'react'
import { doubleWell, expMinusTwoX } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Curvature decides convexity.
 *
 * A curve, a point x on it, and the second derivative there. Where f″ < 0
 * the curve bends down and is shaded: the function is not convex there. The
 * double well has two minima and a hump between them; eˣ − 2x curves up
 * everywhere, so its one stationary point is the global minimum.
 */

const FUNCS = {
  well: { label: 'x⁴ − 3x²', f: doubleWell.f, d1: doubleWell.d1, d2: doubleWell.d2, lo: -2, hi: 2, y0: -3, y1: 4, x: 0.3 },
  exp: { label: 'eˣ − 2x', f: expMinusTwoX.g, d1: expMinusTwoX.d1, d2: expMinusTwoX.d2, lo: -1, hi: 2, y0: 0, y1: 4, x: 0.3 },
}
const OPTIONS = [{ value: 'well', label: 'Double well' }, { value: 'exp', label: 'Convex curve' }]
const W = 300
const H = 170

export default function NlLandscape() {
  const [which, setWhich] = useState('well')
  const [x, setX] = useState(FUNCS.well.x)
  const F = FUNCS[which]
  const xc = Math.min(F.hi, Math.max(F.lo, x))
  const s = scales({ W, H, x0: F.lo, x1: F.hi, y0: F.y0, y1: F.y1 })
  const curv = F.d2(xc)
  // Shade the stretch where f″ < 0 (only the double well has one).
  const bend = which === 'well' ? [-1 / Math.SQRT2, 1 / Math.SQRT2] : null
  const choose = (v) => { setWhich(v); setX(FUNCS[v].x) }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Function" options={OPTIONS} value={which} onChange={choose} />
        <OsSlider label="Point x" value={xc} min={F.lo} max={F.hi} step={0.05} onChange={setX} aria="Point x" show={(v) => num(v)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`f(x) = ${F.label}. At x = ${num(xc)} the second derivative is ${num(curv)}, so the curve bends ${curv >= 0 ? 'up' : 'down'} there.`}>
        {bend && <rect x={s.sx(bend[0])} y={s.top} width={s.sx(bend[1]) - s.sx(bend[0])} height={s.bottom - s.top} fill="var(--text-secondary)" opacity="0.12" />}
        <Axes s={s} xTicks={which === 'well' ? [-2, -1, 0, 1, 2] : [-1, 0, 1, 2]} yTicks={[F.y0, 0, F.y1].filter((v, i, a) => a.indexOf(v) === i)} xLabel="x" yLabel="f(x)" fmtX={(t) => num(t, 0)} fmtY={(t) => num(t, 0)} />
        <path d={path(F.f, F.lo, F.hi, s.sx, s.sy, 200, F.y0, F.y1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(xc)} cy={s.sy(Math.min(F.y1, Math.max(F.y0, F.f(xc))))} r="4" fill="var(--text-primary)" />
        {bend && <text x={s.sx(0)} y={s.top + 10} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">f″ &lt; 0</text>}
      </svg>
      <p className="fig-dm-readout">
        <span>f′(x) = <b>{num(F.d1(xc))}</b></span>
        <span>f″(x) = <b>{num(curv)}</b></span>
        <span>{curv >= 0 ? 'Bends up: locally convex' : 'Bends down: not convex here'}</span>
      </p>
    </div>
  )
}
