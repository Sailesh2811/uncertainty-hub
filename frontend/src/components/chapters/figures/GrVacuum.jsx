import { useState } from 'react'
import { PRESSURES, meanFreePath, monolayerTime, CELL } from '../../../lib/materials/growth.js'
import { svgStyle, logScale } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'
import { Chips } from './snShared.jsx'
import { length, duration } from './grShared.js'

/**
 * Fig. - How far a molecule flies, and how long a clean surface lasts.
 *
 * Mean free path λ (metres) and monolayer time τ (seconds) of nitrogen at
 * 300 K against pressure, on log axes. Both fall as 1/p, so they are
 * parallel lines. The dashed line is the 0.2 m from an MBE cell to the
 * substrate: below about 0.03 Pa a molecule crosses the chamber without a
 * collision. The chips pick a rung of the pressure ladder.
 */

const W = 280
const H = 200
const P0 = 1e-9
const P1 = 1e5
const Y0 = 1e-9
const Y1 = 1e7

export default function GrVacuum() {
  const [key, setKey] = useState('high')
  const rung = PRESSURES.find((r) => r.key === key)
  const left = 30
  const right = W - 8
  const top = 8
  const bottom = H - 26
  // Pressure falls to the right, as it does when a chamber is pumped down.
  const sx = logScale(P1, P0, left, right)
  const sy = logScale(Y0, Y1, bottom, top)
  const line = (f) => `M${sx(P1).toFixed(1)} ${sy(f(P1)).toFixed(1)}L${sx(P0).toFixed(1)} ${sy(f(P0)).toFixed(1)}`
  const lam = meanFreePath(rung.p)
  const tau = monolayerTime(rung.p)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Pressure" options={PRESSURES.map((r) => ({ value: r.key, label: r.name }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${rung.name.toLowerCase()} the mean free path is ${length(lam)} and a monolayer forms in ${duration(tau)}.`}>
        <CsLogAxes sx={sx} sy={sy} x0={P0} x1={P1} y0={Y0} y1={Y1} left={left} right={right} top={top} bottom={bottom}
          xLabel="pressure (Pa), falling" yLabel="λ (m) and τ (s)" every={2} />
        <line x1={left} y1={sy(CELL.L)} x2={right} y2={sy(CELL.L)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={left + 4} y={sy(CELL.L) - 3} fontSize="7" fill="var(--text-muted)">cell to substrate, 0.2 m</text>
        <path d={line((p) => meanFreePath(p))} stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" fill="none" />
        <path d={line((p) => monolayerTime(p))} stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="2 2" fill="none" />
        <text x={sx(1e-6)} y={sy(meanFreePath(1e-6)) - 5} fontSize="8" fill="var(--ch-accent, var(--accent))">λ</text>
        <text x={sx(1e-6)} y={sy(monolayerTime(1e-6)) + 11} fontSize="8" fill="var(--text-secondary)">τ</text>
        <line x1={sx(rung.p)} y1={top} x2={sx(rung.p)} y2={bottom} stroke="var(--signal)" strokeWidth="1" />
        <circle cx={sx(rung.p)} cy={sy(lam)} r="3" fill="var(--signal)" />
        <circle cx={sx(rung.p)} cy={sy(tau)} r="3" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Mean free path: <b>{length(lam)}</b></span>
        <span>Monolayer time: <b>{duration(tau)}</b></span>
      </p>
    </div>
  )
}
