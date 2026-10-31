import { useState } from 'react'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { lorentz, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. the Lorentz atom's response near resonance, in units of the damping
 * rate γ. Absorption (accent) is the Lorentzian of full width γ; dispersion
 * (dashed) changes sign at resonance and peaks at ±½ at Δ = ∓γ/2. The
 * slider moves a marker along both curves.
 */

const W = 300
const H = 170

export default function LmLorentz() {
  const [d, setD] = useState(0.5)
  const s = scales({ W, H, padL: 30, x0: -4, x1: 4, y0: -0.6, y1: 1.05 })
  const r = lorentz(d, 1)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Δ / γ" value={d} min={-4} max={4} step={0.25} onChange={setD} aria="Detuning in units of gamma" show={(v) => fmt(v, 2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Absorption and dispersion of a Lorentz atom against detuning. At Δ = ${fmt(d, 2)} γ the absorption is ${fmt(r.absorption)} and the dispersion ${fmt(r.dispersion)}.`}>
        <Axes s={s} xTicks={[-4, -2, 0, 2, 4]} yTicks={[-0.5, 0, 0.5, 1]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} fmtY={(t) => (t < 0 ? `−${-t}` : String(t))} xLabel="Δ / γ" y0Line={0} />
        <path d={path((x) => lorentz(x, 1).absorption, -4, 4, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((x) => lorentz(x, 1).dispersion, -4, 4, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle cx={s.sx(d)} cy={s.sy(r.absorption)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={s.sx(d)} cy={s.sy(r.dispersion)} r="3.5" fill="var(--text-secondary)" />
        <text x={s.sx(0.25)} y={s.sy(1.0)} fontSize="8" fill="var(--ch-accent)">absorption</text>
        <text x={s.sx(-3.9)} y={s.sy(0.42)} fontSize="8" fill="var(--text-secondary)">dispersion</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Absorption: <b>{fmt(r.absorption)}</b></span>
        <span>Dispersion: <b>{fmt(r.dispersion)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${fmt(d, 2)} gamma: absorption ${fmt(r.absorption)}, dispersion ${fmt(r.dispersion)}.`} />
    </div>
  )
}
