import { svgStyle } from './deShared.js'
import { TSP_PENALTIES } from '../../../lib/optimisation/applications.js'
import { tspPenaltyRows } from './oaShared.js'

/**
 * Fig. - how the penalty weight A decides what a QUBO solver returns.
 *
 * Five cities (seed 1), the 25-variable TSP QUBO, 40 seeded simulated
 * annealing runs at each A (in units of the longest distance). Grey bars
 * count runs that ended on a valid tour; accent bars count runs that ended
 * on the shortest tour. Too small an A and no run is valid; large A makes
 * every run valid but buries the distances, so fewer find the shortest.
 */

const W = 300
const H = 160
const PAD_L = 28
const PAD_B = 28
const TOP = 10
const RUNS = 40

const slot = (W - PAD_L - 10) / TSP_PENALTIES.length
const sy = (v) => H - PAD_B - ((H - PAD_B - TOP) * v) / RUNS

export default function OaTspPenalty() {
  // Computed on first render, not at import; annealTsp caches its runs.
  const TSP_PENALTY_ROWS = tspPenaltyRows(RUNS)
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Valid and shortest tours out of 40 runs: ${TSP_PENALTY_ROWS.map((r) => `A ${r.A}: ${r.feasible} valid, ${r.optimal} shortest`).join('; ')}.`}>
        <line x1={PAD_L} y1={H - PAD_B} x2={W - 10} y2={H - PAD_B} stroke="var(--border-strong)" />
        {[0, 20, 40].map((v) => (
          <text key={v} x={PAD_L - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {TSP_PENALTY_ROWS.map((r, i) => {
          const x = PAD_L + i * slot + slot * 0.18
          const w = slot * 0.3
          return (
            <g key={r.A}>
              <rect x={x} y={sy(r.feasible)} width={w} height={H - PAD_B - sy(r.feasible)} fill="var(--text-secondary)" fillOpacity="0.5" />
              <rect x={x + w + 2} y={sy(r.optimal)} width={w} height={H - PAD_B - sy(r.optimal)} fill="var(--ch-accent)" />
              <text x={x + w} y={H - PAD_B + 11} fontSize="8.5" textAnchor="middle" fill="var(--text-secondary)">A = {r.A}</text>
              <text x={x + w / 2} y={sy(r.feasible) - 3} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{r.feasible}</text>
              <text x={x + w * 1.5 + 2} y={sy(r.optimal) - 3} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{r.optimal}</text>
            </g>
          )
        })}
        <text x={W - 10} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">penalty weight, in longest distances</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Grey: valid tours of 40 runs</span>
        <span>Accent: shortest tours of 40 runs</span>
      </p>
    </div>
  )
}
