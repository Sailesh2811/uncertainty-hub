import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the gate you asked for, and the gates the machine has to run instead.
 *
 * Every circuit in this course so far has assumed any qubit can interact with
 * any other. Almost no real machine works that way. Superconducting chips wire
 * each qubit to two or three neighbours, and a CNOT between two qubits that
 * are not neighbours does not exist as an instruction.
 *
 * What the compiler does instead is move one of them, with SWAP gates, until
 * the two are adjacent. That is why SWAP earns a place next to CNOT and CZ: it
 * is not an algorithmic tool, it is the cost of the layout.
 *
 * The number worth taking away is on screen. Each SWAP is three CNOTs on real
 * hardware, and every one of them is a two qubit gate with a two qubit error
 * rate, so a poorly routed circuit can be several times noisier than the same
 * algorithm on a better connected chip. Choosing where to place logical qubits
 * on a physical device is a real and active engineering problem.
 */

const LAYOUTS = [
  {
    id: 'line',
    label: 'A line',
    note: 'Each qubit talks to its neighbours only. Common, and the worst case for routing.',
    neighbours: (a, b) => Math.abs(a - b) === 1,
    hops: (a, b) => Math.abs(a - b) - 1,
  },
  {
    id: 'ring',
    label: 'A ring',
    note: 'The line, joined up. The far end is suddenly close, which is why layout choices matter.',
    neighbours: (a, b, n) => Math.abs(a - b) === 1 || Math.abs(a - b) === n - 1,
    hops: (a, b, n) => Math.min(Math.abs(a - b), n - Math.abs(a - b)) - 1,
  },
  {
    id: 'full',
    label: 'All to all',
    note: 'Every pair can interact directly. Trapped ion machines come close to this, and it is what every textbook circuit quietly assumes.',
    neighbours: () => true,
    hops: () => 0,
  },
]

const N = 6
const R = 78
const SIZE = 210
const O = SIZE / 2

export default function Routing() {
  const [layoutId, setLayoutId] = useState('line')
  const [a, setA] = useState(0)
  const [b, setB] = useState(4)

  const layout = LAYOUTS.find((l) => l.id === layoutId)
  const swaps = Math.max(0, layout.hops(a, b, N))
  const direct = layout.neighbours(a, b, N)
  const twoQubitGates = 1 + swaps * 3 * 2

  const pos = (i) => {
    if (layoutId === 'line') return { x: 20 + (i * (SIZE - 40)) / (N - 1), y: O }
    const ang = (i / N) * 2 * Math.PI - Math.PI / 2
    return { x: O + R * Math.cos(ang), y: O + R * Math.sin(ang) }
  }

  const edges = []
  for (let i = 0; i < N; i += 1) {
    for (let j = i + 1; j < N; j += 1) {
      if (layout.neighbours(i, j, N)) edges.push([i, j])
    }
  }

  return (
    <div className="fig6-panel fig-route">
      <div className="fig6-chips" role="group" aria-label="Connectivity">
        {LAYOUTS.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`fig6-chip${l.id === layoutId ? ' is-active' : ''}`}
            onClick={() => setLayoutId(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="fig-route-body">
        <svg viewBox={`0 0 ${SIZE} ${layoutId === 'line' ? 120 : SIZE}`} role="img" aria-label={`${layout.label} connectivity`}>
          {edges.map(([i, j]) => {
            const p = pos(i)
            const q = pos(j)
            const onPath = (i === a && j === b) || (i === b && j === a)
            return (
              <line
                key={`${i}-${j}`}
                className={`fig-route-edge${onPath && direct ? ' is-lit' : ''}`}
                x1={p.x}
                y1={layoutId === 'line' ? 60 : p.y}
                x2={q.x}
                y2={layoutId === 'line' ? 60 : q.y}
              />
            )
          })}
          {Array.from({ length: N }, (_, i) => {
            const p = pos(i)
            const cy = layoutId === 'line' ? 60 : p.y
            const role = i === a ? ' is-a' : i === b ? ' is-b' : ''
            return (
              <g key={i}>
                <circle className={`fig-route-node${role}`} cx={p.x} cy={cy} r="13" />
                <text className="fig-route-label" x={p.x} y={cy + 4} textAnchor="middle">q{i}</text>
              </g>
            )
          })}
        </svg>

        <div className="fig-route-controls">
          <label className="fig6-slider">
            <span>Control qubit: <b>q{a}</b></span>
            <input type="range" min="0" max={N - 1} step="1" value={a} onChange={(e) => setA(Number(e.target.value))} aria-valuetext={`qubit q${a}`} />
          </label>
          <label className="fig6-slider">
            <span>Target qubit: <b>q{b}</b></span>
            <input type="range" min="0" max={N - 1} step="1" value={b} onChange={(e) => setB(Number(e.target.value))} aria-valuetext={`qubit q${b}`} />
          </label>

          <dl className="fig6-readout">
            <div>
              <dt>Can they interact directly?</dt>
              <dd className={direct ? 'is-key' : ''}>{a === b ? 'same qubit' : direct ? 'yes' : 'no'}</dd>
            </div>
            <div>
              <dt>SWAPs needed, each way</dt>
              <dd>{swaps}</dd>
            </div>
            <div>
              <dt>Two qubit gates actually run</dt>
              <dd className="is-key">{a === b ? '0' : twoQubitGates}</dd>
            </div>
          </dl>
          <SettledReadout
            text={a === b
              ? 'Same qubit picked twice.'
              : `q${a} to q${b}: ${swaps} ${swaps === 1 ? 'SWAP' : 'SWAPs'} each way, ${twoQubitGates} two qubit gates run.`}
          />
        </div>
      </div>

      <p className="fig6-note">{layout.note}</p>

      <p className={`fig6-verdict${swaps > 0 ? '' : ' is-on'}`}>
        {a === b
          ? 'Pick two different qubits.'
          : swaps === 0
            ? 'Neighbours, so the one CNOT you wrote is the one CNOT that runs.'
            : `You wrote one CNOT. On this layout the machine runs ${twoQubitGates} two qubit gates: ${swaps} SWAPs in, the CNOT, and ${swaps} SWAPs back out, with each SWAP costing three CNOTs. Every one of them carries the same error rate.`}
      </p>
    </div>
  )
}
