import { useState } from 'react'
import { holevoCapacity, CHANNELS, CHANNEL_IDS } from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the classical capacity χ of the four channels against strength.
 *
 * Dephasing stays at 1 (bits written as |0⟩ and |1⟩ pass untouched),
 * erasure falls on the straight line 1 − ε, depolarising on 1 − h(p/2), and
 * amplitude damping (found numerically) lies between. The dashed line marks
 * the chosen strength, and the readout lists all four there.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1.05 })
const STYLE = {
  dephasing: { stroke: 'var(--text-muted)', dash: '5 3' },
  erasure: { stroke: 'var(--text-primary)', dash: '' },
  depolarizing: { stroke: 'var(--ch-accent)', dash: '' },
  amp_damping: { stroke: 'var(--signal)', dash: '' },
}
const ORDER = ['dephasing', 'amp_damping', 'erasure', 'depolarizing']

export default function CapClassical() {
  const [p, setP] = useState(0.5)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Strength p, ε or γ" value={p} min={0} max={1} step={0.05} onChange={setP} aria="Channel strength" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Classical capacity of four channels against strength. At ${p.toFixed(2)}: ${CHANNEL_IDS.map((id) => `${CHANNELS[id].label} ${holevoCapacity(id, p).toFixed(3)}`).join(', ')}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="strength" yLabel="χ (bits)" />
        {ORDER.map((id) => (
          <path key={id} d={path((x) => holevoCapacity(id, x), 0, 1, s.sx, s.sy, id === 'amp_damping' ? 40 : 200)} fill="none"
            stroke={STYLE[id].stroke} strokeWidth="2" strokeDasharray={STYLE[id].dash} />
        ))}
        <line x1={s.sx(p)} y1={s.top} x2={s.sx(p)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
      </svg>

      <p className="fig-dm-readout">
        {ORDER.map((id) => (
          <span key={id} style={{ color: STYLE[id].stroke }}>{CHANNELS[id].label}: <b>{holevoCapacity(id, p).toFixed(3)}</b></span>
        ))}
      </p>
      <SettledReadout text={`Strength ${p.toFixed(2)}: ${ORDER.map((id) => `${CHANNELS[id].label} ${holevoCapacity(id, p).toFixed(3)}`).join(', ')} bits per use.`} />
    </div>
  )
}
