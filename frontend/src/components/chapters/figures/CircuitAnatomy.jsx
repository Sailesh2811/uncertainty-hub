import { useState } from 'react'

/**
 * Fig. — how to read a circuit diagram, with the two numbers that matter.
 *
 * A reader arriving from the beginner track has seen circuits drawn as a row
 * of labelled boxes. On real work they meet a diagram with wires, columns and
 * multi qubit gates spanning several rows, and nobody ever explains the
 * grammar because it looks obvious to whoever drew it.
 *
 * So this figure is a labelled diagram rather than an instrument. Time runs
 * left to right, each wire is one qubit for the whole run, a column is one
 * moment, and gates in the same column happen together because they touch
 * different qubits.
 *
 * Width and depth are on screen because they are the two numbers quoted about
 * every circuit ever published. Width is how many qubits it needs, which is a
 * hardware question. Depth is how many moments it takes, which is a noise
 * question: every moment is time the qubits spend decohering, so a shallower
 * circuit of the same gates is a better circuit.
 */

const WIRES = 3
const COLS = 5

/* One gate per entry: [column, type, target wires, control wires]. */
const GATES = [
  { col: 0, type: 'H', wires: [0] },
  { col: 0, type: 'X', wires: [2] },
  { col: 1, type: 'CX', wires: [1], controls: [0] },
  { col: 2, type: 'H', wires: [1] },
  { col: 2, type: 'H', wires: [2] },
  { col: 3, type: 'CZ', wires: [2], controls: [0] },
  { col: 4, type: 'M', wires: [0] },
  { col: 4, type: 'M', wires: [1] },
  { col: 4, type: 'M', wires: [2] },
]

const LEFT = 44
const STEP = 62
const TOP = 26
const ROW = 44
const W = LEFT + COLS * STEP + 20
const H = TOP + WIRES * ROW + 10

const x = (col) => LEFT + col * STEP + STEP / 2
const y = (wire) => TOP + wire * ROW

const HINTS = [
  {
    id: 'wire',
    label: 'A wire',
    note: 'One qubit, for the whole run. It is not a physical wire and nothing travels along it: it is that qubit\'s life, drawn as a line.',
  },
  {
    id: 'moment',
    label: 'A column',
    note: 'One moment in time. Gates in the same column act at the same time, which they can do because they touch different qubits.',
  },
  {
    id: 'two',
    label: 'A two qubit gate',
    note: 'One gate, drawn across two wires. The filled dot is the control and the shape is the target. It is a single operation, not two.',
  },
  {
    id: 'depth',
    label: 'Depth and width',
    note: 'Width is how many qubits the circuit needs. Depth is how many moments it takes. Both are quoted for every published circuit, and depth is the one that costs you accuracy.',
  },
]

export default function CircuitAnatomy() {
  const [hint, setHint] = useState('wire')
  const active = HINTS.find((h) => h.id === hint)

  return (
    <div className="fig6-panel fig-anat">
      <div className="fig6-chips" role="group" aria-label="What to point out">
        {HINTS.map((h) => (
          <button
            key={h.id}
            type="button"
            className={`fig6-chip${h.id === hint ? ' is-active' : ''}`}
            onClick={() => setHint(h.id)}
          >
            {h.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="An annotated quantum circuit">
        {hint === 'moment' && Array.from({ length: COLS }, (_, cIdx) => (
          <rect
            key={cIdx}
            className="fig-anat-col"
            x={LEFT + cIdx * STEP + 4}
            y={TOP - 18}
            width={STEP - 8}
            height={WIRES * ROW + 4}
          />
        ))}

        {Array.from({ length: WIRES }, (_, wIdx) => (
          <g key={wIdx}>
            <line
              className={`fig-anat-wire${hint === 'wire' ? ' is-lit' : ''}`}
              x1={LEFT}
              y1={y(wIdx)}
              x2={W - 16}
              y2={y(wIdx)}
            />
            <text className="fig-anat-qlabel" x={LEFT - 10} y={y(wIdx) + 4} textAnchor="end">
              q{wIdx}
            </text>
          </g>
        ))}

        {GATES.map((g, i) => {
          const two = g.controls?.length
          const lit = (hint === 'two' && two) ? ' is-lit' : ''
          return (
            <g key={i}>
              {two && (
                <>
                  <line
                    className={`fig-anat-link${lit}`}
                    x1={x(g.col)}
                    y1={y(g.controls[0])}
                    x2={x(g.col)}
                    y2={y(g.wires[0])}
                  />
                  <circle className={`fig-anat-ctrl${lit}`} cx={x(g.col)} cy={y(g.controls[0])} r="5" />
                </>
              )}
              {g.type === 'CX' ? (
                <g className={`fig-anat-xor${lit}`}>
                  <circle cx={x(g.col)} cy={y(g.wires[0])} r="10" />
                  <line x1={x(g.col) - 10} y1={y(g.wires[0])} x2={x(g.col) + 10} y2={y(g.wires[0])} />
                  <line x1={x(g.col)} y1={y(g.wires[0]) - 10} x2={x(g.col)} y2={y(g.wires[0]) + 10} />
                </g>
              ) : (
                <>
                  <rect
                    className={`fig-anat-box${lit}${g.type === 'M' ? ' is-meas' : ''}`}
                    x={x(g.col) - 13}
                    y={y(g.wires[0]) - 13}
                    width="26"
                    height="26"
                    rx="3"
                  />
                  <text className="fig-anat-glyph" x={x(g.col)} y={y(g.wires[0]) + 5} textAnchor="middle">
                    {g.type === 'CZ' ? 'Z' : g.type}
                  </text>
                </>
              )}
            </g>
          )
        })}

        {hint === 'depth' && (
          <>
            <line className="fig-anat-span" x1={LEFT + 4} y1={H - 6} x2={W - 16} y2={H - 6} />
            <text className="fig-anat-span-label" x={(LEFT + W) / 2} y={H - 10} textAnchor="middle">
              depth 5
            </text>
          </>
        )}
      </svg>

      <dl className="fig6-readout">
        <div>
          <dt>Width, in qubits</dt>
          <dd className="is-key">{WIRES}</dd>
        </div>
        <div>
          <dt>Depth, in moments</dt>
          <dd className="is-key">{COLS}</dd>
        </div>
        <div>
          <dt>Gates in total</dt>
          <dd>{GATES.length}</dd>
        </div>
      </dl>

      <p className="fig6-verdict is-on">{active.note}</p>
    </div>
  )
}
