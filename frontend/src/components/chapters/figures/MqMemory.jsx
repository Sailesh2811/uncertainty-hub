import { useState } from 'react'
import { bathFromMHz, combRate, correlationSize, memoryTime, revivalTime } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the bath's memory. |C(τ)|/C(0) for a comb of N modes 50 MHz apart:
 * a peak of width about 2π/(Nδ) at τ = 0, and the same peak again at every
 * multiple of 2π/δ = 20 ns. The shaded band is the emitter's own time scale,
 * 1/Γ, for a coupling of 10 MHz. The Markov approximation needs the peak to
 * be much narrower than that band.
 */

const W = 280
const H = 140
const s = scales({ W, H, x0: 0, x1: 45, y0: 0, y1: 1 })

export default function MqMemory() {
  const [N, setN] = useState(41)
  const model = bathFromMHz({ N, gMHz: 10, spacingMHz: 50 })
  const mem = memoryTime(model)
  const tGamma = 1 / combRate(model.g, model.spacing)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Modes N" value={N} min={3} max={81} step={2} onChange={setN} aria="Number of bath modes" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Bath correlation against delay for ${N} modes. Memory time ${mem.toFixed(2)} nanoseconds, revival at ${revivalTime(model.spacing)} nanoseconds, emitter time ${tGamma.toFixed(1)} nanoseconds.`}>
        <rect x={s.sx(0)} y={s.top} width={s.sx(tGamma) - s.sx(0)} height={s.bottom - s.top} fill="var(--signal)" fillOpacity="0.08" />
        <Axes s={s} xTicks={[0, 10, 20, 30, 40]} yTicks={[0, 0.5, 1]} xLabel="delay τ (ns)" yLabel="|C(τ)|/C(0)" />
        <path d={path((t) => correlationSize(t, model), 0, 45, s.sx, s.sy, 900)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <text x={s.sx(tGamma) - 2} y={s.bottom - 4} fontSize="8" textAnchor="end" fill="var(--signal)">1/Γ</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Memory 2π/(Nδ): <b>{mem.toFixed(2)} ns</b></span>
        <span>Revival 2π/δ: <b>{revivalTime(model.spacing).toFixed(0)} ns</b></span>
        <span>1/Γ: <b>{tGamma.toFixed(1)} ns</b></span>
      </p>
      <SettledReadout text={`${N} modes: memory time ${mem.toFixed(2)} nanoseconds.`} />
    </div>
  )
}
