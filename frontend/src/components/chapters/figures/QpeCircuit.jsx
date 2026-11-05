import { useState } from 'react'
import { qpeProgram, countingProbs, bestEstimate } from './qpe.js'

// Display only: the program labels a controlled power as "U^2". Render the
// exponent as Unicode superscript digits so no raw caret reaches the page
// (the module that builds the labels is shared with the lab and unchanged).
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const glyph = (s) => s.replace(/\^(\d+)/g, (_, d) => [...d].map((c) => SUP[c]).join(''))

/**
 * Fig. — the whole circuit, one gate at a time.
 *
 * The circuit is the four sentences of part 05 drawn as a picture, and the
 * reason it is a stepper rather than a diagram is that three of the four
 * stages produce no visible change at all. Spread, kick and the first half of
 * the decode all leave the counting register uniformly random. A reader
 * shown only the final histogram has no way to see where the answer came
 * from; a reader who steps through it watches a flat bar chart stay flat for
 * eleven gates and then collapse onto one bar in the last three.
 *
 * The gates come from lib/quantum/phaseEstimation.js, which is the module the
 * lab at the foot of this chapter runs, and the bars come from simulating the
 * prefix of that same list. So the picture and the numbers cannot disagree
 * with each other or with the lab.
 *
 * The stage chips jump to the first gate of a stage. That is the control most
 * readers actually want, because the interesting moments are the boundaries.
 */
const PHASES = [
  { phi: 0.25, label: 'phi = 0.250' },
  { phi: 0.625, label: 'phi = 0.625' },
  { phi: 0.3, label: 'phi = 0.300' },
]

const STAGE_TEXT = {
  prepare: 'Prepare the eigenvector. One X, because |1⟩ is the eigenvector of the phase gate U.',
  spread: 'Open the counting register. A Hadamard on each counting qubit puts it in an even superposition, so every one of them has a |1⟩ branch for U to act on.',
  kick: 'Write the phase. Counting qubit j controls U applied 2ʲ times, so it picks up an angle of 2ʲ times phi. Nothing here changes any probability.',
  decode: 'Read it back. The inverse Fourier transform turns the set of angles into a number, and only in these last gates does the histogram move.',
}

