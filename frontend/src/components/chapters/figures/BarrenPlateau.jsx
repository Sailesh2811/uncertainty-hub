import { useMemo, useState } from 'react'
import { plateauCurve } from './vqe.js'

/**
 * Fig. — the landscape flattening, measured rather than asserted.
 *
 * The barren plateau is the result that changed how people talk about VQE, and
 * it is usually passed on as a slogan: gradients vanish exponentially. A
 * slogan is a poor thing to carry, because the effect depends on what the
 * circuit looks like and on what is being measured, and the useful version of
 * the fact is about those dependencies.
 *
 * So this figure runs the experiment. For each register size it draws random
 * angles for a hardware-efficient ansatz, takes an exact parameter-shift
 * derivative with respect to one of them, and reports how much those
 * derivatives vary across samples. Nothing is fitted and nothing is quoted
 * from a paper: the bars are the project's own statevector engine.
 *
 * Two observables, because the difference between them is the actionable part.
 * A product of Z on every qubit is a global observable and its gradient
 * shrinks fast. Z on one qubit is local and holds up much better. That is why
 * real ansatz design keeps observables local and circuits shallow, and it is
 * the reason the plateau is a design constraint rather than a death sentence.
 *
 * Two honest caveats, both stated in the figure. The depth grows with the
 * width here, as it does in a real layered ansatz, so the picture is about
 * both together rather than about width alone. And a variance from a few dozen
 * samples is itself an estimate, so the trend is the thing to read and not the
 * third digit.
 */

const SIZES = [2, 3, 4, 5, 6, 7, 8]
const SAMPLE_COUNTS = [24, 48, 96]

const W = 340
const H = 150
const PAD_X = 34
const PAD_Y = 18
const LOG_TOP = -0.6
const LOG_BOTTOM = -3.4

const xPix = (i) => PAD_X + (i / (SIZES.length - 1)) * (W - 2 * PAD_X)
const yPix = (v) => {
  const l = Math.log10(Math.max(v, 10 ** LOG_BOTTOM))
  return PAD_Y + (1 - (l - LOG_BOTTOM) / (LOG_TOP - LOG_BOTTOM)) * (H - 2 * PAD_Y)
}

export default function BarrenPlateau() {
  const [sampleIndex, setSampleIndex] = useState(1)
  const samples = SAMPLE_COUNTS[sampleIndex]

  const points = useMemo(() => plateauCurve(SIZES, { samples }), [samples])

  const first = points[0]
  const last = points[points.length - 1]
  const globalDrop = first.globalVar / last.globalVar
  const localDrop = first.localVar / last.localVar

  const line = (key) => points.map((p, i) => `${xPix(i).toFixed(1)},${yPix(p[key]).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-vqe-plateau">
      <div className="fig12-chips" role="group" aria-label="How many random circuits to sample">
        {SAMPLE_COUNTS.map((count, i) => (
          <button
            key={count}
            type="button"
            className={`fig12-chip${i === sampleIndex ? ' is-active' : ''}`}
            onClick={() => setSampleIndex(i)}
          >
            {count} samples
          </button>
        ))}
      </div>

      <svg className="fig-vqe-plateau-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gradient variance against register size, on a logarithmic scale">
        {[-1, -2, -3].map((decade) => (
          <g key={decade}>
            <line className="fig12-axis is-faint" x1={PAD_X} y1={yPix(10 ** decade)} x2={W - 8} y2={yPix(10 ** decade)} />
            <text className="fig12-axis-label" x={PAD_X - 5} y={yPix(10 ** decade) + 3} textAnchor="end">
              1e{decade}
            </text>
          </g>
        ))}

        <polyline className="fig-vqe-plateau-line is-global" points={line('globalVar')} />
        <polyline className="fig-vqe-plateau-line is-local" points={line('localVar')} />

        {points.map((p, i) => (
          <g key={p.n}>
            <circle className="fig-vqe-plateau-dot is-global" cx={xPix(i)} cy={yPix(p.globalVar)} r="3" />
            <circle className="fig-vqe-plateau-dot is-local" cx={xPix(i)} cy={yPix(p.localVar)} r="3" />
            <text className="fig12-axis-label" x={xPix(i)} y={H - 4} textAnchor="middle">{p.n}</text>
          </g>
        ))}

        <text className="fig12-axis-label" x={W - 8} y={yPix(points[points.length - 1].globalVar) - 6} textAnchor="end">
          global
        </text>
        <text className="fig12-axis-label" x={W - 8} y={yPix(points[points.length - 1].localVar) + 12} textAnchor="end">
          local
        </text>
      </svg>

      <p className="fig12-label">
        Variance of the gradient across random parameter settings, against the
        number of qubits. The vertical scale is logarithmic, so a straight line
        is exponential decay.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Global observable, 2 qubits</dt>
          <dd>{first.globalVar.toExponential(2)}</dd>
        </div>
        <div>
          <dt>Global observable, 8 qubits</dt>
          <dd className="is-bad">{last.globalVar.toExponential(2)}</dd>
        </div>
        <div>
          <dt>Fell by a factor of</dt>
          <dd className="is-bad">{globalDrop.toFixed(0)}</dd>
        </div>
        <div>
          <dt>Local observable fell by</dt>
          <dd className="is-key">{localDrop.toFixed(0)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-warn">
        A gradient this small is not a slow optimisation. It is an unmeasurable
        one: the shots needed to tell the slope from zero grow as fast as the
        slope shrinks, so at some width the optimiser is choosing its next step
        from noise.
      </p>

      <p className="fig12-note">
        Two things this figure does not claim. The depth grows with the width
        here, as it does in a layered ansatz, so the curve is about the pair and
        not about width on its own. And each point is a variance estimated from{' '}
        {samples} random circuits, so it is itself noisy: raise the sample count
        and the trend stays while the individual points move. Read the slope,
        not the digits.
      </p>
    </div>
  )
}
