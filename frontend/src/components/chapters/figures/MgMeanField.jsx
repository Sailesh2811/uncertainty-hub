import { useState } from 'react'
import { meanFieldM, meanFieldIterates } from '../../../lib/materials/magnetism.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Solving the mean-field equation by drawing it. The magnetisation m
 * must equal tanh((Tc/T) m). The line y = m and the curve cross at the
 * answer. Below Tc the curve starts steeper than the line and a second
 * crossing appears; above Tc the only crossing is m = 0. The staircase is
 * m ← tanh((Tc/T) m) iterated from 0.3.
 */

const W = 280
const H = 190

export default function MgMeanField() {
  const [r, setR] = useState(0.5)
  const s = scales({ W, H, padL: 28, padR: 10, padT: 10, padB: 26, x0: 0, x1: 1.2, y0: 0, y1: 1.05 })
  const m = meanFieldM(r, 1)
  const its = meanFieldIterates(r, 1, 0.3, 8)
  let stair = `M${s.sx(its[0]).toFixed(1)} ${s.sy(0).toFixed(1)}`
  for (let i = 0; i < its.length - 1; i += 1) {
    stair += `L${s.sx(its[i]).toFixed(1)} ${s.sy(its[i + 1]).toFixed(1)}L${s.sx(its[i + 1]).toFixed(1)} ${s.sy(its[i + 1]).toFixed(1)}`
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="T / Tc" value={r} min={0.3} max={1.5} step={0.05} onChange={setR} aria="Temperature over the Curie temperature" show={(v) => num(v, 2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At T over Tc of ${num(r, 2)} the self-consistent magnetisation is ${num(m, 3)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="m" yLabel="y" />
        <line x1={s.sx(0)} y1={s.sy(0)} x2={s.sx(1.05)} y2={s.sy(1.05)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={path((x) => Math.tanh(x / r), 0, 1.2, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        <path d={stair} fill="none" stroke="var(--border-strong)" strokeWidth="0.9" />
        <circle cx={s.sx(m)} cy={s.sy(m)} r="4" fill="var(--signal)" />
        <text x={s.sx(1.05)} y={s.sy(1.05) + 12} fontSize="8" textAnchor="end" fill="var(--text-muted)">y = m</text>
        <text x={s.sx(1.18)} y={s.sy(Math.tanh(1.18 / r)) - 5} fontSize="8" textAnchor="end" fill="var(--text-muted)">y = tanh((Tc/T) m)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Solution m: <b>{num(m, 3)}</b></span>
        <span>After 8 steps from 0.3: <b>{num(its[8], 3)}</b></span>
        <span>{r < 1 ? 'Ordered: a ferromagnet' : 'Only m = 0: a paramagnet'}</span>
      </p>
    </div>
  )
}
