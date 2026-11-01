import { knapsackProblem, branchAndCut } from '../../../lib/optimisation/integer.js'
import { svgStyle } from './deShared.js'
import { num } from './bbShared.js'

/**
 * Fig. - branch and cut on the knapsack.
 *
 * Add 0 to 3 Gomory cuts at the root, then branch. Bars: nodes solved,
 * depth-first (accent) and best-first (outlined). The root bound under each
 * pair falls from 27.57 to 27.33, then 27. Depth-first goes from 23 nodes to
 * 1. Best-first starts at 5 and gets worse with one cut, 7 nodes, before it
 * improves: a cut helps the bound, but it changes the tree, and not always
 * for the better.
 */

const K = [0, 1, 2, 3]
const RUNS = K.map((k) => ({
  k,
  depth: branchAndCut(knapsackProblem(), k, { order: 'depth' }),
  best: branchAndCut(knapsackProblem(), k, { order: 'best' }),
}))
const W = 280
const H = 170
const PAD = { l: 30, r: 10, t: 12, b: 40 }
const MAX = 24
const sy = (v) => H - PAD.b - ((H - PAD.t - PAD.b) * v) / MAX
const slot = (W - PAD.l - PAD.r) / K.length

export default function BbBranchCut() {
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`Nodes solved with 0 to 3 root cuts. Depth-first: ${RUNS.map((r) => r.depth.count).join(', ')}. Best-first: ${RUNS.map((r) => r.best.count).join(', ')}.`}>
        <line x1={PAD.l} y1={sy(0)} x2={W - PAD.r} y2={sy(0)} stroke="var(--border-strong)" />
        {[0, 10, 20].map((v) => <text key={v} x={PAD.l - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>)}
        <text x={PAD.l} y={PAD.t - 2} fontSize="8" fill="var(--text-muted)">nodes</text>
        {RUNS.map((r, i) => {
          const x0 = PAD.l + i * slot + slot / 2
          return (
            <g key={r.k}>
              <rect x={x0 - 15} y={sy(r.depth.count)} width="13" height={sy(0) - sy(r.depth.count)} fill="var(--ch-accent)" />
              <rect x={x0 + 2} y={sy(r.best.count)} width="13" height={sy(0) - sy(r.best.count)} fill="var(--surface-soft)" stroke="var(--ch-accent)" />
              <text x={x0 - 8.5} y={sy(r.depth.count) - 3} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{r.depth.count}</text>
              <text x={x0 + 8.5} y={sy(r.best.count) - 3} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{r.best.count}</text>
              <text x={x0} y={sy(0) + 12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{r.k} {r.k === 1 ? 'cut' : 'cuts'}</text>
              <text x={x0} y={sy(0) + 23} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">bound {num(r.depth.rootZ, 2)}</text>
            </g>
          )
        })}
        <rect x={W - PAD.r - 98} y={PAD.t} width="8" height="8" fill="var(--ch-accent)" />
        <text x={W - PAD.r - 87} y={PAD.t + 7} fontSize="8" fill="var(--text-secondary)">depth-first</text>
        <rect x={W - PAD.r - 98} y={PAD.t + 12} width="8" height="8" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
        <text x={W - PAD.r - 87} y={PAD.t + 19} fontSize="8" fill="var(--text-secondary)">best-first</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Depth-first: <b>{RUNS.map((r) => r.depth.count).join(', ')}</b></span>
        <span>Best-first: <b>{RUNS.map((r) => r.best.count).join(', ')}</b></span>
      </p>
    </div>
  )
}
