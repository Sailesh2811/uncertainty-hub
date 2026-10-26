import { useState } from 'react'
import { deg, ketFromBloch, oneBit, blochOfKet, fidelity, fmt } from '../../../lib/quantum/mbqc.js'
import MbqcGraphDiagram from './MbqcGraphDiagram.jsx'
import MbqcBlochSketch from './MbqcBlochSketch.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one-bit teleportation.
 *
 * Qubit 1 holds |ψ⟩ = cos(a/2)|0⟩ + e^{ib} sin(a/2)|1⟩ and qubit 2 holds |+⟩;
 * a CZ joins them. Qubit 1 is measured in the basis
 * (|0⟩ ± e^{−iθ}|1⟩)/√2 and the outcome m is chosen with the chips. The
 * sketch shows qubit 2 after the measurement (solid) and the prediction
 * X^m H Rz(θ)|ψ⟩ (ring). They coincide for every setting, and each outcome
 * has probability 0.500.
 */

const POS = [[0, 0], [1, 0]]

export default function MbqcOneBit() {
  const [a, setA] = useState(90)
  const [b, setB] = useState(0)
  const [theta, setTheta] = useState(90)
  const [m, setM] = useState(0)
  const psi = ketFromBloch(deg(a), deg(b))
  const r = oneBit(psi, deg(theta), m)
  const out = blochOfKet(r.out)
  const f = fidelity(r.out, r.predicted)
  const v = (p) => `(${fmt(p.x, 2)}, ${fmt(p.y, 2)}, ${fmt(p.z, 2)})`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Input polar a</span>
          <input type="range" min="0" max="180" step="15" value={a} onChange={(e) => setA(Number(e.target.value))}
            aria-label="Input polar angle" aria-valuetext={`${a} degrees`} />
          <b>{a}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Input phase b</span>
          <input type="range" min="-180" max="180" step="15" value={b} onChange={(e) => setB(Number(e.target.value))}
            aria-label="Input phase" aria-valuetext={`${b} degrees`} />
          <b>{b}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Angle θ</span>
          <input type="range" min="-180" max="180" step="15" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Measurement angle theta" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Outcome m">
          <span className="fig-dm-note" style={{ alignSelf: 'center' }}>Outcome m</span>
          {[0, 1].map((k) => (
            <button key={k} type="button" aria-pressed={m === k} className={`fig-dm-chip${m === k ? ' is-on' : ''}`} onClick={() => setM(k)}>{k}</button>
          ))}
        </div>
      </div>

      <MbqcGraphDiagram pos={POS} edges={[[0, 1]]} kind={(q) => (q === 0 ? 'input' : 'output')}
        tag={(q) => (q === 0 ? `m=${m}` : 'out')} maxWidth={200}
        label="Two qubits joined by one CZ. Qubit 1 is measured, qubit 2 is the output." />
      <MbqcBlochSketch points={[{ r: blochOfKet(r.predicted), hollow: true, label: 'predicted' }, { r: out, label: 'qubit 2' }]}
        label={`Qubit 2 has Bloch vector ${v(out)}, on top of the prediction.`} />

      <p className="fig-dm-readout">
        <span>P(m = {m}): <b>{fmt(r.prob)}</b></span>
        <span>Qubit 2: <b>{v(out)}</b></span>
        <span>Fidelity with X<sup>m</sup> H Rz(θ)|ψ⟩: <b>{fmt(f)}</b></span>
      </p>
      <SettledReadout text={`Outcome ${m} has probability ${fmt(r.prob)}. Qubit 2 has Bloch vector ${v(out)}, fidelity ${fmt(f)} with the prediction.`} />
    </div>
  )
}
