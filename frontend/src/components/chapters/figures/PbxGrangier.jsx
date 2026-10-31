import { useState } from 'react'
import { grangier } from '../../../lib/lab/photons.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { PUMPS, num, sci } from './pbxShared.js'

/**
 * Fig. - The anticorrelation parameter α against pump power.
 *
 * α = P(hAB)P(h)/(P(hA)P(hB)) for the heralded photon sent to a 50:50 beam
 * splitter. Every classical field gives α ≥ 1 and a laser gives exactly 1
 * (the line). The heralded source sits far below: α grows with the pump only
 * because two pairs sometimes share a window, about 1.7 times the mean
 * number of pairs per window for this source.
 */

const W = 300
const H = 180
const left = 34
const right = W - 12
const top = 10
const bottom = H - 28
const P0 = 0.5
const P1 = 200
const A0 = 1e-4
const A1 = 10
const sx = logScale(P0, P1, left, right)
const sy = logScale(A0, A1, bottom, top)

const pumps = Array.from({ length: 41 }, (_, i) => P0 * (P1 / P0) ** (i / 40))
const path = pumps.map((p, i) => `${i ? 'L' : 'M'}${sx(p).toFixed(1)} ${sy(grangier(p).alpha).toFixed(1)}`).join('')

export default function PbxGrangier() {
  const [pump, setPump] = useState(10)
  const g = grangier(pump)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Pump power" options={PUMPS.map((v) => ({ value: v, label: `${v} mW` }))} value={pump} onChange={setPump} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`At ${pump} mW the heralded source gives alpha ${num(g.alpha, 4)}, against 1 for a laser.`}>
        <rect x={left} y={top} width={right - left} height={sy(1) - top} fill="var(--surface-soft)" />
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-4, -3, -2, -1, 0, 1].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[1, 10, 100].map((v) => <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">pump power (mW)</text>
        <line x1={left} y1={sy(1)} x2={right} y2={sy(1)} stroke="var(--text-primary)" strokeWidth="1.2" />
        <text x={left + 4} y={sy(1) - 4} fontSize="7" fill="var(--text-primary)">laser: α = 1; every classical field: α ≥ 1</text>
        <path d={path} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <text x={sx(1.2)} y={sy(grangier(1.2).alpha) - 6} fontSize="7" fill="var(--ch-accent, var(--accent))">heralded photon</text>
        <circle cx={sx(pump)} cy={sy(g.alpha)} r="2.5" fill="var(--ch-accent, var(--accent))" />
        <text x={left + 4} y={top + 8} fontSize="8" fill="var(--text-secondary)">α</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Pairs per window μ: <b>{sci(g.mu, 1)}</b></span>
        <span>α: <b>{num(g.alpha, 4)}</b></span>
        <span>α / μ: <b>{num(g.alpha / g.mu, 2)}</b></span>
      </p>
    </div>
  )
}
