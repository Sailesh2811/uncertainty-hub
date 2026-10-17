import { useState } from 'react'
import { circuitOf, run } from './registerMath.js'
import { qftProgram, prepareSteps, turnsOnQubit } from './fourier.js'

/**
 * Fig. — the circuit, one gate at a time, with every wire's dial live.
 *
 * The QFT circuit is the first one in the course a reader cannot hold in their
 * head, and a static diagram of it teaches almost nothing: it is a triangle of
 * controlled rotations, and the triangle is the answer to a question the
 * reader has not asked yet.
 *
 * So the figure is a stepper and the dials are the point. Each gate is applied
 * and the reader watches which wire moves. A Hadamard swings one dial to a
 * half turn or none, setting the first binary digit. Each controlled rotation
 * then nudges that same dial by a smaller amount, adding one more digit, and
 * the target dial creeps towards its final position while the others sit
 * still.
 *
 * The target column of the running gate is called out in words because the
 * whole difficulty of reading this circuit is keeping track of which qubit is
 * being finished and which is only lending a bit to it.
 *
 * The swaps at the end are included rather than hidden. They do not change any
 * physics and they are the single most confusing thing about the diagram, so
 * part 06 is about them and this figure has to show them happening.
 */
export default function QftCircuit() {
  const [n, setN] = useState(3)
  const [x, setX] = useState(5)
  const [at, setAt] = useState(0)

  const size = 2 ** n
  const value = Math.min(x, size - 1)
  const program = qftProgram(n)
  const done = Math.min(at, program.length)

  const steps = [...prepareSteps(value, n), ...program.slice(0, done).map((op) => op.step)]
  const result = run(circuitOf(n, steps))

  const dials = Array.from({ length: n }, (_, q) => {
    const r = result.reducedStates[q]
    const inPlane = Math.hypot(r.x, r.y)
    return {
      q,
      deg: ((Math.atan2(r.y, r.x) * 180) / Math.PI + 360) % 360,
      spread: inPlane,
    }
  })

  const current = done > 0 ? program[done - 1] : null
  const next = done < program.length ? program[done] : null

  const reset = (nextN) => {
    setN(nextN)
    setX((v) => Math.min(v, 2 ** nextN - 1))
    setAt(0)
  }

  return (
    <div className="fig10-panel fig-qft-circuit">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b></span>
        <input type="range" min="2" max="4" value={n} onChange={(e) => reset(Number(e.target.value))} aria-valuetext={`n ${n} qubits`} />
      </label>

      <label className="fig10-slider">
        <span>Input x = <b>{value}</b></span>
        <input
          type="range"
          min="0"
          max={size - 1}
          value={value}
          onChange={(e) => { setX(Number(e.target.value)); setAt(0) }}
          aria-valuetext={`x ${value}`}
        />
      </label>

      <div className="fig10-chips">
        <button type="button" className="fig10-btn" onClick={() => setAt(0)} disabled={done === 0}>
          Reset
        </button>
        <button
          type="button"
          className="fig10-btn"
          onClick={() => setAt((v) => Math.max(0, v - 1))}
          disabled={done === 0}
        >
          Back
        </button>
        <button
          type="button"
          className="fig10-btn is-primary"
          onClick={() => setAt((v) => Math.min(program.length, v + 1))}
          disabled={done >= program.length}
        >
          {next ? `Apply ${next.label}` : 'Done'}
        </button>
        <span className="fig10-counter">{done} of {program.length} gates</span>
      </div>

      <ol className="fig10-track fig-qft-program">
        {program.map((op) => (
          <li key={op.i}>
            <button
              type="button"
              className={`fig10-node${op.i < done ? ' is-done' : ''}${op.i === done ? ' is-gate' : ''}`}
              onClick={() => setAt(op.i + 1)}
            >
              {op.label}
              <em>
                {op.kind === 'H' && ` q${op.target}`}
                {op.kind === 'CP' && ` q${op.target} from q${op.partner}`}
                {op.kind === 'SWAP' && ` q${op.target}, q${op.partner}`}
              </em>
            </button>
          </li>
        ))}
      </ol>

      <div className="fig-qft-dials">
        {dials.map((d) => (
          <div
            className={`fig-qft-dial${current && current.target === d.q ? ' is-active' : ''}`}
            key={d.q}
          >
            <span className="fig-qft-dial-name">q{d.q}</span>
            <svg viewBox="-17 -17 34 34" aria-hidden="true">
              <circle className="fig-qft-dial-ring" cx="0" cy="0" r="15" />
              <line
                className="fig-qft-dial-hand"
                x1="0"
                y1="0"
                x2={(Math.cos((d.deg * Math.PI) / 180) * 13).toFixed(1)}
                y2={(Math.sin((d.deg * Math.PI) / 180) * 13).toFixed(1)}
                style={{ opacity: d.spread < 0.05 ? 0.15 : 1 }}
              />
              <circle className="fig-qft-dial-pin" cx="0" cy="0" r="2" />
            </svg>
            <span className="fig-qft-dial-deg">
              {d.spread < 0.05 ? 'no phase yet' : `${Math.round(d.deg)}°`}
            </span>
          </div>
        ))}
      </div>
      <p className="fig10-label">
        A dial is greyed out until its wire has been spread by a Hadamard. A
        wire sitting at |0&#10217; or |1&#10217; has no phase to show.
      </p>

      <dl className="fig10-readout">
        <div>
          <dt>Last gate</dt>
          <dd className="is-key">{current ? current.label : 'none yet'}</dd>
        </div>
        <div>
          <dt>What it did</dt>
          <dd>
            {!current && 'The register still holds x as plain bits.'}
            {current?.kind === 'H' && `Spread q${current.target} and wrote its first binary digit.`}
            {current?.kind === 'CP' && `Added one finer digit to q${current.target}, taken from q${current.partner}.`}
            {current?.kind === 'SWAP' && `Exchanged q${current.target} and q${current.partner}. No phase changed.`}
          </dd>
        </div>
        <div>
          <dt>Gates so far</dt>
          <dd>{done}</dd>
        </div>
      </dl>

      <p className="fig10-verdict is-on">
        {done === 0 && 'Nothing has run. The register holds x written as ordinary bits, and no wire has a phase at all.'}
        {done > 0 && done < program.length && 'Watch one dial at a time. A Hadamard swings it to a half turn or leaves it flat, and each controlled rotation after that nudges the same dial by half as much again, adding one more binary digit to its angle.'}
        {done === program.length && `Every wire now holds its own fraction of a turn: q${n - 1} the coarsest, q0 the finest. That is the product form from part 03, built by ${program.length} gates.`}
      </p>

      <p className="fig10-note">
        Compare the finished dials against the fractions in part 04. Wire q0
        should read {(turnsOnQubit(value, n - 1) * 360).toFixed(0)} degrees, which is
        the full binary expansion of x, and each wire above it exactly half of
        the one below.
      </p>
    </div>
  )
}
