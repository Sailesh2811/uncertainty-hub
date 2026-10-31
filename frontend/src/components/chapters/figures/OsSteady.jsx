import { useMemo, useState } from 'react'
import { angular, evolve, excitedOf, qubitModel, steadyExcited, STARTS } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - a driven, damped qubit settles.
 *
 * T1 = 10 µs and no pure dephasing, the qubit starts in |0⟩ and is driven
 * on resonance with Rabi frequency Ω. The curve is P1(t) from an RK4
 * integration of the master equation; the dashed line is the closed-form
 * steady value (Ω²Γ2/2Γ1)/(Γ2² + Ω²Γ2/Γ1), which never passes ½.
 */

const T1 = 10
const TMAX = 60
const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: TMAX, y0: 0, y1: 1 })

export default function OsSteady() {
  const [k, setK] = useState(16)
  const omega = angular(k / 1000)
  const run = useMemo(() => evolve(STARTS.zero.bloch, qubitModel({ T1, omega }), TMAX, 0.05, 4), [omega])
  const ss = steadyExcited({ T1, omega })
  const end = excitedOf(run[run.length - 1].r)
  const d = run.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.t).toFixed(1)} ${s.sy(excitedOf(p.r)).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Ω/2π (kHz)" value={k} min={0} max={200} step={4} onChange={setK} aria="Rabi frequency in kilohertz" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Excited population of a driven qubit with T1 10 microseconds and Rabi frequency ${k} kilohertz. It settles at ${ss.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 20, 40, 60]} yTicks={[0, 0.5, 1]} xLabel="t (µs)" yLabel="P1" />
        <line x1={s.left} y1={s.sy(ss)} x2={s.right} y2={s.sy(ss)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={d} fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Steady P1 (formula): <b>{ss.toFixed(3)}</b></span>
        <span>RK4 at 60 µs: <b>{end.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Rabi frequency ${k} kilohertz: the qubit settles at ${ss.toFixed(3)}.`} />
    </div>
  )
}
