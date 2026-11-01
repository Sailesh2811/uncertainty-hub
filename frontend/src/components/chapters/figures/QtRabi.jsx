import { useState } from 'react'
import { rabiP1, rabiContrast, firstPeak } from '../../../lib/programming/qutipChecks.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - P(1) from sesolve, against the closed form, for a chosen detuning.
 *
 * Ω = 2π, so a resonant drive completes one cycle per time unit. The curve
 * is (Ω²/Ω_R²) sin²(Ω_R t/2) with Ω_R = √(Ω² + Δ²); the dots are the five
 * values the chapter's program printed at t = 0, 0.25, 0.5, 0.75 and 1 on
 * resonance, and they sit on the curve only when Δ = 0.
 */

const W = 280
const H = 160
const OM = 2 * Math.PI
const s = scales({ W, H, x0: 0, x1: 2, y0: 0, y1: 1 })
const RATIOS = [0, 0.5, 1, 2]
const PRINTED = [[0, 0], [0.25, 0.5], [0.5, 1], [0.75, 0.5], [1, 0]]

export default function QtRabi() {
  const [ratio, setRatio] = useState(0)
  const delta = ratio * OM
  const contrast = rabiContrast(OM, delta)
  const peak = firstPeak(OM, delta)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Detuning as a multiple of Omega">
        {RATIOS.map((r) => (
          <button key={r} type="button" aria-pressed={ratio === r} className={`fig-dm-chip${ratio === r ? ' is-on' : ''}`} onClick={() => setRatio(r)}>
            Δ = {r === 0 ? '0' : r === 1 ? 'Ω' : `${r}Ω`}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`P of 1 against time with delta ${ratio} times omega: largest value ${contrast.toFixed(2)}, first reached at t ${peak.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[0, 0.5, 1]} xLabel="t" yLabel="P(1)" />
        <path d={path((t) => rabiP1(t, OM, delta), 0, 2, s.sx, s.sy, 240)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {PRINTED.map(([t, p]) => (
          <circle key={t} cx={s.sx(t)} cy={s.sy(p)} r="3.2" fill="none" stroke="var(--signal)" strokeWidth="1.5" />
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Largest P(1): <b>{contrast.toFixed(3)}</b></span>
        <span>First peak at t: <b>{peak.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${ratio} omega: largest P(1) ${contrast.toFixed(3)} at t ${peak.toFixed(3)}.`} />
    </div>
  )
}
