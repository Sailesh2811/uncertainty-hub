import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'
import { exactDecay, lindbladDecay, revivalTime } from '../../../lib/optics/masterEquation.js'

/**
 * The exact excited population of an emitter coupled to a comb of bath
 * modes (accent), against the Lindblad prediction e^(−Γt) with the
 * golden-rule rate (dashed). A dotted line marks each revival time 2π/δ and
 * a cyan dot the read time. Shared by Fig. MqBath and the Master Equation lab.
 */

const W = 300
const H = 160
const s = scales({ W, H, x0: 0, x1: 60, y0: 0, y1: 1 })
const TIMES = Array.from({ length: 241 }, (_, i) => i * 0.25)

export default function MqBathPlot({ model, tRead = null, label }) {
  const exact = exactDecay(TIMES, model)
  const d = TIMES.map((t, i) => `${i ? 'L' : 'M'}${s.sx(t).toFixed(1)} ${s.sy(exact[i]).toFixed(1)}`).join('')
  const m = TIMES.map((t, i) => `${i ? 'L' : 'M'}${s.sx(t).toFixed(1)} ${s.sy(lindbladDecay(t, model)).toFixed(1)}`).join('')
  const trev = revivalTime(model.spacing)
  const marks = [1, 2].map((k) => k * trev).filter((t) => t <= 60)
  const pRead = tRead == null ? null : exactDecay([tRead], model)[0]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img" aria-label={label}>
      <Axes s={s} xTicks={[0, 20, 40, 60]} yTicks={[0, 0.5, 1]} xLabel="t (ns)" yLabel="P(e)" />
      {marks.map((t) => (
        <line key={t} x1={s.sx(t)} y1={s.top} x2={s.sx(t)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="1 3" />
      ))}
      <path d={m} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
      <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
      {pRead != null && <circle cx={s.sx(tRead)} cy={s.sy(pRead)} r="3.5" fill="var(--signal)" />}
      <text x={s.right - 2} y={s.top + 8} fontSize="8" textAnchor="end" fill="var(--ch-accent, var(--accent))">exact</text>
      <text x={s.right - 2} y={s.top + 21} fontSize="8" textAnchor="end" fill="var(--text-muted)">Lindblad, e<tspan dy="-3" fontSize="6">−Γt</tspan></text>
    </svg>
  )
}
