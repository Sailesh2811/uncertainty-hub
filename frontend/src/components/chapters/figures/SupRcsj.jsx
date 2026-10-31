import { useState } from 'react'
import { ivCurve, switchCurrent, retrapCurrent, stepRange } from '../../../lib/materials/superconductivity.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'
import { RCSJ_CURVES } from './supShared.js'

/**
 * Fig. - The junction's current-voltage curve, from the RCSJ model.
 *
 * Bias i = I/Ic across, mean voltage v in units of Ic Rn up, on a bias grid
 * of 0.05 Ic. No drive: the overdamped curve √(i² − 1). With microwaves at
 * Ω = ωc the voltage locks to whole multiples of Ω over ranges of bias:
 * Shapiro steps. Underdamped, βc = 4: the sweep up (solid) and the sweep
 * down (dashed) differ.
 */

const line = (pts, s) => pts.map(([i, v], k) => `${k ? 'L' : 'M'}${s.sx(i).toFixed(1)} ${s.sy(v).toFixed(1)}`).join('')

export function IvPlot({ curve, s, bias = null }) {
  const c = ivCurve(curve)
  return (
    <g>
      <line x1={s.sx(0)} y1={s.sy(0)} x2={s.sx(3)} y2={s.sy(3)} stroke="var(--text-muted)" strokeDasharray="3 3" />
      {curve.iac > 0 && [1, 2].map((n) => (
        <line key={n} x1={s.left} y1={s.sy(n)} x2={s.right} y2={s.sy(n)} stroke="var(--border)" strokeDasharray="1 3" />
      ))}
      <path d={line(c.up, s)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
      {c.down && <path d={line(c.down, s)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.4" strokeDasharray="4 3" />}
      {bias != null && <line x1={s.sx(bias)} y1={s.top} x2={s.sx(bias)} y2={s.bottom} stroke="var(--text-muted)" />}
    </g>
  )
}

export default function SupRcsj() {
  const [key, setKey] = useState('none')
  const curve = RCSJ_CURVES[key]
  const c = ivCurve(curve)
  const s = scales({ W: 260, H: 190, padL: 26, padR: 10, padT: 10, padB: 26, x0: 0, x1: 3, y0: 0, y1: 3 })
  const step1 = curve.iac > 0 ? stepRange(c.up, 1) : null
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Junction" options={Object.keys(RCSJ_CURVES).map((k) => ({ value: k, label: RCSJ_CURVES[k].label }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox="0 0 260 190" style={svgStyle(18)} role="img" aria-label={`Junction current-voltage curve: ${curve.label}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 1, 2, 3]} xLabel="bias I/Ic" yLabel="V/(Ic Rn)" />
        <IvPlot curve={curve} s={s} />
      </svg>
      <p className="fig-dm-readout">
        <span>Leaves zero at: <b>{num(switchCurrent(c.up), 2)}</b> Ic</span>
        {c.down && <span>Falls back at: <b>{num(retrapCurrent(c.down), 2)}</b> Ic</span>}
        {step1 && <span>Step 1: <b>{num(step1[0], 2)} to {num(step1[1], 2)}</b> Ic</span>}
      </p>
    </div>
  )
}
