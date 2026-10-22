import { useState } from 'react'

/**
 * Fig. — the protocol as a circuit, with the line nothing quantum crosses.
 *
 * Three wires, and the thing worth drawing that a plain circuit diagram never
 * shows is the boundary. Alice can touch q0 and q1. Bob can touch q2. The only
 * thing that crosses between them after the pair is distributed is two
 * classical bits, and the figure draws that as a different kind of line on
 * purpose.
 *
 * Once the boundary is on the page, several of the chapter's claims stop
 * needing an argument. Bob's correction cannot happen before the bits arrive
 * because it is conditioned on them. Nothing quantum travels at the moment of
 * the measurement. And the protocol is manifestly local at every step, which
 * is the honest reply to the word teleportation.
 */

const STAGES = [
  {
    id: 'share',
    label: 'Share a pair',
    note: 'H and CNOT on q1 and q2 make a Bell pair. Alice keeps q1, Bob takes q2, and they can be any distance apart from here on. This happens before the state to send even exists.',
    gates: [{ col: 1, wire: 1, type: 'H' }, { col: 2, wire: 2, type: 'X', ctrl: 1 }],
  },
  {
    id: 'load',
    label: 'Load the state',
    note: 'The unknown state |ψ⟩ arrives on q0. Alice does not know what it is and must not measure it to find out, which is the whole difficulty.',
    gates: [{ col: 0, wire: 0, type: 'ψ' }],
  },
  {
    id: 'bell',
    label: 'Alice measures',
    note: 'CNOT from q0 to q1, then H on q0, then read both. This is the superdense coding decoder aimed at a pair that was never built, and it projects the three qubits onto one of four branches.',
    gates: [{ col: 3, wire: 1, type: 'X', ctrl: 0 }, { col: 4, wire: 0, type: 'H' },
      { col: 5, wire: 0, type: 'M' }, { col: 5, wire: 1, type: 'M' }],
  },
  {
    id: 'send',
    label: 'Send two bits',
    note: 'Two ordinary classical bits cross the gap, by radio or fibre or post. Nothing quantum travels here, and nothing travels faster than light.',
    gates: [],
    bits: true,
  },
  {
    id: 'fix',
    label: 'Bob corrects',
    note: 'X if Alice\'s q1 read 1, then Z if her q0 read 1. Two bits select one of four corrections, and Bob\'s qubit becomes |ψ⟩ exactly.',
    gates: [{ col: 6, wire: 2, type: 'X', classical: true }, { col: 7, wire: 2, type: 'Z', classical: true }],
  },
]

const LEFT = 46
const STEP = 54
const COLS = 8
const TOP = 30
const ROW = 42
const W = LEFT + COLS * STEP + 30
const H = TOP + 3 * ROW + 34

const x = (col) => LEFT + col * STEP + STEP / 2
const y = (wire) => TOP + wire * ROW

export default function TeleportCircuit() {
  const [stage, setStage] = useState(STAGES.length - 1)

  const shown = STAGES.slice(0, stage + 1)
  const gates = shown.flatMap((s) => s.gates)
  const bitsSent = shown.some((s) => s.bits)

  return (
    <div className="fig8-panel fig-tc">
      <div className="fig8-chips" role="group" aria-label="Stage">
        {STAGES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`fig8-chip${i === stage ? ' is-active' : ''}${i < stage ? ' is-done' : ''}`}
            onClick={() => setStage(i)}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The teleportation circuit">
        {/* The boundary between the two laboratories. Everything above it is
            Alice's and everything below is Bob's. */}
        <line className="fig-tc-divide" x1="8" y1={y(1) + ROW / 2} x2={W - 8} y2={y(1) + ROW / 2} />
        <text className="fig-tc-side" x="10" y={y(1) + ROW / 2 - 6}>Alice</text>
        <text className="fig-tc-side" x="10" y={y(1) + ROW / 2 + 15}>Bob</text>

        {[0, 1, 2].map((w) => (
          <g key={w}>
            <line className="fig-tc-wire" x1={LEFT} y1={y(w)} x2={W - 20} y2={y(w)} />
            <text className="fig-tc-label" x={LEFT - 10} y={y(w) + 4} textAnchor="end">
              q{w}
            </text>
          </g>
        ))}

        {bitsSent && (
          <>
            <path
              className="fig-tc-bits"
              d={`M ${x(5)} ${y(1) + 12} L ${x(5)} ${y(2) - 16} L ${x(6) - 14} ${y(2) - 16}`}
            />
            <text className="fig-tc-bits-label" x={x(5) + 6} y={y(2) - 20}>
              two classical bits
            </text>
          </>
        )}

        {gates.map((g, i) => (
          <g key={i}>
            {g.ctrl !== undefined && (
              <>
                <line className="fig-tc-link" x1={x(g.col)} y1={y(g.ctrl)} x2={x(g.col)} y2={y(g.wire)} />
                <circle className="fig-tc-ctrl" cx={x(g.col)} cy={y(g.ctrl)} r="4.5" />
              </>
            )}
            {g.type === 'X' && g.ctrl !== undefined ? (
              <g className="fig-tc-xor">
                <circle cx={x(g.col)} cy={y(g.wire)} r="9" />
                <line x1={x(g.col) - 9} y1={y(g.wire)} x2={x(g.col) + 9} y2={y(g.wire)} />
                <line x1={x(g.col)} y1={y(g.wire) - 9} x2={x(g.col)} y2={y(g.wire) + 9} />
              </g>
            ) : (
              <>
                <rect
                  className={`fig-tc-box${g.type === 'M' ? ' is-meas' : ''}${g.classical ? ' is-classical' : ''}`}
                  x={x(g.col) - 12}
                  y={y(g.wire) - 12}
                  width="24"
                  height="24"
                  rx="3"
                />
                <text className="fig-tc-glyph" x={x(g.col)} y={y(g.wire) + 5} textAnchor="middle">
                  {g.type}
                </text>
              </>
            )}
          </g>
        ))}
      </svg>

      <p className="fig8-note">{STAGES[stage].note}</p>

      <p className={`fig8-verdict${stage === STAGES.length - 1 ? ' is-on' : ''}`}>
        {stage === STAGES.length - 1
          ? 'Read the diagram against the boundary. Every gate sits entirely on one side of it, and the only thing that ever crosses after the pair is shared is the dashed line carrying two classical bits.'
          : 'Step forward and watch which side of the line each gate lands on.'}
      </p>
    </div>
  )
}
