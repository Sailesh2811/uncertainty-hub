import { useState } from 'react'
import { drudeTrace } from '../../../lib/solid/electrons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - One electron in the Drude model.
 *
 * Its velocity along the field, in units of eEτ/m, against time in units of
 * τ: it speeds up at a steady rate between collisions and loses its drift at
 * each one. Collision times are exponential with mean τ (seeded). The long-run
 * average velocity is eEτ/m, the dashed line at 1.
 */

const RUNS = [1, 2, 3]
const W = 280
const H = 150

export default function EsDrude() {
  const [seed, setSeed] = useState(1)
  const run = drudeTrace(seed)
  const top = Math.max(4, Math.ceil(Math.max(...run.points.map((p) => p[1]))))
  const s = scales({ W, H, padL: 26, padR: 8, padT: 8, padB: 26, x0: 0, x1: 12, y0: 0, y1: top })
  const d = run.points.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p[0]).toFixed(1)} ${s.sy(p[1]).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Run" options={RUNS.map((r) => ({ value: r, label: `Run ${r}` }))} value={seed} onChange={setSeed} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Run ${seed}: ${run.collisions.length} collisions in 12 relaxation times, average velocity ${num(run.mean, 2)} in units of eE tau over m.`}>
        <Axes s={s} xTicks={[0, 4, 8, 12]} yTicks={[0, 1, top]} xLabel="time (τ)" yLabel="velocity (eEτ/m)" />
        <line x1={s.left} y1={s.sy(1)} x2={s.right} y2={s.sy(1)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        {run.collisions.map((c) => <line key={c} x1={s.sx(c)} y1={s.bottom} x2={s.sx(c)} y2={s.bottom - 4} stroke="var(--text-primary)" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Collisions: <b>{run.collisions.length}</b></span>
        <span>Average velocity this run: <b>{num(run.mean, 2)}</b> eEτ/m</span>
      </p>
    </div>
  )
}
