import { useState } from 'react'
import { labelOf, bitOf } from './registerMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the register is a number, written in binary.
 *
 * Chapter 5 wrote two qubit states as |00⟩ and |11⟩ and never had to say what
 * those labels were. At three qubits and up they stop being labels and start
 * being addresses: |101⟩ is amplitude number 5, and an algorithm that adds one
 * to a register is adding one to that number.
 *
 * This is the step that turns a pile of qubits into a machine, and it is the
 * one most beginner material skips, so the figure makes the two readings sit
 * side by side. Drag the index and the bits change. Toggle a bit and the index
 * changes. The count of amplitudes doubles with every qubit, and the reader
 * can watch the address space grow with it.
 */

const MAX = 6

export default function RegisterIndex() {
  const [n, setN] = useState(3)
  const [index, setIndex] = useState(5)

  const size = 2 ** n
  const safe = Math.min(index, size - 1)
  const label = labelOf(safe, n)

  // Qubit q is bit q of the address: little-endian, as the engine has it.
  const toggle = (q) => setIndex(safe ^ (1 << q))

  return (
    <div className="fig6-panel fig-reg6">
      <label className="fig6-slider">
        <span>Qubits in the register, n = <b>{n}</b></span>
        <input
          type="range"
          min="1"
          max={MAX}
          step="1"
          value={n}
          onChange={(e) => {
            const v = Number(e.target.value)
            setN(v)
            setIndex((i) => Math.min(i, 2 ** v - 1))
          }}
          aria-valuetext={`n ${n} ${n === 1 ? 'qubit' : 'qubits'}, ${size.toLocaleString()} amplitudes`}
        />
      </label>

      <div className="fig-reg6-wires">
        {Array.from({ length: n }, (_, q) => (
          <button
            key={q}
            type="button"
            className={`fig-reg6-bit${bitOf(safe, q) ? ' is-one' : ''}`}
            onClick={() => toggle(q)}
          >
            <em>q{q}</em>
            <b>{bitOf(safe, q)}</b>
          </button>
        ))}
      </div>
      <p className="fig6-note">
        Press a qubit to flip its bit. The wires run q0 first, and the written
        label runs the other way, so q0 is the last digit of |{label}⟩.
      </p>

      <dl className="fig6-readout">
        <div>
          <dt>Written as a state</dt>
          <dd className="is-key">|{label}⟩</dd>
        </div>
        <div>
          <dt>Which amplitude that is</dt>
          <dd>number {safe}</dd>
        </div>
        <div>
          <dt>Amplitudes in the register</dt>
          <dd>{size.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Largest address</dt>
          <dd>{size - 1}</dd>
        </div>
      </dl>
      <SettledReadout text={`State ket ${label} is amplitude number ${safe} of ${size.toLocaleString()}.`} />

      <label className="fig6-slider">
        <span>Or set the number directly: <b>{safe}</b></span>
        <input
          type="range"
          min="0"
          max={size - 1}
          step="1"
          value={safe}
          onChange={(e) => setIndex(Number(e.target.value))}
          aria-valuetext={`number ${safe}, state ket ${label}`}
        />
      </label>

      <div className="fig-reg6-strip">
        {Array.from({ length: Math.min(size, 64) }, (_, i) => (
          <span
            key={i}
            className={`fig-reg6-cell${i === safe ? ' is-here' : ''}`}
            title={`|${labelOf(i, n)}⟩`}
          />
        ))}
      </div>

      <p className="fig6-verdict">
        Every one of those {size.toLocaleString()} cells holds an amplitude, and
        the bits on the wires are just the address of one of them written in
        binary. |{label}⟩ and amplitude number {safe} are two ways of saying the
        same thing, and qubit 0 is the rightmost digit of the label.
      </p>
    </div>
  )
}
