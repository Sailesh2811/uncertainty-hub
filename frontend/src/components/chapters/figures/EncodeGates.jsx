import { useState } from 'react'
import { circuitOf, run, populated, entanglementProfile } from './registerMath.js'
import { DISTRIBUTE, MESSAGES, messageFor } from './superdense.js'

/**
 * Fig. — four local gates, four globally different states.
 *
 * Chapter 5 showed this as the payoff of an entanglement chapter and moved on.
 * Here it is the mechanism, so the figure shows the amplitudes rather than the
 * names, and adds the two readings that make the trick work.
 *
 * The first is that Alice touches one wire and the pair as a whole moves to a
 * different Bell state. Local action, global consequence, which is only
 * possible because the state was not two separate states to begin with.
 *
 * The second is the row underneath. Alice's own qubit is maximally mixed for
 * all four messages, before and after her gate, so nothing she did is visible
 * where she did it. The information is in the relationship, which is why
 * exactly one qubit still has to travel.
 */

export default function EncodeGates() {
  const [bits, setBits] = useState('01')
  const [applied, setApplied] = useState(true)

  const msg = messageFor(bits)
  const steps = applied ? [...DISTRIBUTE, ...msg.gates] : DISTRIBUTE
  const result = run(circuitOf(2, steps))
  const profile = entanglementProfile(result, 2)

  return (
    <div className="fig6-panel fig-enc">
      <div className="fig6-chips">
        <span className="fig6-label is-inline">Alice wants to send</span>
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
      </div>

      <ol className="fig6-track">
        <li className="fig6-node is-start">|00⟩</li>
        <li className="fig6-node is-done">H on q0</li>
        <li className="fig6-node is-done">CNOT q0 to q1</li>
        <li className={`fig6-node${applied ? ' is-gate' : ' is-none'}`}>
          {msg.gateLabel === 'nothing' ? 'nothing on q0' : `${msg.gateLabel} on q0`}
        </li>
      </ol>

      <table className="fig6-table fig-enc-table">
        <thead>
          <tr>
            <th scope="col">Message</th>
            <th scope="col">Alice applies</th>
            <th scope="col">The pair becomes</th>
            <th scope="col">Amplitudes</th>
          </tr>
        </thead>
        <tbody>
          {MESSAGES.map((m) => {
            const r = run(circuitOf(2, [...DISTRIBUTE, ...m.gates]))
            const t = populated(r, 2)
            return (
              <tr key={m.bits} className={m.bits === bits ? 'is-current' : ''}>
                <th scope="row">{m.bits}</th>
                <td>{m.gateLabel}</td>
                <td className="is-key">{m.bell}</td>
                <td>
                  {t.map((s) => `${s.amp.re > 0 ? '+' : '−'}${Math.abs(s.amp.re).toFixed(2)} |${s.label}⟩`).join('  ')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="fig6-chips">
        <button
          type="button"
          className={`fig6-btn${applied ? '' : ' is-primary'}`}
          onClick={() => setApplied((v) => !v)}
        >
          {applied ? 'Take the gate back off' : 'Apply Alice\'s gate'}
        </button>
      </div>

      <div className="fig-enc-local">
        {['Alice, q0', 'Bob, q1'].map((who, q) => (
          <div className="fig-enc-local-row" key={who}>
            <span className="fig6-label is-inline">{who}</span>
            <span className="fig-enc-local-bar">
              <span className="fig-enc-local-fill" style={{ width: `${(1 - profile[q]) * 100}%` }} />
            </span>
            <span className="fig-enc-local-val">
              {profile[q] > 0.999 ? 'no state of its own' : `arrow length ${(1 - profile[q]).toFixed(2)}`}
            </span>
          </div>
        ))}
      </div>

      <p className="fig6-verdict is-on">
        The pair moved between four states that a joint measurement can tell
        apart perfectly, and Alice only ever touched q0. Both bars stay empty
        for every message, so neither qubit on its own carries a trace of what
        she chose. That is the whole reason one of them still has to travel.
      </p>

      <p className="fig6-note">
        Terms are shown with q1 written first, as the simulator labels them, so
        |01⟩ here means q0 = 1 and q1 = 0.
      </p>
    </div>
  )
}
