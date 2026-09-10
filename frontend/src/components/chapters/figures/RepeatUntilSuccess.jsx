import { useState } from 'react'
import {
  TARGETS, atLeastOnce, coprimes, multiplicativeOrder, successProbability, trialTally,
} from './shor.js'

/**
 * Fig. - the algorithm as it actually behaves, which is not deterministic.
 *
 * Shor's algorithm is usually written down as a procedure that ends with the
 * factors. It does not. A single run ends with one integer, and there are four
 * different things that integer can turn out to be worth. Three of them are
 * failures and only one of the three is the quantum computer's doing.
 *
 * The bars are a batch of shots drawn from the real distribution, so the
 * proportions move a little each time the batch is redrawn, and the exact rate
 * beside them is summed over every outcome rather than sampled. Those two
 * agreeing is the point of showing both.
 *
 * The row that changes how the algorithm feels is the last readout: at a per
 * shot rate around a third, ten shots put the chance of at least one success
 * above ninety eight percent. A low success probability is not a weakness when
 * the runs are independent and cheap.
 */

const SHOTS = 120

/**
 * A seeded generator, so a redraw is a new batch rather than a new batch on
 * every unrelated re-render. Defined outside the component because its state
 * is per call rather than per render.
 */
function seeded(seed) {
  let s = seed * 7919 + 13
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

export default function RepeatUntilSuccess() {
  const [N, setN] = useState(21)
  const [a, setA] = useState(2)
  const [seed, setSeed] = useState(1)
  const n = 9

  const bases = coprimes(N)
  const base = bases.includes(a) ? a : bases[0]
  const order = multiplicativeOrder(base, N)

  // Neither of these is memoised by hand. The distribution underneath both is
  // cached in shor.js, the tally is deterministic given the seed, and the
  // compiler handles the rest.
  const exact = successProbability(N, base, n)
  const batch = trialTally(N, base, n, SHOTS, seeded(seed))

  const rows = [
    { id: 'ok', label: 'Factors found', count: batch.tally.ok, good: true },
    { id: 'noPeriod', label: 'Outcome carried no period', count: batch.tally.noPeriod, good: false },
    { id: 'oddOrder', label: 'Period was odd', count: batch.tally.oddOrder, good: false },
    { id: 'minusOne', label: 'a to the r over 2 was minus one', count: batch.tally.minusOne, good: false },
    { id: 'trivial', label: 'Both gcds trivial', count: batch.tally.trivial, good: false },
  ]

  return (
    <div className="fig12-panel fig-shor-trials">
      <div className="fig12-chips" role="group" aria-label="Number and base">
        {TARGETS.slice(0, 3).map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === N ? ' is-active' : ''}`}
            onClick={() => { setN(value); setA(coprimes(value)[0]) }}
          >
            N = {value}
          </button>
        ))}
        {bases.slice(0, 6).map((value) => (
          <button
            key={`a${value}`}
            type="button"
            className={`fig12-chip${value === base ? ' is-active' : ''}`}
            onClick={() => setA(value)}
          >
            a = {value}
          </button>
        ))}
        <button type="button" className="fig12-btn" onClick={() => setSeed((s) => s + 1)}>
          Draw {SHOTS} more shots
        </button>
      </div>

      <ul className="fig-shor-tally">
        {rows.map((row) => (
          <li key={row.id}>
            <span className="fig-shor-tally-name">{row.label}</span>
            <span className="fig-shor-tally-track">
              <span
                className={`fig-shor-tally-bar${row.good ? ' is-good' : ''}`}
                style={{ width: `${(row.count / SHOTS) * 100}%` }}
              />
            </span>
            <span className="fig-shor-tally-value">{row.count}</span>
          </li>
        ))}
      </ul>

      <dl className="fig12-readout">
        <div>
          <dt>Order of this base</dt>
          <dd className="is-key">{order}</dd>
        </div>
        <div>
          <dt>Exact success rate per shot</dt>
          <dd className={exact.factor > 0 ? 'is-key' : 'is-bad'}>{(exact.factor * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Measured in this batch</dt>
          <dd>{((batch.tally.ok / SHOTS) * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>At least one success in ten shots</dt>
          <dd className={exact.factor > 0 ? 'is-key' : 'is-bad'}>
            {(atLeastOnce(exact.factor, 10) * 100).toFixed(1)} percent
          </dd>
        </div>
      </dl>

      <p className={`fig12-verdict${exact.usable ? ' is-on' : ' is-warn'}`}>
        {exact.usable
          ? `This base has order ${order}, which is even and does not give minus one, so every shot that recovers the period also factors N. The failures left are all shots whose outcome carried no usable fraction.`
          : `This base has order ${order}, which cannot factor N however well the quantum part works. Every shot in the batch fails at the classical step, and the fix is to pick a different base rather than to run more shots.`}
      </p>

      <p className="fig12-note">
        Two independent things have to go right, and they fail in different
        places. The quantum part fails when the measured integer has no usable
        fraction in it, which costs one more shot. The classical part fails when
        the base was a bad choice, which costs one more base. Neither failure is
        detected by guesswork: the candidate factors are multiplied together
        and checked.
      </p>
    </div>
  )
}
