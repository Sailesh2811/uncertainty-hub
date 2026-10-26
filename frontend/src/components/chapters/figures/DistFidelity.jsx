import { useState } from 'react'
import { fidelity, traceDistance } from '../../../lib/quantum/densityMatrix.js'
import { blochOfState, rhoOfState } from './distanceMeasures.js'
import DistStatePicker from './DistStatePicker.jsx'
import BlochDisc from './BlochDisc.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - fidelity and trace distance are two different measures.
 *
 * Choose two states. The readout gives the fidelity F (squared, so it is the
 * probability that one state passes a test for the other when that other is
 * pure) and the trace distance D. Three pairs to compare: |0⟩ and |+⟩
 * (F = 0.5, D = 0.707), |0⟩ and I/2 (F = 0.5, D = 0.5), |0⟩ and |1⟩ (F = 0,
 * D = 1). Equal fidelities do not mean equal distances.
 */

const PAIRS = [
  { id: 'plus', label: '|0⟩ and |+⟩', a: { theta: 0, len: 1 }, b: { theta: 90, len: 1 } },
  { id: 'mid', label: '|0⟩ and I/2', a: { theta: 0, len: 1 }, b: { theta: 0, len: 0 } },
  { id: 'one', label: '|0⟩ and |1⟩', a: { theta: 0, len: 1 }, b: { theta: 180, len: 1 } },
]

export default function DistFidelity() {
  const [a, setA] = useState(PAIRS[0].a)
  const [b, setB] = useState(PAIRS[0].b)
  const rho = rhoOfState(a)
  const sigma = rhoOfState(b)
  const F = fidelity(rho, sigma)
  const D = traceDistance(rho, sigma)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pair">
        {PAIRS.map((p) => {
          const on = p.a.theta === a.theta && p.a.len === a.len && p.b.theta === b.theta && p.b.len === b.len
          return (
            <button key={p.id} type="button" aria-pressed={on} className={`fig-dm-chip${on ? ' is-on' : ''}`} onClick={() => { setA(p.a); setB(p.b) }}>
              {p.label}
            </button>
          )
        })}
      </div>
      <DistStatePicker name="ρ" value={a} onChange={setA} />
      <DistStatePicker name="σ" value={b} onChange={setB} />

      <div className="fig-dm-outer">
        <BlochDisc small label="ρ and σ in the x-z slice of the Bloch ball"
          points={[{ r: blochOfState(a), label: 'ρ' }, { r: blochOfState(b), label: 'σ', hollow: true }]} />
        <div className="fig-dm-eigs" style={{ minWidth: '14rem' }}>
          {[{ k: 'Fidelity F', v: F }, { k: 'Trace distance D', v: D }].map(({ k, v }) => (
            <div key={k} className="fig-dm-eig">
              <span className="fig-dm-eig-key">{k}</span>
              <span className="fig-dm-bar"><span style={{ width: `${v * 100}%` }} /></span>
              <b>{v.toFixed(3)}</b>
            </div>
          ))}
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>F = <b>{F.toFixed(3)}</b></span>
        <span>D = <b>{D.toFixed(3)}</b></span>
        <span>Best guess ½(1 + D) = <b>{(0.5 * (1 + D)).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Fidelity ${F.toFixed(3)}, trace distance ${D.toFixed(3)}.`} />
    </div>
  )
}
