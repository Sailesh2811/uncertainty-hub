import { useState } from 'react'
import { linewidth, coherenceTime, coherenceLength, LASER } from '../../../lib/comm/transmitters.js'
import { logScale } from './snScales.js'
import { svgStyle } from './deShared.js'
import CsLogAxes from './CsLogAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Linewidth against output power.
 *
 * The modified Schawlow-Townes linewidth Δν = nsp (1 + α²)/(4π τp N), with N
 * the photons in the cavity, falls as 1/P: a straight line of slope −1 on
 * log axes. The Henry factor α lifts the whole line by 1 + α².
 */

const W = 280
const H = 160
const left = 30
const right = W - 8
const top = 10
const bottom = H - 26

export default function TxLinewidth() {
  const [alpha, setAlpha] = useState(5)
  const [mW, setMW] = useState(4)
  const L = { ...LASER, alphaH: alpha }
  const sx = logScale(0.1, 100, left, right)
  const sy = logScale(1e4, 1e9, bottom, top)
  const ps = []
  for (let e = -1; e <= 2.0001; e += 0.05) ps.push(10 ** e)
  const d = ps.map((p, i) => `${i ? 'L' : 'M'}${sx(p).toFixed(1)} ${sy(linewidth(p / 1e3, L)).toFixed(1)}`).join('')
  const dnu = linewidth(mW / 1e3, L)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Henry factor" options={[0, 3, 5].map((a) => ({ value: a, label: `α = ${a}` }))} value={alpha} onChange={setAlpha} />
        <OsSlider label="Power" value={mW} min={1} max={20} step={1} onChange={setMW} aria="Output power in milliwatts" show={(v) => `${v} mW`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Linewidth ${num(dnu / 1e6, 2)} megahertz at ${mW} milliwatts with Henry factor ${alpha}.`}>
        <CsLogAxes sx={sx} sy={sy} x0={0.1} x1={100} y0={1e4} y1={1e9} left={left} right={right} top={top} bottom={bottom} xLabel="power (mW)" yLabel="linewidth (Hz)" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <circle cx={sx(mW)} cy={sy(dnu)} r="3" fill="var(--text-primary)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Linewidth: <b>{num(dnu / 1e6, 2)} MHz</b></span>
        <span>Coherence time: <b>{num(coherenceTime(dnu) * 1e9, 1)} ns</b></span>
        <span>Coherence length: <b>{num(coherenceLength(dnu), 1)} m</b></span>
      </p>
    </div>
  )
}
