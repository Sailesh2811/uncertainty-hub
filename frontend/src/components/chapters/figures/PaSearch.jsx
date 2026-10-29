import { useState } from 'react'
import { ITEMS, linearSearch, binarySearch } from '../../../lib/programming/algorithms.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. linear and binary search over the same sorted list.
 *
 * The cells are list(range(0, 100, 3)), 34 numbers. Choose a target. Binary
 * search's probes are numbered in the order it looks at them: each one halves
 * the part of the list still in play. The linear count is how many cells a
 * left-to-right scan reads before it stops.
 */

const COLS = 17
const CW = 16
const CH = 18
const W = COLS * CW + 8
const H = 2 * CH + 22

export default function PaSearch() {
  const [target, setTarget] = useState(57)
  const lin = linearSearch(ITEMS, target)
  const bin = binarySearch(ITEMS, target)
  const order = new Map(bin.looked.map((idx, i) => [idx, i + 1]))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>target</span>
          <input type="range" min="0" max="99" step="1" value={target} onChange={(e) => setTarget(Number(e.target.value))}
            aria-label="Number to search for" aria-valuetext={String(target)} />
          <b>{target}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Searching for ${target}. ${bin.index >= 0 ? `Found at index ${bin.index}` : 'Not in the list'}. Binary search looked at indices ${bin.looked.join(', ')}.`}>
        {ITEMS.map((v, i) => {
          const x = 4 + (i % COLS) * CW
          const y = 4 + Math.floor(i / COLS) * (CH + 10)
          const hit = order.has(i)
          const found = i === bin.index
          return (
            <g key={v}>
              <rect x={x} y={y} width={CW - 1} height={CH} rx="2"
                fill={found ? 'var(--signal)' : hit ? 'var(--ch-accent)' : 'var(--surface-soft)'}
                fillOpacity={found ? 0.9 : hit ? 0.25 : 1} stroke="var(--border)" />
              <text x={x + (CW - 1) / 2} y={y + 12} fontSize="7" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{v}</text>
              {hit && <text x={x + (CW - 1) / 2} y={y + CH + 8} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{order.get(i)}</text>}
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span><code>binary_search</code>: <b>({bin.index}, {bin.probes})</b></span>
        <span><code>linear_search</code>: <b>({lin.index}, {lin.probes})</b></span>
      </p>
      <SettledReadout text={`Target ${target}: binary search ${bin.probes} probes, linear search ${lin.probes}.`} />
    </div>
  )
}
