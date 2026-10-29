import { useState } from 'react'
import {
  steadyAmplitude, phaseLag, qFactor, halfPowerPoints, deg,
} from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the resonance curve of x'' + γx' + ω0²x = f cos ωt, with ω0 = 10
 * rad/s.
 *
 * Top: the steady-state amplitude A against the drive frequency ω, divided
 * by the static amplitude f/ω0², so the curve starts at 1. The shaded band
 * is the half-power width, γ wide. Bottom: how far the response lags the
 * drive, from 0° to 180°, passing 90° at ω0.
 */

const W0 = 10
const W = 280
const H = 200
const top = scales({ W, H: 120, x0: 0, x1: 20, y0: 0, y1: 22, padB: 8 })
const bot = scales({ W, H: 80, x0: 0, x1: 20, y0: 0, y1: 180, padT: 6 })
const BOT = 120

export default function DeResonance() {
  const [g, setG] = useState(1)
  const [w, setW] = useState(10)
  const st = W0 * W0
  const A = steadyAmplitude(W0, g, 1, w)
  const lag = deg(phaseLag(W0, g, w))
  const [lo, hi] = halfPowerPoints(W0, g)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>γ (1/s)</span>
          <input type="range" min="0.5" max="10" step="0.5" value={g} onChange={(e) => setG(Number(e.target.value))}
            aria-label="Damping rate gamma" aria-valuetext={String(g)} />
          <b>{g.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>ω (rad/s)</span>
          <input type="range" min="0" max="20" step="0.5" value={w} onChange={(e) => setW(Number(e.target.value))}
            aria-label="Drive frequency omega" aria-valuetext={String(w)} />
          <b>{w.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Resonance with gamma ${g}: at drive ${w} the amplitude is ${(A * st).toFixed(2)} times the static one and lags by ${lag.toFixed(0)} degrees.`}>
        <Axes s={top} yTicks={[0, 10, 20]} yLabel="A / static" />
        <rect x={top.sx(lo)} y={top.top} width={top.sx(hi) - top.sx(lo)} height={top.bottom - top.top} fill="var(--signal)" opacity="0.12" />
        <path d={path((x) => steadyAmplitude(W0, g, 1, x) * st, 0, 20, top.sx, top.sy, 400, 0, 22)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={top.sx(w)} cy={top.sy(Math.min(22, A * st))} r="3.5" fill="var(--signal)" />
        <g transform={`translate(0 ${BOT})`}>
          <Axes s={bot} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 90, 180]} fmtY={(v) => `${v}°`} xLabel="ω (rad/s)" />
          <path d={path((x) => deg(phaseLag(W0, g, x)), 0, 20, bot.sx, bot.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
          <circle cx={bot.sx(w)} cy={bot.sy(lag)} r="3" fill="var(--signal)" />
        </g>
      </svg>

      <p className="fig-dm-readout">
        <span>A / static: <b>{(A * st).toFixed(2)}</b></span>
        <span>Lag: <b>{lag.toFixed(0)}°</b></span>
        <span>Q: <b>{qFactor(W0, g).toFixed(1)}</b></span>
        <span>Width: <b>{(hi - lo).toFixed(1)} rad/s</b></span>
      </p>
      <SettledReadout text={`Drive ${w}: amplitude ${(A * st).toFixed(2)} times static, lag ${lag.toFixed(0)} degrees.`} />
    </div>
  )
}
