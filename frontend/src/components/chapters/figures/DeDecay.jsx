import { useState } from 'react'
import { decay, halfTime } from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - energy relaxation of a qubit, P1(t) = e^(−t/T1).
 *
 * The curve is the probability that a qubit prepared in |1⟩ is still in |1⟩
 * after a wait t. The dashed lines mark t = T1 (probability 1/e = 0.368)
 * and the half time T1 ln 2 (probability 0.5).
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 300, y0: 0, y1: 1 })

export default function DeDecay() {
  const [t1, setT1] = useState(100)
  const [t, setT] = useState(50)
  const p = decay(1, t1, t)
  const half = halfTime(t1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>T1 (µs)</span>
          <input type="range" min="20" max="200" step="10" value={t1} onChange={(e) => setT1(Number(e.target.value))}
            aria-label="Relaxation time T1 in microseconds" aria-valuetext={`${t1} microseconds`} />
          <b>{t1}</b>
        </label>
        <label className="fig-dm-slider">
          <span>wait t (µs)</span>
          <input type="range" min="0" max="300" step="5" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Wait time t in microseconds" aria-valuetext={`${t} microseconds`} />
          <b>{t}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Probability of still being in 1 against wait time, for T1 = ${t1} microseconds. At t = ${t} it is ${p.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 100, 200, 300]} yTicks={[0, 0.5, 1]} xLabel="t (µs)" yLabel="P1" />
        <line x1={s.sx(t1)} y1={s.sy(0)} x2={s.sx(t1)} y2={s.sy(Math.exp(-1))} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <line x1={s.sx(half)} y1={s.sy(0)} x2={s.sx(half)} y2={s.sy(0.5)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <text x={s.sx(t1) + 3} y={s.sy(Math.exp(-1)) - 3} fontSize="8" fill="var(--text-secondary)">T1</text>
        <text x={s.sx(half) - 3} y={s.sy(0.5) - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">half</text>
        <path d={path((x) => decay(1, t1, x), 0, 300, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(t)} cy={s.sy(p)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>P1(t): <b>{p.toFixed(3)}</b></span>
        <span>Half time: <b>{half.toFixed(1)} µs</b></span>
      </p>
      <SettledReadout text={`T1 ${t1} microseconds, wait ${t}: still in 1 with probability ${p.toFixed(3)}.`} />
    </div>
  )
}
