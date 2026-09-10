import { useState } from 'react'
import AmplitudeBars from './AmplitudeBars.jsx'
import { circuitOf, run, labelOf } from './registerMath.js'
import { groverStages, stepsThrough, fixGlobalSign, gatesPerIteration, optimalIterations } from './grover.js'

/**
 * Fig. — the same run again, this time as gates on a real register.
 *
 * Everything up to here has been arithmetic on a list of N numbers. That is
 * the right way to understand the algorithm and it is not a program, and the
 * gap between the two is where a reader quietly stops believing any of it: an
 * operation described as "reflect every amplitude about their mean" does not
 * look like something a machine with H, X and controlled Z gates can do.
 *
 * So this figure runs the actual gates through lib/quantum/simulator.js, the
 * same engine the sandbox uses, and draws the result with the same chart the
 * arithmetic figures used. The bars match, step for step, and the reader can
 * see which gates produced each move.
 *
 * Two details are on screen because they are the two that surprise people.
 * The oracle here is built from the marked string: X gates on the wires that
 * string has a 0 on, a controlled Z, then the X gates again. Nothing looks the
 * answer up, and changing the marked item changes the circuit. And the
 * diffusion is the same controlled Z between Hadamards and X gates, which is
 * where "reflect about the mean" actually lives.
 *
 * The global sign is removed before drawing. The gate construction of the
 * diffusion is minus the operator the arithmetic uses, so at odd iteration
 * counts every bar would otherwise be upside down against Fig. 3, for a reason
 * no measurement can detect and no reader should have to think about.
 */
export default function GroverCircuit() {
  const [target, setTarget] = useState(6)
  const [stage, setStage] = useState(0)

  const n = 3
  const N = 2 ** n
  const best = optimalIterations(n)
  const stages = groverStages(n, target, best)
  const at = Math.min(stage, stages.length - 1)

  const result = run(circuitOf(n, stepsThrough(stages, at)))
  const amps = fixGlobalSign(result.statevector).map((a) => a.re)
  const counts = gatesPerIteration(n, target)

  const gateWords = (steps) =>
    steps.map(([type, t, controls = []]) =>
      controls.length ? `${type}(${controls.join(',')})→${t}` : `${type} q${t}`).join('  ')

  return (
    <div className="fig12-panel fig-grv-circuit">
      <div className="fig12-chips" role="group" aria-label="Which candidate is marked">
        <span className="fig12-label is-inline">Marked candidate</span>
        {Array.from({ length: N }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`fig12-chip${i === target ? ' is-active' : ''}`}
            onClick={() => { setTarget(i); setStage(0) }}
          >
            {labelOf(i, n)}
          </button>
        ))}
      </div>

      <div className="fig12-chips" role="group" aria-label="Stage of the circuit">
        {stages.map((s, i) => (
          <button
            key={s.label}
            type="button"
            className={`fig12-chip${i === at ? ' is-active' : i < at ? ' is-done' : ''}`}
            onClick={() => setStage(i)}
          >
            {s.label} <em>{s.steps.length}</em>
          </button>
        ))}
      </div>

      <p className="fig12-label">Gates applied at this stage: {gateWords(stages[at].steps)}</p>

      <AmplitudeBars
        amplitudes={amps}
        targets={[target]}
        max={1}
        label="Amplitude of each basis state, read from the simulator"
      />

      <div className="fig-grv-ticks">
        {Array.from({ length: N }, (_, i) => (
          <span key={i} className={i === target ? 'is-key' : ''}>{labelOf(i, n)}</span>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Chance of the answer</dt>
          <dd className="is-key">{(amps[target] ** 2 * 100).toFixed(1)} percent</dd>
        </div>
        <div>
          <dt>Gates in the oracle</dt>
          <dd>{counts.oracle}</dd>
        </div>
        <div>
          <dt>Gates in the diffusion</dt>
          <dd>{counts.diffusion}</dd>
        </div>
        <div>
          <dt>Gates so far</dt>
          <dd>{stepsThrough(stages, at).length}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        These bars are the simulator's output, not the arithmetic the earlier
        figures drew, and they are the same numbers. Change the marked candidate
        and the X gates in the oracle move to the wires that candidate has a 0 on.
      </p>

      <p className="fig12-note">
        The controlled Z appears twice per iteration and is the only expensive
        gate in either half. On three wires it needs two controls, and a real
        machine builds that from Toffoli gates and an extra wire. That cost is
        the reason a Grover iteration is not free, and it is separate from the
        query count the whole chapter has been about.
      </p>
    </div>
  )
}
