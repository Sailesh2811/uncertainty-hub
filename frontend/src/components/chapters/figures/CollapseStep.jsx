import { useState } from 'react'
import { KETP, ket, name } from './gateMath.js'
import { BASES, distribution, rng, draw } from './measureMath.js'

/**
 * Fig. — what a measurement leaves behind, watched one shot at a time.
 *
 * Chapter 1 said a measurement leaves the qubit at whichever pole it named and
 * left it there. That is the right sentence and it is not enough to compute
 * with, because a reader who has met the projector formula still cannot see
 * why the answer and the leftover state are the same object.
 *
 * They are the same object because the projection of any state onto an answer
 * is a multiple of that answer, and renormalising a multiple of a state gives
 * the state. So the panel shows three things in a row: the state before, the
 * outcome, and the state after, and the third is always a copy of the second.
 *
 * The counter is the part that does the teaching. Press Measure again on a
 * collapsed qubit and nothing moves, at any number of presses. Press Prepare
 * and the randomness comes back, because a fresh state was built. A reader who
 * has done both cannot go on believing a measurement reads a hidden value.
 */

export default function CollapseStep() {
  const [basisId, setBasisId] = useState('z')
  const [history, setHistory] = useState([])
  const [seed, setSeed] = useState(3)

  const basis = BASES[basisId]
  const fresh = history.length === 0
  const psi = fresh ? KETP : basis.vectors[history[history.length - 1]]
  const probs = distribution(basis.vectors, psi)

  const measure = () => {
    const next = rng(seed + history.length * 7919)
    setHistory((h) => [...h, draw(distribution(basis.vectors, psi), next)])
    setSeed((s) => s + 1)
  }

  const reset = () => setHistory([])

  const settled = history.length > 1
  // |+> is already an answer of the X question, so in X even the first shot
  // is certain and there is no randomness for the second press to remove.
  const certainFromStart = distribution(basis.vectors, KETP).some((p) => p > 0.999)

  return (
    <div className="fig4-panel fig-col">
      <div className="fig4-chips" role="group" aria-label="Basis">
        {['z', 'x'].map((id) => (
          <button
            key={id}
            type="button"
            className={`fig4-chip${id === basisId ? ' is-active' : ''}`}
            onClick={() => { setBasisId(id); setHistory([]) }}
          >
            Measure in {BASES[id].label}
          </button>
        ))}
      </div>

      <div className="fig-col-flow">
        <div className="fig-col-cell">
          <p className="fig4-label">Before</p>
          <p className="fig-col-ket">{ket(psi)}</p>
          <p className="fig4-note">{fresh ? 'Freshly prepared |+⟩' : `Left over from shot ${history.length}`}</p>
        </div>

        <div className="fig-col-cell is-mid">
          <p className="fig4-label">Outcome</p>
          <p className="fig-col-out">
            {history.length ? basis.outcomes[history[history.length - 1]] : '?'}
          </p>
          <p className="fig4-note">
            {probs.map((p, i) => `P(${basis.outcomes[i]}) = ${p.toFixed(2)}`).join('  ')}
          </p>
        </div>

        <div className="fig-col-cell">
          <p className="fig4-label">After</p>
          <p className="fig-col-ket">
            {history.length ? ket(basis.vectors[history[history.length - 1]]) : 'not measured yet'}
          </p>
          <p className="fig4-note">
            {history.length
              ? `Which is ${name(basis.vectors[history[history.length - 1]]) ?? 'the answer itself'}`
              : 'The state is untouched until you press Measure.'}
          </p>
        </div>
      </div>

      <div className="fig4-chips">
        <button type="button" className="fig4-btn is-primary" onClick={measure}>
          Measure
        </button>
        <button type="button" className="fig4-btn" onClick={reset} disabled={fresh}>
          Prepare |+⟩ again
        </button>
      </div>

      {history.length > 0 && (
        <p className="fig-col-history">
          <span className="fig4-label">Outcomes so far</span>
          {history.map((h, i) => (
            <span key={i} className="fig-col-tick">{basis.outcomes[h]}</span>
          ))}
        </p>
      )}

      <p className={`fig4-verdict${settled ? ' is-on' : ''}`}>
        {certainFromStart
          ? '|+⟩ is already one of the two answers in this basis, so every press returns +, the first one included. Switch to Z to see a random first shot.'
          : settled
            ? 'Every press after the first returns the same answer, and it will keep doing so forever. The first measurement did not read a value off the qubit. It replaced the qubit with one.'
            : history.length === 1
              ? 'One shot done. Press Measure again and watch what a second identical question is worth.'
              : 'The state before is an even split in this basis. Press Measure and read all three panels at once.'}
      </p>
    </div>
  )
}
