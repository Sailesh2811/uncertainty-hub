import { useMemo, useState } from 'react'
import { ising3Problem, trotterSuccess, successProbability } from '../../../lib/quantum/adiabatic.js'
import AdiaFrame from './AdiaFrame.jsx'
import { pathOf } from './adiaPath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the schedule cut into p layers.
 *
 * The linear schedule of total time T = 20 on the three-qubit instance,
 * replaced by p alternating layers e^{−iγₖ H_P} e^{−iβₖ H₀} with
 * γₖ = sₖ T/p and βₖ = (1 − sₖ) T/p. That is a QAOA circuit with angles read
 * off the schedule. The dashed line is the continuous run, 0.946. Few long
 * layers do badly; from about p = 20 the layers track the continuous run.
 */

const PS = [1, 2, 3, 5, 10, 15, 20, 30, 50, 100]
const T = 20

export default function AdiaTrotter() {
  const problem = useMemo(() => ising3Problem(), [])
  const cont = useMemo(() => successProbability(problem, T), [problem])
  const pts = useMemo(() => PS.map((p) => [p, trotterSuccess(problem, T, p)]), [problem])
  const [i, setI] = useState(6)
  const [p, val] = pts[i]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Layers p</span>
          <input type="range" min="0" max={PS.length - 1} step="1" value={i} onChange={(e) => setI(Number(e.target.value))}
            aria-label="Layers p" aria-valuetext={String(p)} />
          <b>{p}</b>
        </label>
      </div>

      <AdiaFrame x={[1, 100]} xlog y={[0, 1]} xticks={[1, 10, 100]} yticks={[0, 0.5, 1]} xlabel="layers p (log scale)" ylabel="success"
        label={`Success of the layered schedule against p. At p ${p}: ${val.toFixed(3)}. The continuous run gives ${cont.toFixed(3)}.`}>
        {(sx, sy) => (
          <>
            <line x1={sx(1)} y1={sy(cont)} x2={sx(100)} y2={sy(cont)} stroke="var(--border-strong)" strokeDasharray="4 3" />
            <path d={pathOf(pts, sx, sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <circle cx={sx(p)} cy={sy(val)} r="4" fill="var(--ch-accent)" />
          </>
        )}
      </AdiaFrame>

      <p className="fig-dm-readout">
        <span>Layered, p = {p}: <b>{val.toFixed(3)}</b></span>
        <span>Continuous, T = 20: <b>{cont.toFixed(3)}</b></span>
        <span>Time per layer: <b>{(T / p).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${p} layers: success ${val.toFixed(3)}, against ${cont.toFixed(3)} for the continuous run.`} />
    </div>
  )
}
