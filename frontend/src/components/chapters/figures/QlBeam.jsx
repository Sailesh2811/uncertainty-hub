import { useState } from 'react'
import { groundLink, GROUND_LINK } from '../../../lib/qcomm/links.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { db, metres } from './qlShared.js'

/**
 * Fig. - A 1550 nm beam spreading over a horizontal path.
 *
 * Beam radius against range for a 5 cm waist, in still air and with
 * turbulence of Fried parameter r0 = 5 cm or 2 cm (the spread 2λ/(π r0)
 * added in quadrature). The dashed line is the 10 cm receiver radius. The
 * readout gives the geometric loss at the chosen range: at 144 km, 20.1 dB
 * in still air, 27.0 dB at r0 = 5 cm and 34.2 dB at 2 cm.
 */

const W = 300
const H = 180
const LMAX = 150
const WMAX = 8
const R0S = [
  { value: 'none', label: 'Still air', r0: null },
  { value: '5', label: 'r0 = 5 cm', r0: 0.05 },
  { value: '2', label: 'r0 = 2 cm', r0: 0.02 },
]

export default function QlBeam() {
  const [k, setK] = useState('5')
  const [L, setL] = useState(144)
  const left = 30
  const right = W - 12
  const top = 8
  const bottom = H - 26
  const sx = lin(0, LMAX, left, right)
  const sy = lin(0, WMAX, bottom, top)
  const curve = (r0) => {
    let d = ''
    for (let i = 0; i <= 150; i += 1) {
      const z = (LMAX * i) / 150
      const w = Math.min(WMAX, groundLink({ ...GROUND_LINK, rangeKm: Math.max(z, 1e-3), r0 }).w)
      d += `${i ? 'L' : 'M'}${sx(z).toFixed(1)} ${sy(w).toFixed(1)}`
    }
    return d
  }
  const chosen = R0S.find((o) => o.value === k)
  const g = groundLink({ ...GROUND_LINK, rangeKm: L, r0: chosen.r0 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Turbulence" options={R0S} value={k} onChange={setK} />
        <Chips label="Range" options={[10, 50, 144].map((v) => ({ value: v, label: `${v} km` }))} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`${chosen.label} at ${L} km: beam radius ${metres(g.w)}, geometric loss ${db(g.geometricDb)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 2, 4, 6, 8].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[0, 50, 100, 150].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">beam radius (m)</text>
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">range (km)</text>
        <line x1={left} y1={sy(GROUND_LINK.rRx)} x2={right} y2={sy(GROUND_LINK.rRx)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        {R0S.map((o) => (
          <path key={o.value} d={curve(o.r0)} fill="none"
            stroke={o.value === k ? 'var(--ch-accent, var(--accent))' : 'var(--text-muted)'}
            strokeWidth={o.value === k ? 1.8 : 1} />
        ))}
        <line x1={sx(L)} y1={top} x2={sx(L)} y2={bottom} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Beam radius: <b>{metres(g.w)}</b></span>
        <span>Geometric loss: <b>{db(g.geometricDb)}</b></span>
        <span>With 0.1 dB/km of air: <b>{db(g.totalDb)}</b></span>
      </p>
    </div>
  )
}
