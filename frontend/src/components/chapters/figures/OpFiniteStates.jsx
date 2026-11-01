import { useState } from 'react'
import { finiteWellStates, finiteWellPsi, outsideProbability, wellEnergy } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - a bound state of the finite well, tails and all.
 *
 * The shaded band is the well: 1 nm wide, V0 deep. The curve is the chosen
 * bound state ψn, which does not stop at the walls but decays as
 * e^(−κ|x|) outside them. The readout compares its energy with the infinite
 * well of the same width and gives the chance of finding the electron
 * outside the well.
 */

const W = 280
const H = 160
const A = 0.5
const s = scales({ W, H, x0: -1.5, x1: 1.5, y0: -2, y1: 2 })

export default function OpFiniteStates() {
  const [V0, setV0] = useState(1)
  const [n, setN] = useState(1)
  const states = finiteWellStates(V0, A)
  const k = Math.min(n, states.length) - 1
  const st = states[k]
  const out = outsideProbability(st, A)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>depth V0 (eV)</span>
          <input type="range" min="0.1" max="10" step="0.1" value={V0} onChange={(e) => setV0(Number(e.target.value))}
            aria-label="Well depth V0 in electronvolts" aria-valuetext={`${V0.toFixed(1)} electronvolts`} />
          <b>{V0.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>state n</span>
          <input type="range" min="1" max="6" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="State number n" aria-valuetext={String(k + 1)} />
          <b>{k + 1}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`State ${k + 1} of ${states.length} in a well ${V0.toFixed(1)} electronvolts deep. Energy ${st.E.toFixed(3)} electronvolts above the bottom; ${(100 * out).toFixed(1)} percent outside.`}>
        <rect x={s.sx(-A)} y={s.top} width={s.sx(A) - s.sx(-A)} height={s.bottom - s.top} fill="var(--ch-accent)" opacity="0.08" />
        <Axes s={s} xTicks={[-1.5, -0.5, 0.5, 1.5]} xLabel="x (nm)" y0Line={0} />
        <line x1={s.sx(-A)} y1={s.top} x2={s.sx(-A)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <line x1={s.sx(A)} y1={s.top} x2={s.sx(A)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <path d={path((x) => finiteWellPsi(st, x, A), -1.5, 1.5, s.sx, s.sy, 240)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Bound states: <b>{states.length}</b></span>
        <span>E{k + 1}: <b>{st.E.toFixed(3)} eV</b></span>
        <span>Infinite well: <b>{wellEnergy(k + 1, 2 * A).toFixed(3)} eV</b></span>
        <span>Decay length: <b>{st.depth.toFixed(3)} nm</b></span>
        <span>Outside: <b>{(100 * out).toFixed(1)}%</b></span>
      </p>
      <SettledReadout text={`Depth ${V0.toFixed(1)}: state ${k + 1} at ${st.E.toFixed(3)} electronvolts, ${(100 * out).toFixed(1)} percent outside the well.`} />
    </div>
  )
}
