import { useState } from 'react'
import { circuitOf, run, allStates } from './registerMath.js'
import { rng, draw } from './twoQubitMath.js'
import { DISTRIBUTE, DECODE, MESSAGES, messageFor, readWires } from './superdense.js'

/**
 * Fig. — the whole protocol, run for real.
 *
 * Everything before this has taken one stage at a time. Here it runs end to
 * end on the same engine the sandbox uses: pick a message, run a batch of
 * shots, and read what Bob got.
 *
 * The counter exists to make one point that a single run cannot. Chapter 4
 * spent a part on the fact that quantum results are frequencies and one shot
 * is noise, and this is the exception that proves the rule: with a perfect
 * pair every single shot returns the message exactly, so the histogram is one
 * bar at 100%. There is nothing statistical about a working superdense
 * transmission, which is what makes it a communication protocol rather than a
 * sampling procedure.
 */

const SHOTS = 200

export default function FullProtocol() {
  const [bits, setBits] = useState('10')
  const [seed, setSeed] = useState(3)

  const msg = messageFor(bits)
  const result = run(circuitOf(2, [...DISTRIBUTE, ...msg.gates, ...DECODE]))
  const states = allStates(result, 2)
  const probs = states.map((s) => s.prob)

  const next = rng(seed)
  const counts = { '00': 0, '01': 0, '10': 0, '11': 0 }
  for (let i = 0; i < SHOTS; i += 1) counts[readWires(draw(probs, next))] += 1

  const correct = counts[bits]

  return (
    <div className="fig6-panel fig-full">
      <div className="fig6-chips">
        <span className="fig6-label is-inline">Message</span>
        {MESSAGES.map((m) => (
          <button
            key={m.bits}
            type="button"
            className={`fig6-chip${m.bits === bits ? ' is-active' : ''}`}
            onClick={() => setBits(m.bits)}
          >
            {m.bits}
          </button>
        ))}
        <button type="button" className="fig6-btn" onClick={() => setSeed((s) => s + 1)}>
          Run {SHOTS} more
        </button>
      </div>

      <div className="fig-full-lanes">
        {[
          { who: 'Distribute', gates: ['H q0', 'CNOT q0 to q1'], note: 'Before the message exists' },
          { who: 'Alice encodes', gates: msg.gateLabel === 'nothing' ? ['nothing'] : msg.gateLabel.split(' then ').map((g) => `${g} q0`), note: 'On her wire only' },
          { who: 'Send q0', gates: ['one qubit travels'], note: 'The whole transmission' },
          { who: 'Bob decodes', gates: ['CNOT q0 to q1', 'H q0', 'read both'], note: 'The distribution circuit, reversed' },
        ].map((lane) => (
          <div className="fig-full-lane" key={lane.who}>
            <p className="fig6-label">{lane.who}</p>
            <ol className="fig6-track">
              {lane.gates.map((g) => (
                <li key={g} className="fig6-node">{g}</li>
              ))}
            </ol>
            <p className="fig6-note">{lane.note}</p>
          </div>
        ))}
      </div>

      <div className="fig-full-counts">
        {Object.entries(counts).map(([k, v]) => (
          <div className={`fig-full-count${k === bits ? ' is-target' : ''}`} key={k}>
            <span className="fig-full-count-key">{k}</span>
            <span className="fig-full-count-track">
              <span className="fig-full-count-fill" style={{ width: `${(v / SHOTS) * 100}%` }} />
            </span>
            <span className="fig-full-count-val">{v}</span>
          </div>
        ))}
      </div>

      <dl className="fig6-readout">
        <div>
          <dt>Shots that returned the message</dt>
          <dd className="is-key">{correct} of {SHOTS}</dd>
        </div>
        <div>
          <dt>Qubits sent per message</dt>
          <dd>1</dd>
        </div>
        <div>
          <dt>Classical bits delivered</dt>
          <dd>2</dd>
        </div>
      </dl>

      <p className="fig6-verdict is-on">
        Every shot, every time. A working superdense channel is not a
        statistical procedure: the four Bell states are perfectly
        distinguishable, so Bob is certain rather than merely confident, and
        running more shots changes nothing.
      </p>
    </div>
  )
}
