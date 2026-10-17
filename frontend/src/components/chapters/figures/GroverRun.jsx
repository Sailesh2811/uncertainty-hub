import { useState } from 'react'
import AmplitudeBars from './AmplitudeBars.jsx'
import { groverTimeline, optimalIterations, markedProbability } from './grover.js'

/**
 * Fig. — the whole run, scrubbed, including the part after it should have
 * stopped.
 *
 * Every earlier figure in this chapter shows one step or one summary. This one
 * shows the sequence, and it is deliberately allowed to run three iterations
 * past the optimum, because the over-rotation is the single most surprising
 * fact about Grover and it cannot be believed from a sentence. The bars have to
 * be watched climbing, levelling, and then visibly falling back down.
 *
 * The amplitudes come from lib/quantum/grover.js, which is the module the
 * lesson lab at the foot of this page runs. So this figure and that lab are the
 * same computation, and a reader who sets the same N and the same step in both
 * sees the same numbers.
 *
 * The scale is pinned to 1 rather than to the tallest bar on the current step.
 * A chart that rescales as the marked bar grows shows a marked bar of constant
 * height, which is the exact opposite of the point.
 */
export default function GroverRun() {
  const [n, setN] = useState(4)
  const [step, setStep] = useState(0)

  const N = 2 ** n
  const target = Math.min(9, N - 1)
  const best = optimalIterations(n)
  const total = best + 3
  const timeline = groverTimeline(n, target, total)
  const at = timeline[Math.min(step, timeline.length - 1)]

  const done = at.kind === 'diffusion' ? at.iteration : at.iteration - (at.kind === 'oracle' ? 1 : 0)
  const hit = markedProbability(at.amplitudes, [target])

  return (
    <div className="fig12-panel fig-grv-run">
      <label className="fig12-slider">
        <span>Candidates N = <b>{N}</b>, best count <b>{best}</b></span>
        <input
          type="range"
          min="2"
          max="5"
          value={n}
          onChange={(e) => { setN(Number(e.target.value)); setStep(0) }}
          aria-valuetext={`N ${N} candidates`}
        />
      </label>

      <label className="fig12-slider">
        <span>
          Step <b>{Math.min(step, timeline.length - 1) + 1}</b> of {timeline.length}: {at.title}
        </span>
        <input
          type="range"
          min="0"
          max={timeline.length - 1}
          value={Math.min(step, timeline.length - 1)}
          onChange={(e) => setStep(Number(e.target.value))}
          aria-valuetext={`Step ${Math.min(step, timeline.length - 1) + 1} of ${timeline.length}: ${at.title}`}
        />
      </label>

      <AmplitudeBars
        amplitudes={at.amplitudes}
        targets={[target]}
        mean={at.mean}
        max={1}
        label="Amplitude of each candidate at this step of the run"
      />
      <p className="fig12-label">{at.subtitle}</p>

      <dl className="fig12-readout">
        <div>
          <dt>Iterations completed</dt>
          <dd>{Math.max(0, done)}</dd>
        </div>
        <div>
          <dt>Chance of the answer</dt>
          <dd className={done > best ? 'is-bad' : 'is-key'}>{(hit * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Oracle calls used</dt>
          <dd>{at.kind === 'superposition' ? 0 : at.iteration}</dd>
        </div>
        <div>
          <dt>Classical average</dt>
          <dd>{((N + 1) / 2).toFixed(1)} queries</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${done > best ? ' is-warn' : done === best && at.kind === 'diffusion' ? ' is-on' : ''}`}>
        {done > best
          ? `Past the best count. The state has rotated beyond the marked item and the chance of finding it is on its way back down. At about twice the best count it is near zero, which is worse than never having run it.`
          : done === best && at.kind === 'diffusion'
            ? `This is where the run should stop and measure. ${N === 4 ? 'At N = 4 the rotation lands exactly on the answer, which is why this one size succeeds every time.' : 'It is not certain, and it never will be. Anything short of certainty is fixed by running the whole thing again.'}`
            : 'Keep stepping. The oracle flips one sign and moves no height. The diffusion turns that sign into height.'}
      </p>

      <p className="fig12-note">
        N = 4 is the exception, not the example. There the best count of 1 lands
        the state exactly on the answer, so the run is certain. At every other
        size the peak is slightly short of 1, and the algorithm is a very good
        bet rather than a guarantee.
      </p>
    </div>
  )
}
