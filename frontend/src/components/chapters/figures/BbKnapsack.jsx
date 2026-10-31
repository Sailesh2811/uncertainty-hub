import { KNAPSACK, knapsackDP } from '../../../lib/optimisation/integer.js'
import { svgStyle } from './deShared.js'

/**
 * Fig. - the knapsack by dynamic programming.
 *
 * Row i, column w: the best value using the first i items with total weight
 * at most w. Each cell is the larger of the cell above (leave item i out) and
 * the cell above and w(i) to the left plus v(i) (put it in). The outlined
 * cells trace the answer back from the corner: where a cell differs from the
 * one above, that item is in. 90 cells, one pass, and the corner is 27.
 */

const DP = knapsackDP()
const n = KNAPSACK.values.length
const C = KNAPSACK.capacity
const cw = 17
const ch = 16
const L = 52
const T = 22
const W = L + (C + 1) * cw + 6
const H = T + (n + 1) * ch + 6

// The cells the traceback passes through.
const path = new Set()
{
  let w = C
  for (let i = n; i >= 1; i -= 1) {
    path.add(`${i},${w}`)
    if (DP.table[i][w] !== DP.table[i - 1][w]) w -= KNAPSACK.weights[i - 1]
  }
  path.add(`0,${w}`)
}

export default function BbKnapsack() {
  const max = DP.value
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(26)} role="img"
        aria-label={`The dynamic-programming table for the knapsack, ${n + 1} rows by ${C + 1} columns. The corner value is ${DP.value}; the chosen items are ${DP.chosen.map((i) => i + 1).join(', ')}.`}>
        <text x={L} y={10} fontSize="7.5" fill="var(--text-muted)">capacity w →</text>
        {Array.from({ length: C + 1 }, (_, w) => (
          <text key={`h${w}`} x={L + w * cw + cw / 2} y={T - 3} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{w}</text>
        ))}
        {DP.table.map((row, i) => (
          <g key={i}>
            <text x={L - 4} y={T + i * ch + ch / 2 + 3} fontSize="7" textAnchor="end" fill="var(--text-muted)">
              {i === 0 ? 'none' : `item ${i} (${KNAPSACK.weights[i - 1]}, ${KNAPSACK.values[i - 1]})`}
            </text>
            {row.map((v, w) => {
              const on = path.has(`${i},${w}`)
              return (
                <g key={w}>
                  <rect x={L + w * cw} y={T + i * ch} width={cw - 1} height={ch - 1} fill="var(--ch-accent)" fillOpacity={0.05 + 0.4 * (v / max)}
                    stroke={on ? 'var(--text-primary)' : 'none'} strokeWidth="1.2" />
                  <text x={L + w * cw + cw / 2 - 0.5} y={T + i * ch + ch / 2 + 2.5} fontSize="7" textAnchor="middle" fill="var(--text-primary)">{v}</text>
                </g>
              )
            })}
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Cells filled: <b>{n} × {C + 1} = {DP.cells}</b></span>
        <span>Best value: <b>{DP.value}</b></span>
        <span>Items in: <b>{DP.chosen.map((i) => i + 1).join(', ')}</b></span>
      </p>
    </div>
  )
}
