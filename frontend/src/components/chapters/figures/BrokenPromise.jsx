import { useState } from 'react'
import { labelOf } from './registerMath.js'
import { oraclesFor, outcome, onesCount, classify } from './deutsch.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — what the algorithm does when the promise is broken.
 *
 * Every reader assumes this fails loudly, and it does not, which is the reason
 * the figure exists. The circuit runs happily, the register reads something,
 * and the verdict rule still produces a word. The word is just no longer
 * connected to anything.
 *
 * Two things are worth seeing rather than being told. The all zeros
 * probability slides continuously between 0 and 1 as the function moves away
 * from balanced, so there is no threshold at which the algorithm starts
 * reporting an error: it reports "constant" with probability equal to the
 * square of the average sign, and that is a number, not a warning. And the
 * verdict changes between runs of the same circuit, which is the only place in
 * this chapter where repeating a run gives a different answer.
 *
 * The legal oracles are on the same chips so the contrast is direct. Their
 * all zeros probability is exactly 1 or exactly 0, and the reader can watch
 * the number leave those two values the moment the promise does.
 *
 * This is computed from the truth table rather than a circuit, because the
 * whole point is a function nobody has written a gate sequence for. The
 * chapter test checks that route against the engine on the oracles that have
 * both.
 */
export default function BrokenPromise() {
  const [n, setN] = useState(3)
  const [pick, setPick] = useState('neither')

  const options = oraclesFor(n)
  const oracle = options.find((o) => o.id === pick) ?? options[0]
  const size = 2 ** n

  const dist = outcome(oracle, n)
  const p0 = dist[0].prob
  const ones = onesCount(oracle, n)
  const kind = classify(oracle, n)
  const says = p0 > 0.5 ? 'constant' : 'balanced'

  return (
    <div className="fig9-panel fig-dj-broken">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}${o.illegal ? ' is-illegal' : ''}`}
            onClick={() => setPick(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <label className="fig9-slider">
        <span>Input bits n = <b>{n}</b></span>
        <input
          type="range"
          min="2"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            if (!oraclesFor(next).some((o) => o.id === pick)) setPick('neither')
          }}
          aria-valuetext={`n ${n} input bits`}
        />
      </label>

      <div className="fig-dj-prob" role="img" aria-label="Probability of each register outcome">
        {dist.map((d) => (
          <div className={`fig-dj-prob-col${d.y === 0 ? ' is-zero' : ''}`} key={d.y}>
            <div className="fig-dj-prob-track">
              <span className="fig-dj-prob-fill" style={{ height: `${d.prob * 100}%` }} />
            </div>
            <span className="fig-dj-prob-tick">{labelOf(d.y, n)}</span>
          </div>
        ))}
      </div>

      <dl className="fig9-readout">
        <div>
          <dt>Inputs giving 1</dt>
          <dd className={kind === 'neither' ? 'is-bad' : ''}>{ones} of {size}</dd>
        </div>
        <div>
          <dt>What f really is</dt>
          <dd className={kind === 'neither' ? 'is-bad' : 'is-key'}>{kind}</dd>
        </div>
        <div>
          <dt>Chance of reading all zeros</dt>
          <dd className="is-key">{(p0 * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>What the algorithm reports</dt>
          <dd className={kind === 'neither' ? 'is-bad' : 'is-key'}>{kind === 'neither' ? `${says}, sometimes` : says}</dd>
        </div>
      </dl>
      <SettledReadout text={`${ones} of ${size} inputs give 1, f is ${kind}, chance of all zeros ${(p0 * 100).toFixed(1)}%`} />

      <p className={`fig9-verdict${kind === 'neither' ? ' is-warn' : ' is-on'}`}>
        {kind === 'neither'
          ? `The promise is broken, and nothing objects. The circuit runs, the register reads something, and the verdict rule turns it into a word. But the all zeros probability is ${(p0 * 100).toFixed(1)} percent, so two runs of this same circuit can disagree, and neither answer describes the function, because the function is neither of the things the answer can be.`
          : 'The promise holds, so the all zeros probability is exactly 1 or exactly 0 and every run agrees. There is nothing in between for the promise to be protecting against, which is precisely what the illegal oracles show.'}
      </p>

      <p className="fig9-note">
        The all zeros amplitude is the average of the signs, so it is exactly 1
        or 0 only when the function is constant or balanced. Every other
        function lands somewhere in the middle, and the algorithm has no way to
        say so: it was never given an output that means <b>neither</b>.
      </p>
    </div>
  )
}
