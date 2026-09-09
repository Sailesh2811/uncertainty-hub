import { useMemo, useState } from 'react'
import { ANSATZ_FAMILIES, HAAR_MEAN_FIDELITY, expressibilitySample } from './vqaSurvey.js'

/**
 * Fig. — how much of the two-qubit Hilbert space an ansatz actually reaches,
 * measured rather than assumed.
 *
 * A single trailing CZ cannot change a fidelity between two states that both
 * passed through it, because fidelity is invariant under a unitary applied
 * to both sides equally. That is why a one-layer entangled ansatz and a
 * one-layer product ansatz are statistically identical here: the CZ has
 * nothing yet to correlate. The difference only appears once a second layer
 * of random single-qubit rotations sits *after* the entangler, so those
 * rotations act on an already-correlated state rather than an independent
 * one. That is what these two families are built to show, and it is the
 * whole reason "more layers" is not the same question as "more parameters."
 *
 * The mean pairwise fidelity is a bad measure of this, and does not appear
 * here for that reason: two independent random product states already
 * average to the exact Haar value 1/d, purely from independence, with no
 * entanglement involved. The variance is where the two families separate.
 * Haar-random pure states in a 4-dimensional space have an exact variance of
 * 3/80 = 0.0375, computed with no simulation at all; the figure plots each
 * family's measured variance against that fixed reference line.
 */

const LAYER_STEPS = [1, 2, 3, 4, 6, 8]
const PAIRS = 320
const HAAR_VARIANCE = 3 / 80

function variance(xs) {
  const m = xs.reduce((s, v) => s + v, 0) / xs.length
  return xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length
}

const W = 340
const H = 150
const PAD_X = 34
const PAD_Y = 16
const V_TOP = 0.065
const V_BOTTOM = 0.030

const xPix = (i) => PAD_X + (i / (LAYER_STEPS.length - 1)) * (W - 2 * PAD_X)
const yPix = (v) => PAD_Y + (1 - (v - V_BOTTOM) / (V_TOP - V_BOTTOM)) * (H - 2 * PAD_Y)

export default function AnsatzExpressibility() {
  const [seed, setSeed] = useState(101)

  const curves = useMemo(() => {
    const out = {}
    for (const family of ANSATZ_FAMILIES) {
      out[family.id] = LAYER_STEPS.map((layers) => {
        const { fidelities } = expressibilitySample(family.id, layers, PAIRS, seed)
        return { layers, variance: variance(fidelities) }
      })
    }
    return out
  }, [seed])

  const line = (id) => curves[id].map((p, i) => `${xPix(i).toFixed(1)},${yPix(p.variance).toFixed(1)}`).join(' ')

  const productDeep = curves.product[curves.product.length - 1].variance
  const entangledDeep = curves.entangled[curves.entangled.length - 1].variance

  return (
    <div className="fig12-panel fig-vqa-express">
      <svg className="fig-vqa-express-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Fidelity variance against ansatz depth, for a product ansatz and an entangled ansatz, against the exact Haar reference">
        <line
          className="fig12-axis is-faint"
          x1={PAD_X} y1={yPix(HAAR_VARIANCE)}
          x2={W - 8} y2={yPix(HAAR_VARIANCE)}
        />
        <text className="fig12-axis-label" x={W - 8} y={yPix(HAAR_VARIANCE) - 5} textAnchor="end">
          Haar, 0.0375
        </text>

        <polyline className="fig-vqa-express-line is-product" points={line('product')} />
        <polyline className="fig-vqa-express-line is-entangled" points={line('entangled')} />

        {LAYER_STEPS.map((n, i) => (
          <g key={n}>
            <circle className="fig-vqa-express-dot is-product" cx={xPix(i)} cy={yPix(curves.product[i].variance)} r="3" />
            <circle className="fig-vqa-express-dot is-entangled" cx={xPix(i)} cy={yPix(curves.entangled[i].variance)} r="3" />
            <text className="fig12-axis-label" x={xPix(i)} y={H - 4} textAnchor="middle">{n}</text>
          </g>
        ))}

        <text className="fig12-axis-label" x={W - 8} y={yPix(curves.product[curves.product.length - 1].variance) + 12} textAnchor="end">
          product
        </text>
        <text className="fig12-axis-label" x={W - 8} y={yPix(curves.entangled[curves.entangled.length - 1].variance) - 6} textAnchor="end">
          entangled
        </text>
      </svg>

      <p className="fig12-label">Layers, on the horizontal axis. Fidelity variance, on the vertical.</p>

      <button type="button" className="fig12-btn" onClick={() => setSeed((s) => s + 1)}>
        Redraw with new random circuits
      </button>

      <dl className="fig12-readout">
        <div>
          <dt>Product ansatz, 8 layers</dt>
          <dd className="is-bad">{productDeep.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Entangled ansatz, 8 layers</dt>
          <dd className="is-key">{entangledDeep.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Exact Haar variance (d = 4)</dt>
          <dd>{HAAR_VARIANCE.toFixed(4)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        The entangled family's variance settles close to the exact Haar value
        after only a couple of layers. The product family's variance stays
        measurably above it no matter how many layers it is given, because
        composing more single-qubit rotations with no entangler still only
        ever produces a product state: a strictly smaller set than the full
        two-qubit space, however many parameters describe it.
      </p>

      <p className="fig12-note">
        Reading this right depends on the mean fidelity playing no part in
        it. Two independent random product states already overlap with the
        Haar mean of 1/4 on average, exactly, with no entangling gate
        anywhere in the circuit: the mean cannot tell these two families
        apart. The variance can, which is the actual reason the published
        expressibility metric compares whole distributions rather than
        averages.
      </p>
    </div>
  )
}
