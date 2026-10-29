import { useState } from 'react'
import { X, Y, robertson, qubitState, xyUncertainty } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'
import { f } from './pdShared.js'

/**
 * Fig. - Robertson's relation for X and Y.
 *
 * For the state with Bloch angles θ and φ, the solid curve is ΔX ΔY against
 * θ at the chosen φ, and the dashed curve is the bound ½|⟨[X, Y]⟩| = |⟨Z⟩|.
 * The solid curve never goes below the dashed one. They touch at every θ
 * when φ is 0°.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 180, y0: 0, y1: 1.05 })

export default function PdUncertainty() {
  const [theta, setTheta] = useState(60)
  const [phi, setPhi] = useState(45)
  const r = robertson(X, Y, qubitState(theta, phi))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="180" step="5" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Polar angle theta" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>φ</span>
          <input type="range" min="0" max="90" step="5" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Azimuth phi" aria-valuetext={`${phi} degrees`} />
          <b>{phi}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Delta X times Delta Y is ${f(r.product)}, the bound is ${f(r.bound)}.`}>
        <Axes s={s} xTicks={[0, 45, 90, 135, 180]} yTicks={[0, 0.5, 1]} xLabel="θ (degrees)" yLabel="ΔX ΔY" />
        <path d={path((t) => xyUncertainty(t, phi).bound, 0, 180, s.sx, s.sy)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" strokeWidth="1.5" />
        <path d={path((t) => xyUncertainty(t, phi).product, 0, 180, s.sx, s.sy)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <circle cx={s.sx(theta)} cy={s.sy(r.product)} r="4" fill="var(--signal)" />
        <circle cx={s.sx(theta)} cy={s.sy(r.bound)} r="3" fill="none" stroke="var(--text-secondary)" />
      </svg>

      <p className="fig-dm-readout">
        <span>ΔX = <b>{f(r.dA)}</b></span>
        <span>ΔY = <b>{f(r.dB)}</b></span>
        <span>ΔX ΔY = <b>{f(r.product)}</b></span>
        <span>Bound |⟨Z⟩| = <b>{f(r.bound)}</b></span>
      </p>
      <SettledReadout text={`Theta ${theta}, phi ${phi}: product ${f(r.product)}, bound ${f(r.bound)}.`} />
    </div>
  )
}
