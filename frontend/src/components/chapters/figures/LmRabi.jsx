import { useState } from 'react'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { rabiP1, rabiMax, generalisedRabi, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. Rabi oscillations in the rotating wave approximation, time in units
 * of 1/Ω. Three detunings, Δ = 0, Ω and 2Ω: the peak falls to Ω²/Ω'² (1, ½,
 * ⅕) and the oscillation speeds up to Ω' = √(Ω² + Δ²). The chosen curve is
 * drawn in the accent; the others stay faint for comparison.
 */

const W = 300
const H = 160
const T_END = 4 * Math.PI
const OPTIONS = [0, 1, 2].map((v) => ({ value: v, label: v === 0 ? 'Δ = 0' : `Δ = ${v === 1 ? '' : v}Ω` }))

export default function LmRabi() {
  const [k, setK] = useState(1)
  const s = scales({ W, H, x0: 0, x1: T_END, y0: 0, y1: 1.05 })
  const peak = rabiMax(1, k)
  const wp = generalisedRabi(1, k)
  return (
    <div className="fig-dm-panel">
      <Chips label="Detuning" options={OPTIONS} value={k} onChange={setK} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Excited probability against time for detuning ${k} times Omega. Peak ${fmt(peak)}, oscillating at ${fmt(wp)} Omega.`}>
        <Axes s={s} xTicks={[0, Math.PI, 2 * Math.PI, 3 * Math.PI, 4 * Math.PI]} fmtX={(t) => (t === 0 ? '0' : `${Math.round(t / Math.PI)}π`)} yTicks={[0, 0.5, 1]} xLabel="Ω t" yLabel="P(e)" />
        {[0, 1, 2].filter((v) => v !== k).map((v) => (
          <path key={v} d={path((t) => rabiP1(t, 1, v), 0, T_END, s.sx, s.sy, 300)} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
        ))}
        <path d={path((t) => rabiP1(t, 1, k), 0, T_END, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.left} y1={s.sy(peak)} x2={s.right} y2={s.sy(peak)} stroke="var(--ch-accent)" strokeDasharray="3 3" strokeWidth="0.8" />
      </svg>
      <p className="fig-dm-readout">
        <span>Peak Ω²/Ω′²: <b>{fmt(peak)}</b></span>
        <span>Ω′ / Ω: <b>{fmt(wp)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${k} Omega: peak ${fmt(peak)}, generalised Rabi frequency ${fmt(wp)} Omega.`} />
    </div>
  )
}
