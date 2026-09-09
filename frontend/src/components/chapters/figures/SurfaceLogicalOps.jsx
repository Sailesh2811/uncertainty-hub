import { useState } from 'react'
import { DATA_QUBITS, LOGICAL_X_OPTIONS, LOGICAL_Z_OPTIONS, isLogical } from './surfaceCode.js'

/**
 * Fig. — logical operators as strings across the patch, and the shortest one.
 *
 * A logical X or Z is not a gate on one physical qubit. It is a Pauli string
 * that touches many of them and commutes with every stabiliser, which is
 * checked here rather than assumed: `isLogical` runs the same commutation
 * rule the syndrome figure uses. Any of the three rows works as a logical X,
 * any of the three columns as a logical Z, and every one of them has weight
 * 3. That shared number is the code's distance.
 */

export default function SurfaceLogicalOps() {
  const [kind, setKind] = useState('X')
  const [choice, setChoice] = useState(0)

  const options = kind === 'X' ? LOGICAL_X_OPTIONS : LOGICAL_Z_OPTIONS
  const current = options[choice] ?? options[0]
  const valid = isLogical(current.qubits, kind)

  return (
    <div className="fig12-panel fig-surf-logical">
      <div className="fig12-chips" role="group" aria-label="Logical operator">
        <button type="button" className={`fig12-chip${kind === 'X' ? ' is-active' : ''}`} onClick={() => { setKind('X'); setChoice(0) }}>Logical X</button>
        <button type="button" className={`fig12-chip${kind === 'Z' ? ' is-active' : ''}`} onClick={() => { setKind('Z'); setChoice(0) }}>Logical Z</button>
      </div>

      <div className="fig12-chips" role="group" aria-label="Which representative string">
        {options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className={`fig12-chip${i === choice ? ' is-active' : ''}`}
            onClick={() => setChoice(i)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <svg
        className="fig-surf-lattice-svg"
        viewBox="0 0 240 240"
        role="img"
        aria-label="A row or column of qubits highlighted as a logical operator string"
      >
        {DATA_QUBITS.map((dq, i, arr) => {
          const idx = current.qubits.indexOf(dq.id)
          if (idx === -1 || idx === current.qubits.length - 1) return null
          const next = arr.find((d) => d.id === current.qubits[idx + 1])
          if (!next) return null
          return (
            <line
              key={`link-${dq.id}`}
              x1={dq.x} y1={dq.y} x2={next.x} y2={next.y}
              className={`fig-surf-logical-line fig-surf-logical-${kind.toLowerCase()}`}
            />
          )
        })}
        {DATA_QUBITS.map((dq) => {
          const on = current.qubits.includes(dq.id)
          return (
            <g key={dq.id}>
              <circle cx={dq.x} cy={dq.y} r="11" className={`fig-surf-data${on ? ` is-logical-${kind.toLowerCase()}` : ''}`} />
              <text x={dq.x} y={dq.y + 4} className="fig-surf-data-label">{on ? kind : dq.id}</text>
            </g>
          )
        })}
      </svg>

      <dl className="fig12-readout">
        <div>
          <dt>String</dt>
          <dd className="is-key">{kind} on {`{${current.qubits.join(',')}}`}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{current.qubits.length}</dd>
        </div>
        <div>
          <dt>Commutes with all 8 checks?</dt>
          <dd className={valid ? 'is-key' : 'is-bad'}>{valid ? 'yes, a legal logical operator' : 'no'}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Every row is a valid logical X and every column a valid logical Z,
        each one a chain from one edge of the patch to the opposite edge.
        None of them is shorter than 3, and no other Pauli string that
        commutes with every check and stays outside the stabiliser group is
        shorter either. That smallest weight is the code's distance, d = 3,
        the same number [[9,1,3]] gave Shor's code, reached by a completely
        different construction.
      </p>
    </div>
  )
}
