import { useState } from 'react'
import { quantumWell, infiniteWellLevel } from '../../../lib/materials/bands.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - A GaAs quantum well in Al0.3Ga0.7As.
 *
 * The conduction band edge steps down by the band offset inside a GaAs layer
 * of width L between Al0.3Ga0.7As barriers. The bound electron levels, found
 * with the GaAs effective mass 0.067, are drawn across the well. Narrowing
 * the well raises every level and leaves fewer of them below the barrier.
 */

const BT_WELL_X = 0.3

const WIDTHS = [
  { value: 5, label: '5 nm' },
  { value: 10, label: '10 nm' },
  { value: 20, label: '20 nm' },
]

export default function BtWell() {
  const [L, setL] = useState(10)
  const w = quantumWell(L, BT_WELL_X)
  const W = 260
  const H = 200
  const bottom = H - 24
  const top = 22
  const sy = (E) => bottom - ((bottom - top) * E) / (w.depth * 1.15)
  const half = 4 + L * 4.5
  const cx = W / 2
  const edge = `M14 ${sy(w.depth)}H${cx - half}V${sy(0)}H${cx + half}V${sy(w.depth)}H${W - 14}`
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Well width" options={WIDTHS} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(17)} role="img" aria-label={`A ${L} nanometre well ${num(w.depth * 1000, 0)} millielectronvolts deep with ${w.levels.length} bound levels.`}>
        <path d={edge} fill="none" stroke="var(--border-strong)" strokeWidth="1.6" />
        {w.levels.map((E, i) => (
          <g key={E}>
            <line x1={cx - half} y1={sy(E)} x2={cx + half} y2={sy(E)} stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
            <text x={cx + half + 4} y={sy(E) + 3} fontSize="8" fill="var(--text-secondary)">E{i + 1} = {num(E * 1000, 1)} meV</text>
          </g>
        ))}
        <text x={18} y={sy(w.depth) - 5} fontSize="8" fill="var(--text-muted)">AlGaAs</text>
        <text x={cx} y={bottom + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">GaAs, {L} nm</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Well depth <b>{num(w.depth * 1000, 1)} meV</b>, bound levels <b>{w.levels.length}</b></span>
        <span>Lowest level <b>{num(w.levels[0] * 1000, 1)} meV</b>; an infinite well of the same width gives {num(infiniteWellLevel(1, L) * 1000, 1)} meV</span>
      </p>
    </div>
  )
}
