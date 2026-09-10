import { useMemo, useState } from 'react'
import { plateauPoint } from './vqe.js'

/**
 * Fig. — the advice from the VQE chapter's plateau result, and the depth at
 * which it stops applying.
 *
 * The VQE chapter's own barren-plateau figure varies the number of qubits at
 * a fixed depth and finds a local observable's gradient survives far better
 * than a global one's. That figure earns real advice: keep observables
 * local. What it does not show, because it never varies depth on its own,
 * is that the advantage depth buys erodes as the circuit gets deeper, even
 * at a register this chapter never touches beyond it.
 *
 * So this figure holds the width fixed and sweeps depth instead, reusing
 * `plateauPoint` from the VQE chapter's own module exactly as written — the
 * same function, called with `layers` decoupled from `n` for the first time
 * in this course. It plots the ratio of the local variance to the global
 * variance. A ratio well above 1 is the local advantage in the numbers; a
 * ratio near 1 is that advantage gone.
 */

const N = 5
const LAYER_STEPS = [1, 2, 4, 8, 12, 16, 24, 32]
const SAMPLE_COUNTS = [48, 96, 200]

const W = 340
const H = 150
const PAD_X = 34
const PAD_Y = 18
const R_TOP = 4.2
const R_BOTTOM = 0.5

const xPix = (i) => PAD_X + (i / (LAYER_STEPS.length - 1)) * (W - 2 * PAD_X)
const yPix = (r) => PAD_Y + (1 - (Math.min(r, R_TOP) - R_BOTTOM) / (R_TOP - R_BOTTOM)) * (H - 2 * PAD_Y)

export default function PlateauDepth() {
  const [sampleIndex, setSampleIndex] = useState(1)
  const samples = SAMPLE_COUNTS[sampleIndex]

  const points = useMemo(
    () => LAYER_STEPS.map((layers) => {
      const p = plateauPoint(N, { layers, samples, seed: 2024 })
      return { layers, ratio: p.localVar / p.globalVar, localVar: p.localVar, globalVar: p.globalVar }
    }),
    [samples],
  )

  const first = points[0]
  const last = points[points.length - 1]
  const line = points.map((p, i) => `${xPix(i).toFixed(1)},${yPix(p.ratio).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-vqa-depth">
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

      <svg className="fig-vqa-depth-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ratio of a local observable's gradient variance to a global observable's, against circuit depth at fixed width">
        <line className="fig12-axis is-faint" x1={PAD_X} y1={yPix(1)} x2={W - 8} y2={yPix(1)} />
        <text className="fig12-axis-label" x={W - 8} y={yPix(1) - 5} textAnchor="end">ratio = 1, no advantage left</text>

        <polyline className="fig-vqa-depth-line" points={line} />
        {points.map((p, i) => (
          <g key={p.layers}>
            <circle className="fig-vqa-depth-dot" cx={xPix(i)} cy={yPix(p.ratio)} r="3" />
            <text className="fig12-axis-label" x={xPix(i)} y={H - 4} textAnchor="middle">{p.layers}</text>
          </g>
        ))}
      </svg>

      <p className="fig12-label">
        Circuit depth (layers), on the horizontal axis, at a fixed width of {N} qubits. The local-to-global variance ratio, on the vertical.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Ratio at depth {first.layers}</dt>
          <dd className="is-key">{first.ratio.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Ratio at depth {last.layers}</dt>
          <dd className={last.ratio < 1.5 ? 'is-bad' : ''}>{last.ratio.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Width, held fixed throughout</dt>
          <dd>{N} qubits</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${last.ratio < 1.5 ? ' is-warn' : ' is-on'}`}>
        At a shallow depth, a local observable's gradient varies several
        times more than a global one's: exactly the advantage the VQE
        chapter's own plateau figure measured. That advantage shrinks as the
        same {N}-qubit circuit is made deeper, with the width never changing
        at all, until the ratio sits close to 1 and there is little advantage
        left to spend.
      </p>

      <p className="fig12-note">
        Both curves are noisy at a small sample count, so read the trend
        across the whole depth range rather than any one point, and raise the
        sample count if a particular dip or rise looks suspicious. Nothing
        here contradicts the VQE chapter's result: it holds exactly as
        measured, at the depth it was measured at. This figure is about the
        axis that result did not vary.
      </p>
    </div>
  )
}
