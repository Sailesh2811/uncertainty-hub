import { useState } from 'react'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { COW_SLOTS, cowFigure } from './bcdShared.js'

/**
 * Fig. - a COW pulse train and the pairs the monitoring line checks.
 *
 * Six slots of two time bins: 0, 1, 0, a decoy, 1, 0. A bit 0 is a pulse in
 * the first bin, a bit 1 a pulse in the second, a decoy a pulse in both. The
 * arcs join neighbouring non-empty pulses: those are the pairs whose phase
 * the monitoring interferometer compares. Two of the three cross a bit
 * boundary (a 1 followed by a 0). Pick a slot for Eve to read: she resends a
 * fresh pulse whose phase is unrelated to its neighbours, and every arc
 * touching that slot is broken.
 */

const BW = 18
const X0 = 14
const Y = 58

export default function BcdCow() {
  const [eve, setEve] = useState(-1)
  const { bins, pairs, boundary, broken } = cowFigure(eve)
  const touched = (i) => Math.floor(i / 2) === eve
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Eve reads" options={[{ value: -1, label: 'No slot' }, { value: 3, label: 'The decoy' }, { value: 4, label: 'The fifth slot' }]} value={eve} onChange={setEve} />
      </div>
      <svg viewBox="0 0 250 92" style={svgStyle(20)} role="img"
        aria-label={`Six COW slots with ${pairs.length} monitored pairs, ${boundary} across bit boundaries; ${broken} broken by Eve.`}>
        {COW_SLOTS.map((k, s) => (
          <g key={s}>
            <rect x={X0 + s * 2 * BW} y={Y - 30} width={2 * BW} height={36} fill="none" stroke="var(--border)" />
            <text x={X0 + s * 2 * BW + BW} y={Y + 18} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{k === 'decoy' ? 'decoy' : `bit ${k}`}</text>
          </g>
        ))}
        {bins.map((b, i) => (b ? (
          <rect key={i} x={X0 + i * BW + 5} y={Y - 18} width={8} height={24}
            fill={touched(i) ? 'none' : 'var(--ch-accent, var(--accent))'} stroke="var(--ch-accent, var(--accent))" />
        ) : null))}
        {pairs.map((i) => {
          const x1 = X0 + (i - 1) * BW + 9
          const x2 = X0 + i * BW + 9
          const bad = touched(i) || touched(i - 1)
          return (
            <path key={i} d={`M${x1},${Y - 20} Q${(x1 + x2) / 2},${Y - 40} ${x2},${Y - 20}`} fill="none"
              stroke={bad ? 'var(--text-muted)' : 'var(--text-primary)'} strokeWidth="1.5" strokeDasharray={bad ? '2 2' : undefined} />
          )
        })}
        <text x={X0} y={10} fontSize="8" fill="var(--text-muted)">time →</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Monitored pairs: <b>{pairs.length}</b></span>
        <span>Across a boundary: <b>{boundary}</b></span>
        <span>Broken by Eve: <b>{broken}</b></span>
      </p>
      <SettledReadout text={`${pairs.length} monitored pairs, ${broken} broken by Eve.`} />
    </div>
  )
}
