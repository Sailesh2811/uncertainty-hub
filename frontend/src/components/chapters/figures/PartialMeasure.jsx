import { useState } from 'react'
import {
  KETS, BELL, probs4, fmt4, axis, marginal, measureOne, name4, rng, draw, concurrence,
} from './twoQubitMath.js'

/**
 * Fig. — measure one qubit, and read what happened to the other.
 *
 * Every measurement so far in this course took the whole register. Here only
 * half of it is measured, and the other half is left alive, which is the
 * situation teleportation and error correction are both built out of.
 *
 * The reader should watch two things at once. B's own distribution before the
 * press is an even split, and after the press it is a certainty, without
 * anything having touched B. And the entanglement meter drops to zero, because
 * what collapsed was the joint state: after the measurement the pair really is
 * two separate qubits, each with a definite value.
 *
 * The wording on screen avoids saying that measuring A "changed" B, because
 * that invites the faster than light reading that part 07 has to remove. What
 * changed is the description of the pair, and B's owner cannot tell that
 * anything happened at all until the two results are compared.
 */

const PRESETS = [
  { id: 'Φ+', label: 'Φ+, the matching pair' },
  { id: 'Ψ+', label: 'Ψ+, the opposite pair' },
]

const Z = axis(0)

export default function PartialMeasure() {
  const [preset, setPreset] = useState('Φ+')
  const [result, setResult] = useState(null)
  const [seed, setSeed] = useState(13)

  const start = BELL[preset]
  const psi = result ? result.psi : start
  const p = probs4(psi)
  const mB = marginal(psi, 'B', Z)
  const mA = marginal(psi, 'A', Z)
  const cn = concurrence(psi)

  const measure = () => {
    const next = rng(seed)
    const probs = marginal(start, 'A', Z)
    const k = draw(probs, next)
    setResult({ outcome: k, ...measureOne(start, 'A', Z, k) })
    setSeed((s) => s + 1)
  }

  const reset = () => setResult(null)

  return (
    <div className="fig5-panel fig-pm">
      <div className="fig5-chips" role="group" aria-label="Pair">
        {PRESETS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig5-chip${s.id === preset ? ' is-active' : ''}`}
            onClick={() => { setPreset(s.id); setResult(null) }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="fig5-amps">
        {KETS.map((k, i) => (
          <div className="fig5-amp" key={k}>
            <span className="fig5-amp-ket">{k}</span>
            <span className="fig5-amp-bar">
              <span className="fig5-amp-fill" style={{ height: `${p[i] * 100}%` }} />
            </span>
            <span className="fig5-amp-val">{fmt4(psi[i])}</span>
          </div>
        ))}
      </div>

      <div className="fig-pm-sides">
        <div className={`fig-pm-side${result ? ' is-measured' : ''}`}>
          <p className="fig5-label">Qubit A, which you measure</p>
          <div className="fig5-bars">
            {mA.map((v, i) => (
              <div className="fig5-bar-row" key={i}>
                <span className="fig5-bar-key">{i}</span>
                <span className="fig5-bar-track">
                  <span className="fig5-bar-fill" style={{ width: `${v * 100}%` }} />
                </span>
                <span className="fig5-bar-val">{v.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <p className="fig5-note">
            {result ? `Read ${result.outcome}, with probability 0.50.` : 'An even split, and it stays an even split however many pairs you run.'}
          </p>
        </div>

        <div className={`fig-pm-side${result ? ' is-decided' : ''}`}>
          <p className="fig5-label">Qubit B, which nobody touched</p>
          <div className="fig5-bars">
            {mB.map((v, i) => (
              <div className="fig5-bar-row" key={i}>
                <span className="fig5-bar-key">{i}</span>
                <span className="fig5-bar-track">
                  <span className="fig5-bar-fill" style={{ width: `${v * 100}%` }} />
                </span>
                <span className="fig5-bar-val">{v.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <p className="fig5-note">
            {result
              ? 'Now certain. No gate was applied to B and no measurement was made on it.'
              : 'Also an even split, and the two splits look completely independent from here.'}
          </p>
        </div>
      </div>

      <div className="fig5-meter">
        <span className="fig5-meter-label">Entangled</span>
        <span className="fig5-meter-track">
          <span className="fig5-meter-fill" style={{ width: `${cn * 100}%` }} />
        </span>
        <span className="fig5-meter-val">{cn.toFixed(2)}</span>
      </div>

      <div className="fig5-chips">
        <button type="button" className="fig5-btn is-primary" onClick={measure} disabled={!!result}>
          Measure qubit A only
        </button>
        <button type="button" className="fig5-btn" onClick={reset} disabled={!result}>
          Prepare a fresh pair
        </button>
      </div>

      <p className={`fig5-verdict${result ? ' is-on' : ''}`}>
        {result
          ? `The pair is now ${name4(psi)}, which is a product state: two ordinary qubits with definite values. The entanglement was spent, and it was spent by one measurement on one half.`
          : 'Both halves read an even split. Press the button and watch the half you did not touch.'}
      </p>
    </div>
  )
}
