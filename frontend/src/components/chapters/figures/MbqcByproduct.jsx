import { useState } from 'react'
import { deg, KET, runWire, byproductLabel, fmt, fmtDeg } from '../../../lib/quantum/mbqc.js'
import MbqcGraphDiagram from './MbqcGraphDiagram.jsx'
import { linePos } from './mbqcLayout.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the byproduct of the first measurement decides the sign of the
 * second angle.
 *
 * A three-qubit wire with input |ψ⟩ on qubit 1. Qubit 1 is measured at θ1,
 * qubit 2 at θ2 or, with adaptation on and an X byproduct waiting, at −θ2.
 * Choose both outcomes with the chips. The readout is the angle actually
 * used, the byproduct left on qubit 3, and the fidelity of qubit 3 (after
 * the final Pauli correction) with H Rz(θ2) H Rz(θ1)|ψ⟩.
 */

const INPUTS = [
  { id: 'zero', label: '|0⟩', ket: KET.zero },
  { id: 'plus', label: '|+⟩', ket: KET.plus },
  { id: 'plusI', label: '|+i⟩', ket: KET.plusI },
]

export default function MbqcByproduct() {
  const [input, setInput] = useState('zero')
  const [t1, setT1] = useState(0)
  const [t2, setT2] = useState(90)
  const [m1, setM1] = useState(1)
  const [m2, setM2] = useState(0)
  const [adapt, setAdapt] = useState(true)
  const ket = INPUTS.find((i) => i.id === input).ket
  const r = runWire({ input: ket, angles: [deg(t1), deg(t2)], pick: [m1, m2], adapt })
  const used = r.steps[1].used

  const chips = (label, value, set) => (
    <div className="fig-dm-row" role="group" aria-label={label}>
      <span className="fig-dm-note" style={{ alignSelf: 'center', minWidth: '7rem' }}>{label}</span>
      {[0, 1].map((k) => (
        <button key={k} type="button" aria-pressed={value === k} className={`fig-dm-chip${value === k ? ' is-on' : ''}`} onClick={() => set(k)}>{k}</button>
      ))}
    </div>
  )

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Input state">
          <span className="fig-dm-note" style={{ alignSelf: 'center', minWidth: '7rem' }}>Input |ψ⟩</span>
          {INPUTS.map((i) => (
            <button key={i.id} type="button" aria-pressed={input === i.id} className={`fig-dm-chip${input === i.id ? ' is-on' : ''}`} onClick={() => setInput(i.id)}>{i.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>θ1</span>
          <input type="range" min="-180" max="180" step="15" value={t1} onChange={(e) => setT1(Number(e.target.value))}
            aria-label="Angle theta 1" aria-valuetext={`${t1} degrees`} />
          <b>{t1}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>θ2</span>
          <input type="range" min="-180" max="180" step="15" value={t2} onChange={(e) => setT2(Number(e.target.value))}
            aria-label="Angle theta 2" aria-valuetext={`${t2} degrees`} />
          <b>{t2}°</b>
        </label>
        {chips('Outcome m1', m1, setM1)}
        {chips('Outcome m2', m2, setM2)}
        <div className="fig-dm-row" role="group" aria-label="Adaptation">
          <button type="button" aria-pressed={adapt} className={`fig-dm-chip${adapt ? ' is-on' : ''}`} onClick={() => setAdapt((x) => !x)}>
            Adaptation {adapt ? 'on' : 'off'}
          </button>
        </div>
      </div>

      <MbqcGraphDiagram pos={linePos(3)} edges={[[0, 1], [1, 2]]}
        kind={(q) => (q === 2 ? 'output' : 'measured')}
        tag={(q) => (q === 0 ? `m=${m1}` : q === 1 ? `m=${m2}` : 'out')} maxWidth={260}
        label="A three-qubit wire. Qubits 1 and 2 are measured, qubit 3 is the output." />

      <p className="fig-dm-readout">
        <span>Byproduct after qubit 1: <b>{byproductLabel(r.steps[0].after)}</b></span>
        <span>Qubit 2 measured at: <b>{fmtDeg(used)}</b></span>
        <span>Byproduct on qubit 3: <b>{byproductLabel(r.byproduct)}</b></span>
        <span>Fidelity after correction: <b>{fmt(r.fidelity)}</b></span>
      </p>
      <SettledReadout text={`Qubit 2 is measured at ${fmtDeg(used)}. The byproduct on qubit 3 is ${byproductLabel(r.byproduct)} and the fidelity after correction is ${fmt(r.fidelity)}.`} />
    </div>
  )
}
