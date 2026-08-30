import { useState } from 'react'
import { KETP } from './gateMath.js'
import { BASES, distribution, rng, draw } from './measureMath.js'

/**
 * Fig. — "measurement is repeatable", tested until it breaks.
 *
 * The repeatability rule is usually stated flat: measure twice, get the same
 * answer. It is true and it is only true inside one basis, and the qualifier
 * is the interesting half. A reader who takes the flat version away will later
 * believe a measured qubit has a settled value, which is exactly the classical
 * picture the whole chapter is dismantling.
 *
 * So the reader builds the chain themselves. Z then Z is certain, and the
 * counter proves it over a hundred runs. Insert one X in the middle and the
 * final Z is a fresh coin flip, because the X measurement left the qubit in an
 * X answer and an X answer says nothing about Z.
 *
 * The statistics are over whole runs rather than one shot, because the claim
 * being tested is about how often the last answer matches the first, and a
 * single run cannot show a frequency.
 */

const RUNS = 200

const PRESETS = [
  { label: 'Z, Z', chain: ['z', 'z'] },
  { label: 'Z, X, Z', chain: ['z', 'x', 'z'] },
  { label: 'Z, X, X', chain: ['z', 'x', 'x'] },
  { label: 'Z, Z, Z, Z', chain: ['z', 'z', 'z', 'z'] },
]

/** One run of the chain, returning the outcome index at each step. */
function runChain(chain, next) {
  let psi = KETP
  const out = []
  for (const id of chain) {
    const basis = BASES[id]
    const k = draw(distribution(basis.vectors, psi), next)
    out.push(k)
    psi = basis.vectors[k]
  }
  return out
}

export default function RepeatChain() {
  const [chain, setChain] = useState(['z', 'x', 'z'])
  const [seed, setSeed] = useState(17)

  // Every chain starts from |+⟩, so the first measurement is a genuine coin
  // flip. That is what makes "did the last answer match the first" a question
  // worth asking: from |0⟩ the first Z answer would be fixed in advance.
  const sameBasis = chain[0] === chain[chain.length - 1]
  const next = rng(seed)
  let agree = 0
  let sample = []
  for (let r = 0; r < RUNS; r += 1) {
    const res = runChain(chain, next)
    if (sameBasis && res[res.length - 1] === res[0]) agree += 1
    if (r === 0) sample = res
  }
  const rate = agree / RUNS
  const certain = rate > 0.99

  return (
    <div className="fig4-panel fig-rep">
      <div className="fig4-chips" role="group" aria-label="Chain">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={`fig4-chip${p.chain.join() === chain.join() ? ' is-active' : ''}`}
            onClick={() => setChain(p.chain)}
          >
            {p.label}
          </button>
        ))}
        <button type="button" className="fig4-btn" onClick={() => setSeed((s) => s + 1)}>
          Run {RUNS} more
        </button>
      </div>

      <ol className="fig-rep-track">
        <li className="fig-rep-node is-start">|0⟩ then H</li>
        {chain.map((id, i) => (
          <li key={i} className="fig-rep-node">
            <b>{BASES[id].label}</b>
            <em>{sample.length ? BASES[id].outcomes[sample[i]] : ''}</em>
          </li>
        ))}
      </ol>
      <p className="fig4-note">One example run. The letters are the measurements, the small marks are what that run returned.</p>

      <dl className="fig4-readout">
        <div>
          <dt>Runs where the last answer matched the first</dt>
          <dd className="is-key">{sameBasis ? `${(rate * 100).toFixed(0)}%` : 'not comparable'}</dd>
        </div>
        <div>
          <dt>Measurements in the chain</dt>
          <dd>{chain.length}</dd>
        </div>
      </dl>

      {sameBasis && (
        <div className="fig4-bars">
          {[rate, 1 - rate].map((p, i) => (
            <div className="fig4-bar-row" key={i}>
              <span className="fig4-bar-key">{i === 0 ? '=' : '≠'}</span>
              <span className="fig4-bar-track">
                <span className="fig4-bar-fill" style={{ width: `${p * 100}%` }} />
              </span>
              <span className="fig4-bar-val">{p.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}

      <p className={`fig4-verdict${certain ? ' is-on' : ''}`}>
        {!sameBasis
          ? 'The chain ends in a different basis from the one it started in, so there is nothing to compare. The last answer is about a different question.'
          : certain
            ? 'Every measurement in this chain asks the same question, so after the first one there is nothing left to decide. Repeating it a thousand times would change nothing.'
            : 'The chain starts and ends in Z, and the final answer matches the first only about half the time. The X measurement in the middle erased the Z answer by replacing it with an X one.'}
      </p>
    </div>
  )
}
