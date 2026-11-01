import { useState } from 'react'
import { vapourPressure, cellFlux, growthRate, micronsPerHour } from '../../../lib/materials/growth.js'
import { svgStyle, logScale, lin } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { sci } from './nlShared.js'
import { sig3 } from './grShared.js'

/**
 * Fig. - A gallium cell sets the growth rate.
 *
 * The GaAs growth rate in monolayers per second against the gallium cell
 * temperature, on a log axis, for a 1 cm radius opening 0.2 m from the
 * substrate. The rate follows the vapour pressure, so it roughly triples
 * for every 50 K. The slider moves the cell; the readout gives the
 * vapour pressure, the flux at the substrate and the rate.
 */

const W = 280
const H = 190
const T0 = 1100
const T1 = 1300

export default function GrFlux() {
  const [T, setT] = useState(1200)
  const left = 30
  const right = W - 8
  const top = 8
  const bottom = H - 26
  const sx = lin(T0, T1, left, right)
  const sy = logScale(0.01, 10, bottom, top)
  let d = ''
  for (let i = 0; i <= 80; i += 1) {
    const t = T0 + ((T1 - T0) * i) / 80
    d += `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(growthRate(t)).toFixed(1)}`
  }
  const rate = growthRate(T)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Cell temperature" value={T} min={T0} max={T1} step={50} onChange={setT}
          aria="Gallium cell temperature in kelvin" show={(v) => `${v} K`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img" aria-label={`At ${T} kelvin GaAs grows at ${sig3(rate)} monolayers a second.`}>
        <CsLogAxes sx={(v) => v} sy={sy} x0={2} x1={3} y0={0.01} y1={10} left={left} right={right} top={top} bottom={bottom}
          yLabel="growth rate (ML/s)" />
        {[1100, 1150, 1200, 1250, 1300].map((t) => (
          <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">cell temperature (K)</text>
        <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <circle cx={sx(T)} cy={sy(rate)} r="3.2" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Vapour pressure: <b>{sig3(vapourPressure(T))} Pa</b></span>
        <span>Flux: <b>{sci(cellFlux(T), 2)} per m² per s</b></span>
        <span>Rate: <b>{sig3(rate)} ML/s</b>, <b>{sig3(micronsPerHour(rate))} µm/h</b></span>
      </p>
    </div>
  )
}
