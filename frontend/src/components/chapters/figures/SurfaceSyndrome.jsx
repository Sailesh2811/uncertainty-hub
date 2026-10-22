import { useState } from 'react'
import { DATA_QUBITS, STABILISERS, combineErrors, firedAncillas } from './surfaceCode.js'
import { useQubitRoving } from './useQubitRoving.js'

/**
 * Fig. — planting errors, and reading the defects they leave.
 *
 * Click up to two data qubits and choose what landed on each. The fired
 * ancillas, drawn as filled markers, are computed from the same commutation
 * rule as every other figure in this chapter, not looked up from a table:
 * `firedAncillas` runs the error string against all eight stabilisers.
 *
 * One error lights up the checks touching only that qubit, which is enough
 * to name it. Two errors on qubits that are not neighbours light up two
 * separated pairs of defects, and that separation is the whole idea behind
 * matching: a decoder looks at where the lit checks are and proposes the
 * shortest correction chain connecting them, on the reasonable assumption
 * that fewer, closer errors are more likely than many, spread-out ones.
 */

const PAULIS = ['X', 'Z', 'Y']

export default function SurfaceSyndrome() {
  const [errors, setErrors] = useState([{ qubit: 4, pauli: 'X' }])

  const toggleQubit = (q) => {
    setErrors((prev) => {
      const exists = prev.find((e) => e.qubit === q)
      if (exists) return prev.filter((e) => e.qubit !== q)
      if (prev.length >= 2) return prev
      return [...prev, { qubit: q, pauli: 'X' }]
    })
  }

  const setPauli = (q, pauli) => {
    setErrors((prev) => prev.map((e) => (e.qubit === q ? { ...e, pauli } : e)))
  }

  const roving = useQubitRoving(4, toggleQubit)

  const errorString = combineErrors(errors)
  const fired = firedAncillas(errorString)

  return (
    <div className="fig12-panel fig-surf-syndrome">
      <svg
        className="fig-surf-lattice-svg"
        viewBox="0 0 240 240"
        role="group"
        aria-label="A lattice with planted errors and the ancillas whose reading flipped. Arrow keys move between data qubits; Enter or Space plants or removes an error."
      >
        {STABILISERS.map((s) => (
          <circle
            key={s.id}
            cx={s.x}
            cy={s.y}
            r={s.boundary ? 7 : 9}
            className={`fig-surf-ancilla fig-surf-ancilla-${s.type.toLowerCase()}${fired.includes(s) ? ' is-fired' : ''}`}
          />
        ))}

        {DATA_QUBITS.map((dq) => {
          const err = errors.find((e) => e.qubit === dq.id)
          return (
            <g
              key={dq.id}
              {...roving(dq.id)}
              onClick={() => toggleQubit(dq.id)}
              role="button"
              aria-pressed={Boolean(err)}
              aria-label={`Data qubit ${dq.id}${err ? `, ${err.pauli} error planted` : ''}`}
              style={{ cursor: 'pointer' }}
            >
              <circle cx={dq.x} cy={dq.y} r="11" className={`fig-surf-data${err ? ' is-error' : ''}`} />
              <text x={dq.x} y={dq.y + 4} className="fig-surf-data-label">{err ? err.pauli : dq.id}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig12-label">
        Click up to two data qubits to plant an error on them, or focus the grid and use the arrow keys. {errors.length > 0 && 'Choose which Pauli below.'}
      </p>

      {errors.length > 0 && (
        <div className="fig-surf-pickrow">
          {errors.map((e) => (
            <div key={e.qubit} className="fig12-chips" role="group" aria-label={`Error on q${e.qubit}`}>
              <span className="fig12-label is-inline">q{e.qubit}:</span>
              {PAULIS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`fig12-chip${p === e.pauli ? ' is-active' : ''}`}
                  onClick={() => setPauli(e.qubit, p)}
                >
                  {p}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <dl className="fig12-readout">
        <div>
          <dt>Error string</dt>
          <dd className="is-key">{errors.length ? errors.map((e) => `${e.pauli} on q${e.qubit}`).join(', ') : 'none'}</dd>
        </div>
        <div>
          <dt>Checks that fired</dt>
          <dd className={fired.length ? 'is-key' : ''}>
            {fired.length ? fired.map((s) => `${s.type} {${s.qubits.join(',')}}`).join('; ') : 'none, syndrome is silent'}
          </dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        {errors.length === 0
          ? 'No error, no defect. Every check reads 0, and that is the register\'s resting state.'
          : errors.length === 1
            ? 'A single error lights up exactly the checks that touch its qubit, of the opposite type: an X error moves Z-type checks, a Z error moves X-type checks, and a Y error moves one of each. That pattern names the qubit.'
            : 'Two errors light up two separated patches of checks, one per error. Decoding a real syndrome is choosing the shortest way to join lit checks back into pairs, which is exactly what part 5 calls matching.'}
      </p>
    </div>
  )
}
