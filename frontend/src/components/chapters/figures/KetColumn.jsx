import { useState } from 'react'
import { C, ket, cabs2, fmtC, fmt } from '../../../lib/toolkit/vectorsAndKets.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a ket is a column of amplitudes.
 *
 * α|0⟩ + β|1⟩ = α(1, 0) + β(0, 1) = (α, β). The top entry belongs to |0⟩ and
 * the bottom entry to |1⟩; the labels beside the column say so. The readout
 * adds the squared magnitudes, which is 1 for every preset because each is a
 * qubit state.
 */

const R = Math.SQRT1_2
const PRESETS = [
  { id: 'zero', label: '|0⟩', state: ket(1, 0), alpha: '1', beta: '0' },
  { id: 'one', label: '|1⟩', state: ket(0, 1), alpha: '0', beta: '1' },
  { id: 'plus', label: '|+⟩', state: ket(R, R), alpha: '1/√2', beta: '1/√2' },
  { id: 'real', label: '0.6|0⟩ + 0.8|1⟩', state: ket(0.6, 0.8), alpha: '0.6', beta: '0.8' },
  { id: 'phase', label: '(|0⟩ + i|1⟩)/√2', state: ket(R, C(0, R)), alpha: '1/√2', beta: 'i/√2' },
]

function Column({ top, bottom, labels }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {labels && (
        <div className="fig-dm-ket-label" style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)' }}>
          <span>|0⟩ entry</span>
          <span>|1⟩ entry</span>
        </div>
      )}
      <div className="fig-dm-ket">
        <span>{top}</span>
        <span>{bottom}</span>
      </div>
    </div>
  )
}

export default function KetColumn() {
  const [id, setId] = useState('real')
  const pre = PRESETS.find((x) => x.id === id)
  const [a, b] = pre.state
  const total = cabs2(a) + cabs2(b)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="State">
        {PRESETS.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} className={`fig-dm-chip${x.id === id ? ' is-on' : ''}`}
            onClick={() => setId(x.id)}>
            {x.label}
          </button>
        ))}
      </div>

      <div className="fig-dm-outer" style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)' }}>
        <span>{pre.alpha}</span>
        <Column top="1" bottom="0" />
        <span className="fig-dm-op">+</span>
        <span>{pre.beta}</span>
        <Column top="0" bottom="1" />
        <span className="fig-dm-op">=</span>
        <Column top={pre.alpha} bottom={pre.beta} labels />
      </div>

      <p className="fig-dm-readout">
        <span>α = <b>{fmtC(a)}</b></span>
        <span>β = <b>{fmtC(b)}</b></span>
        <span>|α|² + |β|² = <b>{fmt(total)}</b></span>
      </p>
      <SettledReadout text={`${pre.label} is the column with top entry ${pre.alpha} and bottom entry ${pre.beta}. The squared magnitudes add to ${fmt(total)}.`} />
    </div>
  )
}
