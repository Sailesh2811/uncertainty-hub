import { RING6, RING6_DEPTH_CURVE, maxCut } from './qaoa.js'

/**
 * Fig. — depth against the ratio it reaches.
 *
 * The triangle in part 5 was already nearly solved at p = 1, because its
 * diameter is 1. The 6-node ring is not: one layer's light cone reaches only
 * each edge's own two endpoints, so it cannot yet tell a good local choice
 * from a locally identical bad one two steps away, and the curve below is
 * where that shows up as a number rather than a claim.
 *
 * Every point is warm-started from the one before it, with the new layer's
 * angles opened at zero, which is why the curve cannot go down: an all-zero
 * extra layer is the identity, so depth p + 1 can always at least match depth
 * p. `depthCurve` in qaoa.js is the code that does this, and the claims table
 * at the end of the chapter states it as the "more layers" row.
 */

const W = 260
const H = 150
const PAD = 30
const best = maxCut(RING6)

const xPix = (p) => PAD + ((p - 1) / 3) * (W - 2 * PAD)
const yPix = (ratio) => PAD + (1 - ratio) * (H - 2 * PAD)

export default function QaoaDepthRatio() {
  const points = RING6_DEPTH_CURVE.map((row) => ({ ...row, ratio: row.value / best }))
  const line = points.map((r) => `${xPix(r.p).toFixed(1)},${yPix(r.ratio).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-qaoa-depth">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The best reachable approximation ratio on the 6-node ring, against QAOA depth">
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(1)} x2={W - PAD} y2={yPix(1)} />
        <text className="fig12-axis-label" x={W - PAD} y={yPix(1) - 4} textAnchor="end">the true optimum</text>

        <polyline className="fig-qaoa-depth-line" points={line} />
        {points.map((r) => (
          <g key={r.p}>
            <circle className="fig-qaoa-depth-dot" cx={xPix(r.p)} cy={yPix(r.ratio)} r="4" />
            <text className="fig12-axis-label" x={xPix(r.p)} y={H - 6} textAnchor="middle">p = {r.p}</text>
            <text className="fig-qaoa-depth-value" x={xPix(r.p)} y={yPix(r.ratio) - 9} textAnchor="middle">
              {(r.ratio * 100).toFixed(1)}%
            </text>
          </g>
        ))}
      </svg>

      <dl className="fig12-readout">
        <div><dt>p = 1</dt><dd>{RING6_DEPTH_CURVE[0].value.toFixed(2)} of {best}</dd></div>
        <div><dt>p = 4</dt><dd className="is-key">{RING6_DEPTH_CURVE[3].value.toFixed(2)} of {best}</dd></div>
        <div><dt>Ring size</dt><dd>6 nodes, 6 edges</dd></div>
      </dl>

      <p className="fig12-verdict is-on">
        One layer reaches 75%. By four layers the search finds 97.6%, still
        short of certainty and climbing, at the cost of eight more angles to
        tune and a longer circuit to run.
      </p>
    </div>
  )
}
