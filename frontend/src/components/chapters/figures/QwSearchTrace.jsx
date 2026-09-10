import { useMemo, useState } from 'react'
import { SEARCH_SIZES, searchTrace } from './quantumWalks.js'

/**
 * Fig. — a continuous-time walk built to find one marked node.
 *
 * The Hamiltonian is the complete graph's adjacency matrix, adjusted so the
 * marked node's own diagonal entry is lower than every other's: H = -A/n -
 * |m><m|. Starting from the uniform superposition, probability at the marked
 * node rises from 1/n toward 1, oscillates, and falls again if the walk is
 * left running. The peak is what a real search would stop at.
 */

const W = 300
const H = 140
const PAD = 24

export default function QwSearchTrace() {
  const [n, setN] = useState(18)
  const trace = useMemo(() => searchTrace(n, 200), [n])
  const tMax = trace[trace.length - 1].t
  const peak = trace.reduce((best, r) => (r.prob > best.prob ? r : best), trace[0])

  const xPix = (t) => PAD + (t / tMax) * (W - 2 * PAD)
  const yPix = (p) => PAD + (1 - p) * (H - 2 * PAD)
  const line = trace.map((r) => `${xPix(r.t).toFixed(1)},${yPix(r.prob).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-qw-panel">
      <div className="fig12-chips">
        {SEARCH_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            className={`fig12-chip${size === n ? ' is-active' : ''}`}
            onClick={() => setN(size)}
          >
            n = {size}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Probability at the marked vertex, against time">
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(1 / n)} x2={W - PAD} y2={yPix(1 / n)} />
        <text className="fig12-axis-label" x={PAD} y={yPix(1 / n) - 4}>starts at 1/n</text>
        <polyline className="fig-qw-quantum-line" points={line} />
        <circle className="fig-qw-peak-dot" cx={xPix(peak.t)} cy={yPix(peak.prob)} r="4" />
      </svg>

      <dl className="fig12-readout">
        <div><dt>Peak probability</dt><dd className="is-key">{peak.prob.toFixed(3)}</dd></div>
        <div><dt>Time of the peak</dt><dd>{peak.t.toFixed(2)}</dd></div>
        <div><dt>Starting probability</dt><dd>1/{n} = {(1 / n).toFixed(3)}</dd></div>
      </dl>

      <p className="fig12-verdict is-on">
        Probability at the marked node climbs from 1/n to almost 1, at a time
        that grows with the graph, then falls again if the walk keeps
        running. Part 8 measures exactly how that peak time scales with n.
      </p>
    </div>
  )
}
