import { useState } from 'react'
import AmplitudeBars from './AmplitudeBars.jsx'
import { amplitudeSteps, markedProbability, bestIterations, successAfter } from './grover.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — several answers, and the reason that is a problem rather than a bonus.
 *
 * Every account of Grover assumes one marked item, and every real use has an
 * unknown number of them: a satisfiable formula usually has many solutions, and
 * a key search has one only if you are lucky about collisions. Two things
 * change, and the second is the one that bites.
 *
 * The count drops, which sounds like good news. More answers means a larger
 * starting angle, so fewer iterations are needed, going like root of N over M.
 *
 * The count has to be known in advance, which is bad news. The circuit is a
 * fixed rotation; deciding when to stop is a decision made before running it.
 * Use the count for one answer when there are eight and the state rotates far
 * past the target, and the run comes back close to useless. The figure lets
 * that mistake be made on purpose, because it is the mistake, and reading it
 * off a curve is worth more than being warned about it.
 */
export default function ManySolutions() {
  const [marked, setMarked] = useState(1)
  const [assumed, setAssumed] = useState(1)

  const n = 5
  const N = 2 ** n
  const targets = Array.from({ length: marked }, (_, i) => i * Math.floor(N / marked) + 1)

  const k = bestIterations(n, assumed)
  const steps = amplitudeSteps(n, targets, k)
  const final = steps[steps.length - 1]
  const hit = markedProbability(final.amplitudes, targets)
  const right = bestIterations(n, marked)

  return (
    <div className="fig12-panel fig-grv-many">
      <label className="fig12-slider">
        <span>Answers actually marked M = <b>{marked}</b> out of N = {N}</span>
        <input
          type="range"
          min="1"
          max="8"
          value={marked}
          onChange={(e) => setMarked(Number(e.target.value))}
          aria-valuetext={`M ${marked} marked out of N ${N}`}
        />
      </label>

      <label className="fig12-slider">
        <span>Iterations chosen, by assuming M = <b>{assumed}</b>, which gives k = <b>{k}</b></span>
        <input
          type="range"
          min="1"
          max="8"
          value={assumed}
          onChange={(e) => setAssumed(Number(e.target.value))}
          aria-valuetext={`Assume M ${assumed}, so k ${k} iterations`}
        />
      </label>

      <AmplitudeBars
        amplitudes={final.amplitudes}
        targets={targets}
        max={1}
        label="Amplitude of each candidate after the chosen number of iterations"
      />
      <p className="fig12-label">
        After <b>{k}</b> iterations, with <b>{marked}</b> of the {N} candidates marked.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Chance of some answer</dt>
          <dd className={hit < 0.5 ? 'is-bad' : 'is-key'}>{(hit * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Right count for M = {marked}</dt>
          <dd>{right}</dd>
        </div>
        <div>
          <dt>Best it could have been</dt>
          <dd>{(successAfter(n, right, marked) * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Classical average</dt>
          <dd>{((N + 1) / (marked + 1)).toFixed(1)} queries</dd>
        </div>
      </dl>
      <SettledReadout text={`${k} iterations with M ${marked}: chance of some answer ${(hit * 100).toFixed(1)} percent. The right count is ${right}.`} />

      <p className={`fig12-verdict${assumed === marked ? ' is-on' : hit < 0.5 ? ' is-warn' : ''}`}>
        {assumed === marked
          ? `The guess was right, so the run stops at the top of its curve. Notice that more answers means fewer iterations: the starting angle is asin of root M over N, and a bigger angle needs fewer turns.`
          : hit < 0.5
            ? `The guess was wrong and the run over-rotated. It used ${k} iterations where ${right} were right, and it is now more likely to return a candidate that is not an answer at all.`
            : `The guess was wrong but not badly enough to ruin it. The rotation stopped near the peak by luck rather than by design.`}
      </p>

      <p className="fig12-note">
        There is a way out, and it is not free. Quantum counting estimates M
        first, using phase estimation on the Grover iteration, and costs about
        root N queries of its own. Failing that, run with an iteration count
        picked at random from a growing range: expected cost stays order root N,
        and the constant gets worse.
      </p>
    </div>
  )
}
