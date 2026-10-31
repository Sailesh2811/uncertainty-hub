import { useState } from 'react'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { steadyPop, powerWidth, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. power broadening. The steady excited population against detuning in
 * units of Γ, for s = 0.1, 1, 3 and 10. The chosen line is in the accent,
 * with a bar across its full width at half maximum, Γ√(1 + s). The peak
 * rises towards ½ while the width keeps growing.
 */

const W = 300
const H = 160
const SS = [0.1, 1, 3, 10]

export default function LmLineshape() {
  const [sat, setSat] = useState(3)
  const s = scales({ W, H, x0: -6, x1: 6, y0: 0, y1: 0.5 })
  const peak = steadyPop(sat, 0, 1)
  const half = powerWidth(sat, 1) / 2
  return (
    <div className="fig-dm-panel">
      <Chips label="Saturation" options={SS.map((v) => ({ value: v, label: `s = ${v}` }))} value={sat} onChange={setSat} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Lineshape at s = ${sat}: peak ${fmt(peak)}, full width ${fmt(2 * half)} gamma.`}>
        <Axes s={s} xTicks={[-6, -3, 0, 3, 6]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[0, 0.25, 0.5]} xLabel="Δ / Γ" yLabel="ρee" />
        {SS.filter((v) => v !== sat).map((v) => (
          <path key={v} d={path((x) => steadyPop(v, x, 1), -6, 6, s.sx, s.sy)} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
        ))}
        <path d={path((x) => steadyPop(sat, x, 1), -6, 6, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(-half)} y1={s.sy(peak / 2)} x2={s.sx(half)} y2={s.sy(peak / 2)} stroke="var(--ch-accent)" strokeWidth="1.2" />
        <line x1={s.sx(-half)} y1={s.sy(peak / 2) - 3} x2={s.sx(-half)} y2={s.sy(peak / 2) + 3} stroke="var(--ch-accent)" />
        <line x1={s.sx(half)} y1={s.sy(peak / 2) - 3} x2={s.sx(half)} y2={s.sy(peak / 2) + 3} stroke="var(--ch-accent)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Peak: <b>{fmt(peak)}</b></span>
        <span>Width Γ√(1 + s): <b>{fmt(2 * half)} Γ</b></span>
      </p>
      <SettledReadout text={`s = ${sat}: peak ${fmt(peak)}, full width ${fmt(2 * half)} gamma.`} />
    </div>
  )
}
