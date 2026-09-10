import { useState } from 'react'
import AmplitudeBars from './AmplitudeBars.jsx'
import { amplitudeSteps, markedProbability } from './grover.js'

/**
 * Fig. — the oracle, and the fact that it appears to do nothing.
 *
 * This is the figure the chapter turns on. A reader who has met "the oracle
 * marks the answer" in a summary somewhere pictures the marked bar getting
 * taller, and then cannot explain why the algorithm needs a second step at
 * all. So the figure shows both charts at once: the amplitude, where the sign
 * flips and is plainly visible, and the probability, where nothing whatever
 * happens because squaring throws the sign away.
 *
 * The probability chart is the half that does the teaching, and it is the half
 * a static diagram of Grover always omits. Every bar stays at exactly 1/N, and
 * the readout says so as a number, so the reader can see that a measurement
 * taken here would be a uniformly random guess.
 */
export default function PhaseMark() {
  const [marked, setMarked] = useState(false)

  const n = 3
  const N = 2 ** n
  const target = 5
  const steps = amplitudeSteps(n, [target], 1)
  const amps = marked ? steps[1].amplitudes : steps[0].amplitudes
  const probs = amps.map((a) => a * a)

  return (
    <div className="fig12-panel fig-grv-mark">
      <div className="fig12-chips" role="group" aria-label="Before or after the oracle">
        <button
          type="button"
          className={`fig12-chip${!marked ? ' is-active' : ''}`}
          onClick={() => setMarked(false)}
        >
          Before the oracle
        </button>
        <button
          type="button"
          className={`fig12-chip${marked ? ' is-active' : ''}`}
          onClick={() => setMarked(true)}
        >
          After the oracle
        </button>
      </div>

      <p className="fig12-label">Amplitude, which can be negative</p>
      <AmplitudeBars
        amplitudes={amps}
        targets={[target]}
        max={0.5}
        label="Amplitude of each of the eight candidates"
      />

      <p className="fig12-label">Probability, which is the amplitude squared</p>
      <AmplitudeBars
        amplitudes={probs}
        targets={[target]}
        max={0.25}
        signed={false}
        label="Probability of each of the eight candidates"
      />

      <dl className="fig12-readout">
        <div>
          <dt>Amplitude of candidate {target}</dt>
          <dd className="is-key">{amps[target].toFixed(3)}</dd>
        </div>
        <div>
          <dt>Its probability</dt>
          <dd>{(markedProbability(amps, [target]) * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Every other candidate</dt>
          <dd>{(100 / N).toFixed(1)} percent each</dd>
        </div>
        <div>
          <dt>Oracle calls used</dt>
          <dd>{marked ? 1 : 0}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${marked ? ' is-warn' : ''}`}>
        {marked
          ? 'The sign of candidate 5 changed and every probability stayed at 12.5 percent. Measuring now would return a uniformly random candidate, exactly as it would have before the query. The oracle has hidden the answer in a place no measurement can reach.'
          : 'Eight candidates, all with the same amplitude and the same probability. Press the other button and watch which of the two charts moves.'}
      </p>

      <p className="fig12-note">
        Squaring destroys the sign, so probability cannot see what the oracle
        did. The next part is the step that converts that invisible sign into
        height a measurement can find.
      </p>
    </div>
  )
}
