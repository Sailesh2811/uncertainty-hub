import { useState } from 'react'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { steadyPop, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. saturation on resonance. The steady excited population (s/2)/(1 + s)
 * against the saturation parameter s = I/I_sat, on a linear axis to s = 20.
 * The dashed line is the ceiling ½. The slider moves a marker; at s = 1 the
 * atom is at a quarter, half its ceiling.
 */

const W = 300
const H = 160

export default function LmSaturation() {
  const [sat, setSat] = useState(1)
  const s = scales({ W, H, x0: 0, x1: 20, y0: 0, y1: 0.55 })
  const p = steadyPop(sat, 0, 1)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="s = I / Isat" value={sat} min={0} max={20} step={0.5} onChange={setSat} aria="Saturation parameter" show={(v) => fmt(v, 1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Steady excited population against saturation parameter. At s = ${fmt(sat, 1)} it is ${fmt(p)}; it never passes one half.`}>
        <Axes s={s} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 0.25, 0.5]} xLabel="s" yLabel="ρee" />
        <line x1={s.left} y1={s.sy(0.5)} x2={s.right} y2={s.sy(0.5)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={path((x) => steadyPop(x, 0, 1), 0, 20, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(sat)} cy={s.sy(p)} r="3.5" fill="var(--ch-accent)" />
      </svg>
      <p className="fig-dm-readout">
        <span>ρee: <b>{fmt(p)}</b></span>
        <span>Scattering rate R/Γ: <b>{fmt(p)}</b></span>
      </p>
      <SettledReadout text={`Saturation parameter ${fmt(sat, 1)}: steady excited population ${fmt(p)}.`} />
    </div>
  )
}
