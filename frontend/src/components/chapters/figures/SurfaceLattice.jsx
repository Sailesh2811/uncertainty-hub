import { useState } from 'react'
import { DATA_QUBITS, STABILISERS } from './surfaceCode.js'
import { useQubitRoving } from './useQubitRoving.js'

/**
 * Fig. — the 2 by 3 by 3 lattice, and what each dot is.
 *
 * A reader arriving from the QEC chapter has one picture of an error
 * correcting code in mind: a line of qubits, checked pairwise along its
 * length. This figure replaces the line with a grid and lets the difference
 * be felt rather than only stated. Selecting a data qubit shows exactly
 * which checks touch it, and every one of them is a near neighbour: nothing
 * on this patch, however large it grows, ever reaches across the grid the
 * way the three qubit code's checks reach across its own three qubits.
 */

const W = 240
const H = 240

export default function SurfaceLattice() {
  const [qubit, setQubit] = useState(4)
  const roving = useQubitRoving(4, setQubit)

  const touching = STABILISERS.filter((s) => s.qubits.includes(qubit))

  return (
    <div className="fig12-panel fig-surf-lattice">
      <svg
        className="fig-surf-lattice-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label="A 3 by 3 grid of data qubits with ancilla checks on the plaquettes between them and on the boundary. Arrow keys move between data qubits; Enter or Space selects one."
      >
        {STABILISERS.map((s) => (
          <g key={s.id} opacity={touching.includes(s) ? 1 : 0.35}>
            {s.qubits.map((q) => {
              const dq = DATA_QUBITS[q]
              return (
                <line
                  key={q}
                  x1={s.x}
                  y1={s.y}
                  x2={dq.x}
                  y2={dq.y}
                  className={`fig-surf-link fig-surf-link-${s.type.toLowerCase()}`}
                />
              )
            })}
          </g>
        ))}

        {STABILISERS.map((s) => (
          <g key={s.id} className={touching.includes(s) ? 'is-active' : ''}>
            <circle
              cx={s.x}
              cy={s.y}
              r={s.boundary ? 7 : 9}
              className={`fig-surf-ancilla fig-surf-ancilla-${s.type.toLowerCase()}`}
            />
            <text x={s.x} y={s.y + 3} className="fig-surf-ancilla-label">{s.type}</text>
          </g>
        ))}

        {DATA_QUBITS.map((dq) => (
          // A button inside the drawing; the svg is a group, not an image, so
          // these are exposed. One tab stop for the whole grid (roving
          // tabindex): arrows move, Enter or Space selects.
          <g
            key={dq.id}
            {...roving(dq.id)}
            onClick={() => setQubit(dq.id)}
            role="button"
            aria-pressed={dq.id === qubit}
            aria-label={`Data qubit q${dq.id}`}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={dq.x} cy={dq.y} r="11" className={`fig-surf-data${dq.id === qubit ? ' is-selected' : ''}`} />
            <text x={dq.x} y={dq.y + 4} className="fig-surf-data-label">{dq.id}</text>
          </g>
        ))}
      </svg>

      <p className="fig12-label">Click a data qubit to see which checks read it, or focus the grid and use the arrow keys.</p>

      <dl className="fig12-readout">
        <div>
          <dt>Qubit q{qubit} is read by</dt>
          <dd className="is-key">
            {touching.map((s) => `${s.type}-check on {${s.qubits.join(',')}}`).join('; ')}
          </dd>
        </div>
        <div>
          <dt>Furthest neighbour it shares a check with</dt>
          <dd>one lattice step away, always</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Nine data qubits (hollow circles) and eight ancillas: four bulk checks (large
        circles, weight 4) and four boundary checks (small circles, weight 2).
        Every check a data qubit belongs to sits at most one step from it. The
        three qubit code has no such thing to say, because its one check
        spans the entire register.
      </p>
    </div>
  )
}
