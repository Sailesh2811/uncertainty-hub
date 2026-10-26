import { useState } from 'react'
import { STATES, STATE_ORDER, twoQubitState, labelQubits, fmt, LABELS_2 } from '../../../lib/toolkit/tensorProducts.js'
import { AmpBars, Chips } from './tensorShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one physical state written in two orders.
 *
 * Pick a state for qubit q0 and one for q1. The textbook writes q0 first,
 * |q0 q1⟩ = |q0⟩ ⊗ |q1⟩. Qiskit, and this app's simulator, write q0 last,
 * |q1 q0⟩ = |q1⟩ ⊗ |q0⟩. The physical state is the same; the list of four
 * amplitudes is not, because the middle two labels swap meaning.
 */

const ORDERS = { textbook: 'Textbook (q0 left)', qiskit: 'Qiskit (q0 right)' }

export default function TensorOrdering() {
  const [s0, setS0] = useState('|+⟩')
  const [s1, setS1] = useState('|1⟩')
  const [order, setOrder] = useState('textbook')
  const v = twoQubitState(STATES[s0], STATES[s1], order)
  const [left, right] = labelQubits(order)
  const on = v.map((z, i) => (Math.hypot(z.re, z.im) > 1e-9 ? i : -1)).filter((i) => i >= 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="q0" options={STATE_ORDER} value={s0} onChange={setS0} />
        <Chips label="q1" options={STATE_ORDER} value={s1} onChange={setS1} />
        <Chips label="Order" options={Object.keys(ORDERS)} value={order} onChange={setOrder} render={(k) => ORDERS[k]} />
      </div>

      <AmpBars amps={v} labels={LABELS_2} highlight={on} />

      <p className="fig-dm-readout">
        <span>Left character: <b>{left}</b></span>
        <span>Right character: <b>{right}</b></span>
        <span>Vector: <b>{order === 'qiskit' ? `${s1} ⊗ ${s0}` : `${s0} ⊗ ${s1}`}</b></span>
        <span>Nonzero labels: <b>{on.map((i) => LABELS_2[i]).join(', ')}</b></span>
      </p>
      <SettledReadout text={`${ORDERS[order]}: amplitudes ${v.map((z, i) => `${LABELS_2[i]} ${fmt(z)}`).join(', ')}.`} />
    </div>
  )
}
