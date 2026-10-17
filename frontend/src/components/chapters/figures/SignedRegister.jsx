import { useState } from 'react'
import { circuitOf, run, labelOf } from './registerMath.js'
import { oraclesFor, signPattern, classify } from './deutsch.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the state after one query, which is where the whole table has gone.
 *
 * A reader who has just met kickback on one input will ask the obvious
 * question: so what, one input got a minus sign. This figure is the answer.
 * Every input is present at once, every one of them got its own sign, and the
 * oracle ran a single time.
 *
 * Signed bars rather than probabilities, because probabilities are identical
 * in every case here and would show a flat row of equal bars for a constant
 * function and for a balanced one. The whole result is in the signs, so the
 * signs are what the figure draws. This is also the clearest example in the
 * course of information that a measurement at this point would destroy: the
 * bars differ, the heights do not.
 *
 * The count of minus signs is printed under the bars because it is the number
 * part 06 sums. None or all means constant, half means balanced, and the
 * reader can see the pattern before the arithmetic arrives.
 *
 * Bars are computed twice and compared: once from the engine, by running the
 * real circuit up to the point before the closing Hadamards, and once from the
 * truth table via signPattern. If they ever disagree the chapter test fails.
 */
export default function SignedRegister() {
  const [n, setN] = useState(3)
  const [pick, setPick] = useState('balanced_first')

  const options = oraclesFor(n).filter((o) => o.steps)
  const oracle = options.find((o) => o.id === pick) ?? options[0]
  const size = 2 ** n

  // Up to and including the oracle, with the closing Hadamards left off: this
  // is the middle of the algorithm, which is the state the figure is about.
  const inputs = Array.from({ length: n }, (_, q) => q)
  const mid = run(circuitOf(n + 1, [
    ['X', n],
    ...inputs.map((q) => ['H', q]),
    ['H', n],
    ...oracle.steps(n),
  ]))

  // Read the sign off the branch where the target reads 0. Every input x has
  // the same magnitude, so only the sign carries anything.
  const signs = Array.from({ length: size }, (_, x) => {
    const amp = mid.statevector[x]
    return amp.re < -1e-9 ? -1 : 1
  })
  const expected = signPattern(oracle, n)
  const minuses = signs.filter((s) => s < 0).length
  const kind = classify(oracle, n)

  return (
    <div className="fig9-panel fig-dj-signs">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}`}
            aria-pressed={o.id === oracle.id}
            onClick={() => setPick(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <label className="fig9-slider">
        <span>Input bits n = <b>{n}</b>, so <b>{size}</b> terms, all queried by one oracle call</span>
        <input
          type="range"
          min="1"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            if (!oraclesFor(next).some((o) => o.id === pick && o.steps)) setPick('balanced_first')
          }}
          aria-valuetext={`n ${n} input ${n === 1 ? 'bit' : 'bits'}, ${size} terms`}
        />
      </label>

      <div className="fig-dj-bars" role="img" aria-label="Signed amplitude of each input">
        {signs.map((s, x) => (
          <div className="fig-dj-bar-col" key={x}>
            <div className="fig-dj-bar-track">
              <span className={`fig-dj-bar${s < 0 ? ' is-neg' : ''}`} />
            </div>
            <span className="fig-dj-bar-tick">{labelOf(x, n)}</span>
          </div>
        ))}
      </div>
      <p className="fig9-label">
        Up is a plus sign, down is a minus. Every bar is the same length,
        because the oracle changed no magnitudes at all.
      </p>

      <dl className="fig9-readout">
        <div>
          <dt>Terms in the sum</dt>
          <dd>{size}</dd>
        </div>
        <div>
          <dt>Minus signs</dt>
          <dd className="is-key">{minuses}</dd>
        </div>
        <div>
          <dt>Oracle calls used</dt>
          <dd className="is-key">1</dd>
        </div>
        <div>
          <dt>Matches the truth table</dt>
          <dd>{signs.every((s, i) => s === expected[i]) ? 'yes' : 'no'}</dd>
        </div>
      </dl>
      <SettledReadout text={`${oracle.label}: ${minuses} of ${size} signs are minus.`} />

      <p className="fig9-verdict is-on">
        {kind === 'constant'
          ? `Constant, so every sign is the same: ${minuses === 0 ? 'no minus signs at all' : `all ${minuses} of them are minus`}. A uniform sign is a global phase, and part 06 shows it makes no difference which of the two it is.`
          : `Balanced, so exactly ${minuses} of the ${size} signs are minus, which is half. Which half depends on the oracle, and part 07 reads that off the answer.`}
      </p>

      <p className="fig9-note">
        Nothing here can be measured. Measuring now returns one input x chosen
        at random and tells you nothing, because every outcome is equally
        likely for every oracle. The signs are real and they are useless until
        something turns them into different heights, which is the next part.
      </p>
    </div>
  )
}
