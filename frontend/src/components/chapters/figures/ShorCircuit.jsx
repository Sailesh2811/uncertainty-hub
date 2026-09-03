import { useState } from 'react'

/**
 * Fig. - the circuit, four stages, with the register drawn as two blocks
 * rather than as individual wires.
 *
 * Drawing every wire would be dishonest at this size. A run against N = 2048
 * bit RSA has about six thousand of them, and the modular multiplication block
 * is not a gate at all: it is a compiled arithmetic circuit with billions of
 * Toffolis inside. So the counting register is one bus and the work register
 * is another, and the block that does the arithmetic is drawn as a box with
 * its cost written on it.
 *
 * The stages are stepped rather than shown at once because each one leaves the
 * register in a state with a name, and the names are what the chapter uses.
 * Even spread, then correlated pair, then comb, then peaks.
 */

const STAGES = [
  {
    id: 'spread',
    label: 'Hadamards',
    title: 'Every exponent at once',
    body: 'One Hadamard per counting qubit. The counting register now holds an equal superposition of every x from 0 to 2^n minus 1, and the work register holds the number 1.',
    state: 'sum over x of |x> |1>',
  },
  {
    id: 'arith',
    label: 'Modular exponentiation',
    title: 'The expensive block',
    body: 'Counting qubit j controls multiplication of the work register by a raised to 2^j, modulo N. Running the ladder leaves a^x mod N in the work register on the branch where the counting register holds x. This is n multiplications, not 2^n, and it is over ninety percent of the circuit.',
    state: 'sum over x of |x> |a^x mod N>',
  },
  {
    id: 'comb',
    label: 'The work register drops out',
    title: 'A comb with a random offset',
    body: 'The work register is never used again, so whether it is measured or simply left alone the counting register behaves as if one residue came back. What is left is an even superposition of exponents spaced r apart, starting somewhere unknown.',
    state: 'sum over j of |x0 + j r>',
  },
  {
    id: 'qft',
    label: 'Inverse QFT',
    title: 'Spacing becomes position',
    body: 'The inverse quantum Fourier transform maps a comb of spacing r onto peaks of spacing 2^n over r. The unknown offset only changes phases, so the peaks land in the same place whatever the offset was. Measuring now returns an integer near a multiple of 2^n over r.',
    state: 'peaks at k close to s 2^n / r',
  },
]

const W = 360
const H = 130
const TOP = 38
const BOTTOM = 92

export default function ShorCircuit() {
  const [step, setStep] = useState(0)
  const stage = STAGES[step]

  const on = (id) => STAGES.findIndex((s) => s.id === id) <= step

  return (
    <div className="fig12-panel fig-shor-circuit">
      <svg viewBox={`0 0 ${W} ${H}`} className="fig-shor-circuit-svg" role="img" aria-label="Shor's algorithm circuit">
        <text className="fig12-axis-label" x="4" y={TOP - 12}>counting, n qubits</text>
        <text className="fig12-axis-label" x="4" y={BOTTOM - 12}>work, m qubits</text>

        <line className="fig-shor-bus" x1="4" y1={TOP} x2={W - 40} y2={TOP} />
        <line className="fig-shor-bus" x1="4" y1={BOTTOM} x2={W - 40} y2={BOTTOM} />

        {/* Hadamards on the counting bus. */}
        <g className={`fig-shor-stage${on('spread') ? ' is-on' : ''}`}>
          <rect className="fig-shor-box" x="56" y={TOP - 13} width="30" height="26" rx="3" />
          <text className="fig-shor-glyph" x="71" y={TOP + 4}>H</text>
        </g>

        {/* The arithmetic block, spanning both buses. */}
        <g className={`fig-shor-stage${on('arith') ? ' is-on' : ''}`}>
          <line className="fig-shor-link" x1="150" y1={TOP} x2="150" y2={BOTTOM} />
          <circle className="fig-shor-dot" cx="150" cy={TOP} r="4" />
          <rect className="fig-shor-box is-wide" x="112" y={BOTTOM - 15} width="76" height="30" rx="3" />
          <text className="fig-shor-glyph" x="150" y={BOTTOM + 4}>y to a^x y mod N</text>
        </g>

        {/* The work register leaving the story. */}
        <g className={`fig-shor-stage${on('comb') ? ' is-on' : ''}`}>
          <rect className="fig-shor-box" x="212" y={BOTTOM - 13} width="30" height="26" rx="3" />
          <text className="fig-shor-glyph" x="227" y={BOTTOM + 4}>M</text>
        </g>

        {/* Inverse QFT and the read out. */}
        <g className={`fig-shor-stage${on('qft') ? ' is-on' : ''}`}>
          <rect className="fig-shor-box is-wide" x="256" y={TOP - 15} width="56" height="30" rx="3" />
          <text className="fig-shor-glyph" x="284" y={TOP + 4}>QFT inverse</text>
          <rect className="fig-shor-box" x="322" y={TOP - 13} width="30" height="26" rx="3" />
          <text className="fig-shor-glyph" x="337" y={TOP + 4}>M</text>
        </g>
      </svg>

      <div className="fig12-chips" role="group" aria-label="Step through the circuit">
        {STAGES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`fig12-chip${i === step ? ' is-active' : ''}${i < step ? ' is-done' : ''}`}
            onClick={() => setStep(i)}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Stage</dt>
          <dd className="is-key">{stage.title}</dd>
        </div>
        <div>
          <dt>Register holds</dt>
          <dd>{stage.state}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">{stage.body}</p>

      <p className="fig12-note">
        Only the last stage is quantum Fourier work, and it is the cheapest part
        of the circuit: about n squared gates against the cube in the
        arithmetic. The transform gets the credit and the multiplier does the
        labour, which is the opposite of how the algorithm is usually described.
      </p>
    </div>
  )
}
