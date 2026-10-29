import { useState } from 'react'
import { COUNTS, COUNTS_ORDER, total, sortedKeys, byFrequency } from '../../../lib/programming/algorithms.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. a dictionary of counts, drawn.
 *
 * The bars are COUNTS, 1,024 shots of a Bell pair with a few readout errors.
 * The chips choose the order: dictionary order, sorted(counts) (by key) or
 * sorted(counts, key=counts.get, reverse=True) (by count). The bars are the
 * same in every order; only the order of the keys changes.
 */

const ORDERS = {
  dict: { label: 'As stored', code: 'list(counts)', keys: () => COUNTS_ORDER },
  key: { label: 'By key', code: 'sorted(counts)', keys: () => sortedKeys(COUNTS) },
  count: { label: 'By count', code: 'sorted(counts, key=counts.get, reverse=True)', keys: () => byFrequency(COUNTS) },
}

const W = 260
const H = 140
const BW = 40

export default function PaCounts() {
  const [order, setOrder] = useState('dict')
  const keys = ORDERS[order].keys()
  const n = total(COUNTS)
  const top = 520
  const sy = (v) => H - 26 - ((H - 46) * v) / top

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Order of the keys" value={order} onChange={setOrder}
          options={Object.entries(ORDERS).map(([k, o]) => ({ value: k, label: o.label }))} />
      </div>
      <p className="fig-dm-readout"><code>{ORDERS[order].code}</code></p>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Counts in the order ${keys.join(', ')}: ${keys.map((k) => `${k} ${COUNTS[k]}`).join(', ')}.`}>
        <line x1="20" y1={H - 26} x2={W - 10} y2={H - 26} stroke="var(--border-strong)" />
        {keys.map((k, i) => {
          const x = 30 + i * ((W - 50) / 4) + 6
          return (
            <g key={k}>
              <rect x={x} y={sy(COUNTS[k])} width={BW} height={H - 26 - sy(COUNTS[k])} fill="var(--ch-accent)" opacity="0.85" />
              <text x={x + BW / 2} y={sy(COUNTS[k]) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{COUNTS[k]}</text>
              <text x={x + BW / 2} y={H - 12} fontSize="10" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{`'${k}'`}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>sum(counts.values()): <b>{n}</b></span>
        <span>counts[&apos;11&apos;] / shots: <b>{(COUNTS['11'] / n).toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Keys in the order ${keys.join(', ')}.`} />
    </div>
  )
}
