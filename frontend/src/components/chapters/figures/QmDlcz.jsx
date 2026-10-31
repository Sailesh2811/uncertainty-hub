import { useState } from 'react'
import { dlczCross, dlczMultiShare, dlczRate } from '../../../lib/qcomm/memories.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { num, sci } from './qmShared.js'

/**
 * Fig. - The DLCZ trade-off between rate and purity.
 *
 * Against the write probability p (log axis, 10⁻³ to 0.3): the
 * Stokes, anti-Stokes cross-correlation 1 + 1/p (solid), and the share of
 * heralded attempts that hold two or more excitations, p/(1 + p) (dashed).
 * The readout adds the heralded write rate at a million attempts a second
 * and detection efficiency 0.5. At p = 0.01: 101, 0.0099 and 5,000 per
 * second; at p = 0.05: 21, 0.048 and 25,000.
 */

const W = 270
const H = 170
const PS = [0.01, 0.05, 0.1]

export default function QmDlcz() {
  const [p, setP] = useState(0.01)
  const left = 30
  const right = W - 30
  const top = 10
  const bottom = H - 26
  const sx = logScale(1e-3, 0.3, left, right)
  const sy = logScale(1e-3, 1e3, bottom, top)
  const curve = (f) => {
    let d = ''
    for (let i = 0; i <= 120; i += 1) {
      const v = 10 ** (-3 + (Math.log10(0.3) + 3) * (i / 120))
      d += `${i ? 'L' : 'M'}${sx(v).toFixed(1)} ${sy(f(v)).toFixed(1)}`
    }
    return d
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Write probability" options={PS.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onChange={setP} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At p = ${p}: cross-correlation ${num(dlczCross(p), 0)}, multi-excitation share ${sci(dlczMultiShare(p), 2)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-3, -1, 1, 3].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[-3, -2, -1].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={bottom + 11} e={e} />)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">write probability p</text>
        <path d={curve(dlczCross)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={curve(dlczMultiShare)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x={sx(0.0015)} y={sy(dlczCross(0.0015)) + 10} fontSize="7" fill="var(--ch-accent, var(--accent))">cross-correlation</text>
        <text x={sx(0.02)} y={sy(dlczMultiShare(0.02)) - 4} fontSize="7" fill="var(--text-secondary)">two or more</text>
        <line x1={sx(p)} y1={top} x2={sx(p)} y2={bottom} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Cross-correlation: <b>{num(dlczCross(p), 0)}</b></span>
        <span>Two or more: <b>{sci(dlczMultiShare(p), 2)}</b></span>
        <span>Heralded writes: <b>{Math.round(dlczRate(p, 0.5, 1e6)).toLocaleString('en-US')} per s</b></span>
      </p>
    </div>
  )
}
