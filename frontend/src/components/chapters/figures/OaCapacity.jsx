import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { SITES, CUSTOMERS, capacityExact, openNames } from '../../../lib/optimisation/applications.js'
import { num, SCALE_CHOICES } from './oaShared.js'

/**
 * Fig. - capacity planning: which sites to open and who each one serves.
 *
 * Squares are candidate sites (filled when open), circles are customers
 * sized by demand, and each line joins a customer to the site serving it in
 * the cheapest plan. Scaling the fixed costs moves the answer: cheap sites
 * favour two sites near their customers, dear sites favour one big Centre.
 */

const W = 220
const PAD = 14
const sc = (v) => PAD + ((W - 2 * PAD) * v) / 10

export default function OaCapacity() {
  const [scale, setScale] = useState(1)
  const r = capacityExact(scale)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Fixed costs" options={SCALE_CHOICES} value={scale} onChange={setScale} />
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(16)} role="img"
        aria-label={`Fixed costs times ${scale}: open ${openNames(r.open).join(' and ')}, total cost ${num(r.cost)}.`}>
        <rect x={PAD} y={PAD} width={W - 2 * PAD} height={W - 2 * PAD} fill="none" stroke="var(--border)" />
        {CUSTOMERS.map((c, i) => {
          const s = SITES[r.assign[i]]
          return <line key={c.name} x1={sc(c.at[0])} y1={W - sc(c.at[1])} x2={sc(s.at[0])} y2={W - sc(s.at[1])} stroke="var(--ch-accent)" strokeWidth="1.5" />
        })}
        {SITES.map((s, f) => {
          const open = (r.open >> f) & 1
          return (
            <g key={s.name}>
              <rect x={sc(s.at[0]) - 7} y={W - sc(s.at[1]) - 7} width="14" height="14"
                fill={open ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--text-primary)" />
              <text x={sc(s.at[0]) + 10} y={W - sc(s.at[1]) + 3} fontSize="8.5" fill="var(--text-secondary)">{s.name}</text>
            </g>
          )
        })}
        {CUSTOMERS.map((c) => (
          <g key={c.name}>
            <circle cx={sc(c.at[0])} cy={W - sc(c.at[1])} r={2 + c.demand / 8} fill="var(--text-primary)" />
            <text x={sc(c.at[0]) - 8} y={W - sc(c.at[1]) + 3} fontSize="8.5" textAnchor="end" fill="var(--text-secondary)">{c.name}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Open: <b>{openNames(r.open).join(' and ')}</b></span>
        <span>Total <b>{num(r.cost)}</b> = fixed {num(r.fixed)} + serving {num(r.serve)}</span>
        <span>Loads: {SITES.map((s, f) => `${s.name} ${r.load[f]} of ${s.cap}`).join(', ')}</span>
      </p>
    </div>
  )
}
