import { useState } from 'react'
import { deg, KET, runBond, byproductLabel, BOND_EDGES, fmt } from '../../../lib/quantum/mbqc.js'
import MbqcGraphDiagram from './MbqcGraphDiagram.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two wires joined by one CZ bond carry a CZ between the logical
 * qubits.
 *
 * Inputs on qubits 1 and 3, outputs on 2 and 4, edges 1-2, 3-4 and the bond
 * 2-4. Measure qubit 1 at θ and qubit 3 at φ, outcomes chosen with the chips.
 * The readout shows the byproduct on each output, the fidelity (after the
 * corrections) with CZ (H Rz(θ) ⊗ H Rz(φ))|ψ1⟩|ψ2⟩, and the concurrence of
 * the output pair, 0 for a product state and 1 for a maximally entangled one.
 */

const POS = [[0, 0], [1, 0], [0, 1], [1, 1]]
const INPUTS = [
  { id: 'zero', label: '|0⟩', ket: KET.zero },
  { id: 'one', label: '|1⟩', ket: KET.one },
  { id: 'plus', label: '|+⟩', ket: KET.plus },
]

export default function MbqcBond() {
  const [in1, setIn1] = useState('zero')
  const [in2, setIn2] = useState('zero')
  const [theta, setTheta] = useState(0)
  const [phi, setPhi] = useState(0)
  const [m1, setM1] = useState(1)
  const [m3, setM3] = useState(0)
  const ket = (id) => INPUTS.find((x) => x.id === id).ket
  const r = runBond({ inputs: [ket(in1), ket(in2)], angles: [deg(theta), deg(phi)], pick: [m1, m3] })

  const chooser = (label, value, set, options) => (
    <div className="fig-dm-row" role="group" aria-label={label}>
      <span className="fig-dm-note" style={{ alignSelf: 'center', minWidth: '7rem' }}>{label}</span>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} className={`fig-dm-chip${value === o.v ? ' is-on' : ''}`} onClick={() => set(o.v)}>{o.t}</button>
      ))}
    </div>
  )
  const kets = INPUTS.map((x) => ({ v: x.id, t: x.label }))
  const bits = [{ v: 0, t: '0' }, { v: 1, t: '1' }]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        {chooser('Input on 1', in1, setIn1, kets)}
        {chooser('Input on 3', in2, setIn2, kets)}
        <label className="fig-dm-slider">
          <span>θ (qubit 1)</span>
          <input type="range" min="-180" max="180" step="15" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Angle theta on qubit 1" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>φ (qubit 3)</span>
          <input type="range" min="-180" max="180" step="15" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Angle phi on qubit 3" aria-valuetext={`${phi} degrees`} />
          <b>{phi}°</b>
        </label>
        {chooser('Outcome on 1', m1, setM1, bits)}
        {chooser('Outcome on 3', m3, setM3, bits)}
      </div>

      <MbqcGraphDiagram pos={POS} edges={BOND_EDGES}
        kind={(q) => (q === 0 || q === 2 ? 'input' : 'output')}
        tag={(q) => (q === 0 ? `m=${m1}` : q === 2 ? `m=${m3}` : null)}
        maxWidth={200}
        label="Two wires: qubits 1 and 2 on top, 3 and 4 below, with a CZ bond between 2 and 4." />

      <p className="fig-dm-readout">
        <span>Byproduct on 2: <b>{byproductLabel(r.byproducts[0])}</b></span>
        <span>Byproduct on 4: <b>{byproductLabel(r.byproducts[1])}</b></span>
        <span>Fidelity with CZ (H Rz(θ) ⊗ H Rz(φ)): <b>{fmt(r.fidelity)}</b></span>
        <span>Concurrence: <b>{fmt(r.concurrence)}</b></span>
      </p>
      <SettledReadout text={`Byproducts ${byproductLabel(r.byproducts[0])} on qubit 2 and ${byproductLabel(r.byproducts[1])} on qubit 4. Fidelity ${fmt(r.fidelity)}, concurrence ${fmt(r.concurrence)}.`} />
    </div>
  )
}