export default function QpeCircuit() {
  const [pick, setPick] = useState(0)
  const [step, setStep] = useState(0)
  const { phi } = PHASES[pick]
  const n = 3

  const program = qpeProgram(phi, n)
  const at = Math.min(step, program.length)
  const probs = countingProbs(phi, n, at)
  const estimate = bestEstimate(phi, n)
  const current = program[Math.min(at, program.length - 1)]
  const stage = at === 0 ? 'prepare' : program[at - 1].stage
  const peak = Math.max(...probs.map((p) => p.p))

  const wires = n + 1
  const colW = 30
  const rowH = 26
  const left = 34
  const width = left + program.length * colW + 14
  const height = wires * rowH + 12

  const y = (q) => 10 + (wires - 1 - q) * rowH
  const x = (i) => left + i * colW + colW / 2

  return (
    <div className="fig11-panel">
      <div className="fig11-chips" role="group" aria-label="Which phase to estimate">
        {PHASES.map((p, i) => (
          <button
            key={p.phi}
            type="button"
            className={`fig11-chip${i === pick ? ' is-active' : ''}`}
            onClick={() => { setPick(i); setStep(0) }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="fig-qpe-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} className="fig-qpe-circuit" role="img" aria-label="Phase estimation circuit">
          {Array.from({ length: wires }, (_, q) => (
            <g key={q}>
              <text className="fig-qpe-wire-label" x="4" y={y(q) + 3}>
                {q === n ? '|u⟩' : `q${q}`}
              </text>
              <line className="fig-qpe-wire" x1={left - 4} y1={y(q)} x2={width - 6} y2={y(q)} />
            </g>
          ))}

          {program.map((op) => {
            const done = op.i < at
            const isNow = op.i === at - 1
            const cls = `fig-qpe-gate${done ? ' is-done' : ''}${isNow ? ' is-now' : ''}`
            const cx = x(op.i)

            if (op.kind === 'SWAP') {
              return (
                <g key={op.i} className={cls}>
                  <line className="fig-qpe-link" x1={cx} y1={y(op.target)} x2={cx} y2={y(op.partner)} />
                  <text className="fig-qpe-glyph" x={cx} y={y(op.target) + 4}>x</text>
                  <text className="fig-qpe-glyph" x={cx} y={y(op.partner) + 4}>x</text>
                </g>
              )
            }

            if (op.kind === 'CP') {
              return (
                <g key={op.i} className={cls}>
                  <line className="fig-qpe-link" x1={cx} y1={y(op.target)} x2={cx} y2={y(op.partner)} />
                  <circle className="fig-qpe-dot" cx={cx} cy={y(op.partner)} r="3.2" />
                  <rect className="fig-qpe-box" x={cx - 11} y={y(op.target) - 8} width="22" height="16" rx="2" />
                  <text className="fig-qpe-glyph" x={cx} y={y(op.target) + 4}>{glyph(op.label)}</text>
                </g>
              )
            }

            return (
              <g key={op.i} className={cls}>
                <rect className="fig-qpe-box" x={cx - 9} y={y(op.target) - 8} width="18" height="16" rx="2" />
                <text className="fig-qpe-glyph" x={cx} y={y(op.target) + 4}>{glyph(op.label)}</text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="fig11-chips" role="group" aria-label="Step through the circuit">
        <button
          type="button"
          className="fig11-btn"
          onClick={() => setStep(0)}
          disabled={at === 0}
        >
          Reset
        </button>
        <button
          type="button"
          className="fig11-btn"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={at === 0}
        >
          Back
        </button>
        <button
          type="button"
          className="fig11-btn"
          onClick={() => setStep((s) => Math.min(program.length, s + 1))}
          disabled={at === program.length}
        >
          Next gate
        </button>
        <button
          type="button"
          className="fig11-btn"
          onClick={() => setStep(program.length)}
          disabled={at === program.length}
        >
          Run to the end
        </button>
        <span className="fig11-label is-inline">
          gate <b>{at}</b> of {program.length}
        </span>
      </div>

      <div className="fig-qpe-bars" role="img" aria-label="Counting register distribution">
        {probs.map(({ k, p }) => (
          <div className="fig-qpe-bar-col" key={k}>
            <div className="fig-qpe-bar-track">
              <span
                className={`fig-qpe-bar${at === program.length && k === estimate.k ? ' is-peak' : ''}`}
                style={{ height: `${(p / Math.max(peak, 1e-9)) * 100}%` }}
              />
            </div>
            <span className="fig-qpe-bar-tick">{k.toString(2).padStart(n, '0')}</span>
          </div>
        ))}
      </div>
      <p className="fig11-label">
        Probability of each counting register outcome, at this point in the circuit.
      </p>

      <dl className="fig11-readout">
        <div>
          <dt>Stage</dt>
          <dd className="is-key">{stage}</dd>
        </div>
        <div>
          <dt>Next gate</dt>
          <dd>{at === program.length ? 'none, the circuit is finished' : `${glyph(current.label)} on q${current.target}`}</dd>
        </div>
        <div>
          <dt>Most likely outcome</dt>
          <dd>{probs.reduce((a, b) => (b.p > a.p ? b : a)).k.toString(2).padStart(n, '0')}</dd>
        </div>
        <div>
          <dt>Correct answer</dt>
          <dd>{estimate.k.toString(2).padStart(n, '0')}, meaning phi is about {estimate.value.toFixed(3)}</dd>
        </div>
      </dl>

      <p className="fig11-verdict is-on">{STAGE_TEXT[stage]}</p>

      <p className="fig11-note">
        Step from the first gate to the last and watch the bars. They are level
        for the whole of the spread and the whole of the kickback, because a
        phase is not a probability. The histogram only moves inside the inverse
        transform, which is the step that converts one into the other.
      </p>
    </div>
  )
}
