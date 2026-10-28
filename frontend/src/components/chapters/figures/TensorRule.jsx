import { useState } from 'react'
import {
  GATES, GATE_ORDER, STATES, STATE_ORDER, CNOT, kronMat, kronVec, matVec, maxDiff, factorDet, cabs, fmt, LABELS_2,
} from '../../../lib/toolkit/tensorProducts.js'
import { AmpBars, Chips } from './tensorShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the product rule (A ⊗ B)(|a⟩ ⊗ |b⟩) = A|a⟩ ⊗ B|b⟩.
 *
 * Pick the two gates and the two input states. The left bars multiply the
 * 4 × 4 matrix A ⊗ B into the four-entry vector |a⟩ ⊗ |b⟩; the right bars
 * apply each gate to its own qubit first and take the tensor product after.
 * They always agree. Switch the gate to CNOT and there is no pair (A, B) to
 * split it into: from |+⟩ and |0⟩ the output fails the factor test.
 */

export default function TensorRule() {
  const [gate, setGate] = useState('A ⊗ B')
  const [A, setA] = useState('X')
  const [B, setB] = useState('H')
  const [a, setAState] = useState('|0⟩')
  const [b, setBState] = useState('|0⟩')

  const input = kronVec(STATES[a], STATES[b])
  const cnot = gate === 'CNOT'
  const left = matVec(cnot ? CNOT : kronMat(GATES[A], GATES[B]), input)
  const right = cnot ? null : kronVec(matVec(GATES[A], STATES[a]), matVec(GATES[B], STATES[b]))
  const det = factorDet(left)
  const factors = cabs(det) < 1e-9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Gate" options={['A ⊗ B', 'CNOT']} value={gate} onChange={setGate} />
        {!cnot && <Chips label="A (first)" options={GATE_ORDER} value={A} onChange={setA} />}
        {!cnot && <Chips label="B (second)" options={GATE_ORDER} value={B} onChange={setB} />}
        <Chips label="|a⟩ (first)" options={STATE_ORDER} value={a} onChange={setAState} />
        <Chips label="|b⟩ (second)" options={STATE_ORDER} value={b} onChange={setBState} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
        <div>
          <p className="fig-dm-grid-title" style={{ textAlign: 'center' }}>{cnot ? `CNOT (${a} ⊗ ${b})` : `(${A} ⊗ ${B})(${a} ⊗ ${b})`}</p>
          <AmpBars amps={left} labels={LABELS_2} maxWidth={260} />
        </div>
        <div>
          <p className="fig-dm-grid-title" style={{ textAlign: 'center' }}>{cnot ? 'One gate per qubit' : `${A}${a} ⊗ ${B}${b}`}</p>
          {right
            ? <AmpBars amps={right} labels={LABELS_2} maxWidth={260} />
            : <p className="fig-dm-note" style={{ textAlign: 'center', padding: '2rem 0.5rem' }}>CNOT is not A ⊗ B for any A and B, so there is no right-hand side.</p>}
        </div>
      </div>

      <p className="fig-dm-readout">
        {right && <span>Largest difference: <b>{fmt(maxDiff(left, right))}</b></span>}
        <span>Factor test of the output: <b>{fmt(det)}</b></span>
        <span>Output is a product state: <b>{factors ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`Output ${left.map((z, i) => `${LABELS_2[i]} ${fmt(z)}`).join(', ')}. ${factors ? 'It is a product state.' : 'It does not factor.'}`} />
    </div>
  )
}
