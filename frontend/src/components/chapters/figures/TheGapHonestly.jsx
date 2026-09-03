import { useState } from 'react'
import { classicalWorst, randomizedError, randomizedQueries } from './deutsch.js'

/**
 * Fig. — the size of the speedup, with the caveat on the same axes.
 *
 * Deutsch-Jozsa is usually presented as an exponential speedup and then left
 * there, which leaves a reader believing something false. The exponential gap
 * is real, and it is against classical algorithms that must be right every
 * time. Allow a classical algorithm to be wrong once in a billion and the cost
 * collapses to about thirty queries, flat, no matter how large n gets.
 *
 * Both facts belong on one picture, because separating them is how the
 * overclaim survives. The deterministic curve climbs out of the frame. The
 * randomized line is flat and low. The quantum line is at 1 and it is below
 * both, which is a genuine win and a much smaller one than the first curve
 * alone suggests.
 *
 * The error slider is the honest control: drag it and watch the randomized
 * line refuse to move with n. That is what "does not depend on n" looks like,
 * and it is the sentence a reader needs in order to understand why the next
 * two algorithms in the course are the ones that actually matter.
 *
 * A log scale, because a linear one at n = 12 makes every line but one sit on
 * the axis.
 */

const NS = Array.from({ length: 12 }, (_, i) => i + 1)
const EPSILONS = [
  { id: 'small', label: 'one in a thousand', value: 1e-3 },
  { id: 'tiny', label: 'one in a million', value: 1e-6 },
  { id: 'never', label: 'one in a billion', value: 1e-9 },
]

export default function TheGapHonestly() {
  const [epsId, setEpsId] = useState('never')
  const eps = EPSILONS.find((e) => e.id === epsId) ?? EPSILONS[2]

  const rand = randomizedQueries(eps.value)
  const worstAt = (n) => classicalWorst(n)

  const W = 380
  const H = 150
  const maxY = Math.log2(classicalWorst(NS[NS.length - 1]))
  const px = (n) => 26 + ((n - 1) / (NS.length - 1)) * (W - 40)
  const py = (q) => H - 22 - (Math.log2(Math.max(1, q)) / maxY) * (H - 36)

  const line = (fn) => NS.map((n, i) => `${i === 0 ? 'M' : 'L'} ${px(n).toFixed(1)} ${py(fn(n)).toFixed(1)}`).join(' ')

  return (
    <div className="fig9-panel fig-dj-gap">
      <div className="fig9-chips" role="group" aria-label="Error the classical algorithm is allowed">
        {EPSILONS.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`fig9-chip${e.id === eps.id ? ' is-active' : ''}`}
            onClick={() => setEpsId(e.id)}
          >
            Allowed error: {e.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-dj-gap-plot" role="img" aria-label="Queries needed against input size">
        <line className="fig9-axis" x1="26" y1={H - 22} x2={W - 14} y2={H - 22} />
        <line className="fig9-axis" x1="26" y1="10" x2="26" y2={H - 22} />

        {[1, 10, 100, 1000].map((q) => (
          <g key={q}>
            <line className="fig9-axis is-faint" x1="26" y1={py(q)} x2={W - 14} y2={py(q)} />
            <text className="fig9-axis-label" x="22" y={py(q) + 3} textAnchor="end">{q}</text>
          </g>
        ))}
        {[1, 4, 8, 12].map((n) => (
          <text className="fig9-axis-label" key={n} x={px(n)} y={H - 8} textAnchor="middle">{n}</text>
        ))}
        <text className="fig9-axis-label" x={W / 2} y={H - 8} textAnchor="middle" dx="60">n</text>

        <path className="fig-dj-gap-line is-worst" d={line(worstAt)} />
        <path className="fig-dj-gap-line is-rand" d={line(() => rand)} />
        <path className="fig-dj-gap-line is-quantum" d={line(() => 1)} />

        <text className="fig-dj-gap-tag is-worst" x={px(12)} y={py(worstAt(12)) - 6} textAnchor="end">classical, exact</text>
        <text className="fig-dj-gap-tag is-rand" x={px(12)} y={py(rand) - 6} textAnchor="end">classical, allowed to be wrong</text>
        <text className="fig-dj-gap-tag is-quantum" x={px(12)} y={py(1) - 6} textAnchor="end">quantum</text>
      </svg>

      <dl className="fig9-readout">
        <div>
          <dt>Quantum, any n</dt>
          <dd className="is-key">1 query</dd>
        </div>
        <div>
          <dt>Classical exact, n = 12</dt>
          <dd>{classicalWorst(12).toLocaleString()} queries</dd>
        </div>
        <div>
          <dt>Classical randomized, any n</dt>
          <dd className="is-key">{rand} queries</dd>
        </div>
        <div>
          <dt>Its error after {rand} queries</dt>
          <dd>{randomizedError(rand, 24).toExponential(1)}</dd>
        </div>
      </dl>

      <p className="fig9-verdict is-on">
        The exponential gap is real and it is against exact classical
        algorithms. Against a classical algorithm allowed to be wrong once in a
        billion, the gap is {rand} queries against 1, at every n. That is still
        a win, and it is a constant factor rather than an exponential one.
      </p>

      <p className="fig9-note">
        Why the randomized line is flat: check <b>k</b> inputs at random, and if
        they all agree, say constant. That is wrong only if the function was
        balanced and all k landed on the same side, which happens with
        probability about 2 to the power 1 - k. The number of inputs never
        enters, so the cost depends on how sure you want to be and not on how
        big the problem is. Simon and Shor are the algorithms whose speedup
        survives this argument.
      </p>
    </div>
  )
}
