import { useState } from 'react'
import { GATES, cmul, cadd, abs2 } from './gateMath.js'
import { KETS, BELL, applyOn, probs4, fmt4, name4 } from './twoQubitMath.js'

/**
 * Fig. — two classical bits carried by one qubit, using a pair shared earlier.
 *
 * The chapter needs a payoff, and it needs one that fits in two qubits.
 * Teleportation is the famous answer and it needs three, so this figure uses
 * superdense coding instead: the same idea from the other side, and every
 * piece of it has already been built.
 *
 * The whole protocol is the previous figures rearranged. Alice and Bob share a
 * Φ+ pair. Alice applies one of four local gates, which is exactly the table
 * from the Bell states figure, and the pair becomes one of the four Bell
 * states. She sends her single qubit to Bob, who now holds both halves and can
 * tell the four apart with certainty, because they are orthogonal.
 *
 * Two things are worth watching. Alice touched only her own qubit and moved
 * the pair between four globally distinguishable states, which is what makes
 * this work. And the pair is used up: to send two more bits they need a fresh
 * one, which is what "entanglement is a resource" means in practice.
 */

const MESSAGES = [
  { bits: '00', gate: null, label: 'do nothing', becomes: 'Φ+' },
  { bits: '01', gate: GATES.X, label: 'apply X', becomes: 'Ψ+' },
  { bits: '10', gate: GATES.Z, label: 'apply Z', becomes: 'Φ−' },
  { bits: '11', gate: 'ZX', label: 'apply Z then X', becomes: 'Ψ−' },
]

function encode(message) {
  let psi = BELL['Φ+']
  if (message.gate === 'ZX') {
    psi = applyOn(GATES.Z, 'A', psi)
    psi = applyOn(GATES.X, 'A', psi)
  } else if (message.gate) {
    psi = applyOn(message.gate, 'A', psi)
  }
  return psi
}

/** Bob's readout: the four Bell states are orthogonal, so this is exact. */
function bellReadout(psi) {
  return Object.entries(BELL).map(([label, v]) => {
    let ip = { re: 0, im: 0 }
    for (let k = 0; k < 4; k += 1) {
      ip = cadd(ip, cmul({ re: v[k].re, im: -v[k].im }, psi[k]))
    }
    return { label, p: abs2(ip) }
  })
}

/** Which two bits each Bell state stands for, read off the table above. */
const MEANS = Object.fromEntries(MESSAGES.map((m) => [m.becomes, m.bits]))

const STEPS = [
  'A pair is made and split up: Alice keeps one half, Bob takes the other.',
  'Alice picks two bits and applies one gate to her own qubit.',
  'Alice sends her single qubit to Bob.',
  'Bob holds both halves and measures which of the four Bell states he has.',
]

export default function SuperdenseCoding() {
  const [pick, setPick] = useState('01')
  const [step, setStep] = useState(0)

  const message = MESSAGES.find((m) => m.bits === pick)
  const psi = step >= 1 ? encode(message) : BELL['Φ+']
  const p = probs4(psi)
  const readout = bellReadout(psi)
  const done = step === 3

  return (
    <div className="fig5-panel fig-sd">
      <div className="fig5-chips" role="group" aria-label="Message">
        <span className="fig5-label is-inline">Alice wants to send</span>
        {MESSAGES.map((m) => (
          <button
            key={m.bits}
            type="button"
            className={`fig5-chip${m.bits === pick ? ' is-active' : ''}`}
            onClick={() => setPick(m.bits)}
          >
            {m.bits}
          </button>
        ))}
      </div>

      <ol className="fig-sd-steps">
        {STEPS.map((line, i) => (
          <li key={line} className={`fig-sd-step${i < step ? ' is-done' : ''}${i === step ? ' is-current' : ''}`}>
            <span className="fig-sd-num">{i + 1}</span>
            <span>{line}</span>
          </li>
        ))}
      </ol>

      <div className="fig-sd-wires">
        <div className={`fig-sd-holder${step >= 2 ? ' is-empty' : ''}`}>
          <p className="fig5-label">Alice holds</p>
          <p className="fig-sd-qubit">{step >= 2 ? 'nothing' : 'one qubit'}</p>
          <p className="fig5-note">{step >= 1 && step < 2 ? `She applied: ${message.label}` : ''}</p>
        </div>
        <div className={`fig-sd-holder${step >= 2 ? ' is-full' : ''}`}>
          <p className="fig5-label">Bob holds</p>
          <p className="fig-sd-qubit">{step >= 2 ? 'both qubits' : 'one qubit'}</p>
          <p className="fig5-note">{step >= 2 ? 'One qubit crossed the room.' : ''}</p>
        </div>
      </div>

      <div className="fig5-amps">
        {KETS.map((k, i) => (
          <div className="fig5-amp" key={k}>
            <span className="fig5-amp-ket">{k}</span>
            <span className="fig5-amp-bar">
              <span
                className={`fig5-amp-fill${psi[i].re < -0.01 ? ' is-neg' : ''}`}
                style={{ height: `${p[i] * 100}%` }}
              />
            </span>
            <span className="fig5-amp-val">{fmt4(psi[i])}</span>
          </div>
        ))}
      </div>

      <p className="fig-sd-state">
        The pair is now <b>{name4(psi) ?? 'a Bell state'}</b>
      </p>

      {done && (
        <table className="fig5-table fig-sd-table">
          <thead>
            <tr>
              <th scope="col">Bob checks for</th>
              <th scope="col">Chance</th>
              <th scope="col">Means</th>
            </tr>
          </thead>
          <tbody>
            {readout.map((r) => (
              <tr key={r.label} className={r.p > 0.99 ? 'is-live' : 'is-dead'}>
                <th scope="row">{r.label}</th>
                <td className="is-key">{r.p.toFixed(2)}</td>
                <td>{MEANS[r.label]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="fig5-chips">
        <button
          type="button"
          className="fig5-btn"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          Back
        </button>
        <span className="fig5-counter">Step {step + 1} of {STEPS.length}</span>
        <button
          type="button"
          className="fig5-btn is-primary"
          onClick={() => setStep((s) => Math.min(3, s + 1))}
          disabled={done}
        >
          Next
        </button>
      </div>

      <p className={`fig5-verdict${done ? ' is-on' : ''}`}>
        {done
          ? `Bob reads ${pick} with certainty, and one qubit crossed the room. The other qubit was already in his pocket, sent before Alice knew what she wanted to say. The pair is used up: two more bits need a fresh one.`
          : 'Step through and watch what Alice touches, and what Bob ends up holding.'}
      </p>
    </div>
  )
}
