import { useState } from 'react'
import { P_THRESHOLD, thresholdCurve, logicalErrorRate } from './surfaceCode.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — physical error rate against logical error rate, for three distances.
 *
 * The three curves come from `thresholdCurve`, one call per distance. Below
 * p_th every larger distance sits under the smaller ones: more redundancy
 * pays off. Above p_th the same ordering reverses, and dragging the marker
 * past the dashed threshold line is the fastest way to feel why "just make
 * the patch bigger" stops being good advice there.
 */

const CURVES = [3, 5, 7]
const W = 220
const H = 160

export default function SurfaceThreshold() {
  const [p, setP] = useState(0.006)

  const series = CURVES.map((d) => ({ d, points: thresholdCurve(d, 40, 0.03) }))
  const maxLog = -Math.log10(1e-9)

  const xOf = (pv) => (pv / 0.03) * W
  const yOf = (pl) => {
    const clamped = Math.max(pl, 1e-9)
    const l = -Math.log10(clamped)
    return H - (l / maxLog) * H
  }

  return (
    <div className="fig12-panel fig-surf-threshold">
      <label className="fig12-slider">
        <span>Physical error rate p = <b>{p.toFixed(4)}</b></span>
        <input
          type="range"
          min={0.0001}
          max={0.03}
          step={0.0001}
          value={p}
          onChange={(e) => setP(Number(e.target.value))}
          aria-valuetext={`p ${p.toFixed(4)}, ${p < P_THRESHOLD ? 'below' : 'above'} threshold`}
        />
      </label>

      <svg
        className="fig-surf-threshold-svg"
        viewBox={`0 0 ${W + 20} ${H + 24}`}
        role="img"
        aria-label="Logical error rate against physical error rate, for three code distances, with a threshold line"
      >
        <g transform="translate(14,4)">
          <line x1={xOf(P_THRESHOLD)} y1={0} x2={xOf(P_THRESHOLD)} y2={H} className="fig12-axis is-faint" strokeDasharray="3,3" />
          {series.map(({ d, points }) => (
            <polyline
              key={d}
              className={`fig-surf-threshold-line fig-surf-threshold-d${d}`}
              points={points.map((pt) => `${xOf(pt.p)},${yOf(pt.pL)}`).join(' ')}
              fill="none"
            />
          ))}
          <line x1={0} y1={H} x2={W} y2={H} className="fig12-axis" />
          <line x1={0} y1={0} x2={0} y2={H} className="fig12-axis" />
          <circle cx={xOf(p)} cy={yOf(Math.min(1, logicalErrorRate(p, 5)))} r="3" className="fig-surf-threshold-marker" />
        </g>
        <text className="fig12-axis-label" x={14} y={H + 20}>p = 0</text>
        <text className="fig12-axis-label" x={W - 6} y={H + 20} textAnchor="end">p = 0.03</text>
        <text className="fig12-axis-label" x={xOf(P_THRESHOLD) + 16} y={14}>pₜₕ</text>
      </svg>

      <dl className="fig12-readout">
        {series.map(({ d }) => (
          <div key={d}>
            <dt>d = {d}, logical error rate</dt>
            <dd className={p < P_THRESHOLD ? 'is-key' : 'is-bad'}>
              {Math.min(1, logicalErrorRate(p, d)).toExponential(2)}
            </dd>
          </div>
        ))}
      </dl>
      <SettledReadout
        text={`Logical error rate: ${series.map(({ d }) => `d ${d}, ${Math.min(1, logicalErrorRate(p, d)).toExponential(2)}`).join('; ')}. ${p < P_THRESHOLD ? 'Below threshold, larger d is better.' : 'Above threshold, larger d is worse.'}`}
      />

      <p className={`fig12-verdict${p < P_THRESHOLD ? ' is-on' : ' is-warn'}`}>
        {p < P_THRESHOLD
          ? 'Below threshold, d = 7 beats d = 5 beats d = 3. Increasing distance is a genuine improvement here.'
          : 'Above threshold the same ordering has flipped: the largest distance now has the highest logical error rate. Making the patch bigger here makes the logical qubit worse, not better.'}
      </p>

      <p className="fig12-note">
        The curves are the standard near-threshold scaling law, p<sub>L</sub>{' '}
        approximately p<sub>th</sub>(p / p<sub>th</sub>)<sup>(d+1)/2</sup>, the same kind of closed-form
        model the QEC chapter used for the three qubit code. It is
        the honest shape of the real curve near threshold, not a substitute for
        running an actual decoder on an actual noise model, which is where
        published threshold numbers, including the one this chapter quotes,
        actually come from.
      </p>
    </div>
  )
}
