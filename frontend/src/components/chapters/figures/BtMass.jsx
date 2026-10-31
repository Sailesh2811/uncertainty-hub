import { parabolicEnergy } from '../../../lib/materials/bands.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'

/**
 * Fig. - Curvature is mass.
 *
 * Near a band edge E(k) is a parabola, and its curvature sets the effective
 * mass m* = ħ²/(d²E/dk²). Upward: the GaAs conduction band (m* = 0.067)
 * beside a free electron (m* = 1), which barely rises on this scale. Downward:
 * a valence band with the curvature of a heavy hole (m* = 0.5), whose top
 * states, once emptied, behave as positive carriers.
 */

const BT_MASS = { light: 0.067, heavy: 0.5 }

export default function BtMass() {
  const s = scales({ W: 280, H: 220, padL: 30, padR: 10, padT: 10, padB: 26, x0: -0.6, x1: 0.6, y0: -0.12, y1: 0.24 })
  const gap = 0.06
  const cond = (k) => gap + parabolicEnergy(k, BT_MASS.light)
  const free = (k) => gap + parabolicEnergy(k, 1)
  const val = (k) => -parabolicEnergy(k, BT_MASS.heavy)
  return (
    <svg viewBox="0 0 280 220" style={svgStyle(19)} role="img" aria-label="A steep conduction band parabola, a nearly flat free electron parabola on the same scale, and a downward valence band with one empty state at its top.">
      <Axes s={s} xTicks={[-0.5, 0, 0.5]} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="k (per nm)" yLabel="E" />
      <path d={path(cond, -0.6, 0.6, s.sx, s.sy, 120, -1, 0.24)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
      <path d={path(free, -0.6, 0.6, s.sx, s.sy, 60)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
      <path d={path(val, -0.6, 0.6, s.sx, s.sy, 120)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
      <circle cx={s.sx(0.12)} cy={s.sy(val(0.12))} r="3.5" fill="var(--surface)" stroke="var(--signal)" strokeWidth="1.5" />
      <text x={s.sx(0.18)} y={s.sy(val(0.12)) + 12} fontSize="8" fill="var(--text-secondary)">hole</text>
      <text x={s.sx(0.2)} y={s.sy(0.2)} fontSize="8" fill="var(--text-secondary)">conduction, m* = 0.067</text>
      <text x={s.sx(0.58)} y={s.sy(free(0.58)) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">free electron</text>
      <text x={s.sx(-0.58)} y={s.sy(-0.105)} fontSize="8" fill="var(--text-secondary)">valence, m* = 0.5</text>
    </svg>
  )
}
