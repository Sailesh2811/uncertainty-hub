import { useState } from 'react'
import { erasureEntropies } from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - coherent information of the erasure channel.
 *
 * Input: half of a Bell pair, so the qubit sent has entropy 1. Accent: S(B),
 * what Bob holds. Muted: S(E), what the environment holds. Cyan: their
 * difference I_c = 1 − 2ε, which crosses zero at ε = ½, where Bob and the
 * environment are in the same position.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: 0, x1: 1, y0: -1, y1: 2 })

export default function CapErasure() {
  const [eps, setEps] = useState(0.25)
  const e = erasureEntropies(eps)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Erasure ε" value={eps} min={0} max={1} step={0.05} onChange={setEps} aria="Erasure probability" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Erasure channel at epsilon ${eps.toFixed(2)}: S of B ${e.SB.toFixed(3)}, S of E ${e.SE.toFixed(3)}, coherent information ${e.Ic.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[-1, 0, 1, 2]} xLabel="ε" yLabel="bits" y0Line={0} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} />
        <path d={path((x) => erasureEntropies(x).SB, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((x) => erasureEntropies(x).SE, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeDasharray="5 3" />
        <path d={path((x) => erasureEntropies(x).Ic, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <line x1={s.sx(eps)} y1={s.top} x2={s.sx(eps)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
        <circle cx={s.sx(eps)} cy={s.sy(e.Ic)} r="4" fill="var(--signal)" />
        <text x={s.sx(0.03)} y={s.sy(1.85)} fontSize="8" fill="var(--ch-accent)">S(B), Bob</text>
        <text x={s.sx(0.03)} y={s.sy(1.6)} fontSize="8" fill="var(--text-muted)">S(E), environment</text>
        <text x={s.sx(0.03)} y={s.sy(1.35)} fontSize="8" fill="var(--signal)">I<tspan baselineShift="sub" fontSize="6">c</tspan> = S(B) − S(E)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>S(B): <b>{e.SB.toFixed(3)}</b></span>
        <span>S(E): <b>{e.SE.toFixed(3)}</b></span>
        <span>I<sub>c</sub>: <b>{(Math.abs(e.Ic) < 5e-4 ? 0 : e.Ic).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Erasure ${eps.toFixed(2)}: S of B ${e.SB.toFixed(3)}, S of E ${e.SE.toFixed(3)}, coherent information ${e.Ic.toFixed(3)}.`} />
    </div>
  )
}
