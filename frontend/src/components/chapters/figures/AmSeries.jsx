import { useMemo, useState } from 'react'
import { exactOscillator, quarticFirst, quarticSecond } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the quartic oscillator's ground energy against λ.
 *
 * Solid: exact, by diagonalising in 40 number states at 26 values of λ.
 * Dashed straight line: first order, ½ + 3λ/4. Dotted parabola: second
 * order, ½ + 3λ/4 − 21λ²/8. Both hug the exact curve near λ = 0; second order
 * turns away first, and by λ = 0.3 it is the worse of the two.
 */

const W = 280
const H = 180
const L_MAX = 0.5
const s = scales({ W, H, x0: 0, x1: L_MAX, y0: 0.2, y1: 0.9 })

export default function AmSeries() {
  const [lam, setLam] = useState(0.1)
  const exactPts = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const l = (L_MAX * i) / 25
    return [l, exactOscillator(l, 'quartic', 40)[0]]
  }), [])
  const e = exactOscillator(lam, 'quartic', 40)[0]
  const f1 = quarticFirst(0, lam)
  const f2 = quarticSecond(0, lam)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>λ</span>
          <input type="range" min="0" max="0.5" step="0.01" value={lam} onChange={(ev) => setLam(Number(ev.target.value))}
            aria-label="Strength of the quartic term lambda" aria-valuetext={lam.toFixed(2)} />
          <b>{lam.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At lambda ${lam.toFixed(2)} the ground energy is ${e.toFixed(4)}; first order gives ${f1.toFixed(4)} and second order ${f2.toFixed(4)}.`}>
        <Axes s={s} xTicks={[0, 0.1, 0.2, 0.3, 0.4, 0.5]} yTicks={[0.3, 0.5, 0.7, 0.9]} xLabel="λ" yLabel="ground energy" />
        <path d={exactPts.map(([l, v], i) => `${i ? 'L' : 'M'}${s.sx(l).toFixed(1)} ${s.sy(v).toFixed(1)}`).join('')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((l) => quarticFirst(0, l), 0, L_MAX, s.sx, s.sy, 50, 0.2, 0.9)} fill="none" stroke="var(--text-secondary)" strokeDasharray="5 3" />
        <path d={path((l) => quarticSecond(0, l), 0, L_MAX, s.sx, s.sy, 100, 0.2, 0.9)} fill="none" stroke="var(--text-secondary)" strokeDasharray="1.5 2.5" strokeWidth="1.5" />
        <line x1={s.sx(lam)} y1={s.top} x2={s.sx(lam)} y2={s.bottom} stroke="var(--border-strong)" />
        <circle cx={s.sx(lam)} cy={s.sy(e)} r="3.5" fill="var(--signal)" />
        <text x={s.sx(0.47)} y={s.sy(0.86)} fontSize="8" textAnchor="end" fill="var(--text-muted)">first order</text>
        <text x={s.sx(0.47)} y={s.sy(0.27)} fontSize="8" textAnchor="end" fill="var(--text-muted)">second order</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Exact: <b>{e.toFixed(4)}</b></span>
        <span>First: <b>{f1.toFixed(4)}</b></span>
        <span>Second: <b>{f2.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Lambda ${lam.toFixed(2)}: exact ${e.toFixed(4)}, first order ${f1.toFixed(4)}, second order ${f2.toFixed(4)}.`} />
    </div>
  )
}
