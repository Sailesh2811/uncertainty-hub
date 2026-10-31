import { useState } from 'react'
import { capacities, CHANNELS, CHANNEL_IDS } from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import CapChips from './CapChips.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - three capacities of one channel.
 *
 * Top: C_E, the classical capacity with shared entanglement, 2 bits at no
 * noise. Middle: χ, the classical capacity. Bottom: Q, the quantum capacity
 * (dashed where only a lower bound is known). C_E ≥ C ≥ Q everywhere.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 2.05 })
const maxOf = (id) => (id === 'dephasing' ? 0.5 : 1)

export default function CapThree() {
  const [channel, setChannel] = useState('depolarizing')
  const [p, setP] = useState(0.2)
  const top = maxOf(channel)
  const x = Math.min(p, top)
  const r = capacities(channel, x)
  const sym = CHANNELS[channel].symbol
  const n = channel === 'amp_damping' ? 100 : 200
  const pick = (id) => { setChannel(id); setP((v) => Math.min(v, maxOf(id))) }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <CapChips ids={CHANNEL_IDS} value={channel} onChange={pick} />
        <OsSlider label={`Strength ${sym}`} value={x} min={0} max={top} step={0.05} onChange={setP} aria="Channel strength" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`${CHANNELS[channel].label} channel at ${x.toFixed(2)}: entanglement-assisted ${r.CE.toFixed(3)}, classical ${r.C.toFixed(3)}, quantum ${r.Q.toFixed(3)} bits per use.`}>
        <Axes s={s} xTicks={[0, top / 2, top]} yTicks={[0, 1, 2]} xLabel={sym} yLabel="bits per use" />
        <path d={path((v) => capacities(channel, v).CE, 0, top, s.sx, s.sy, n)} fill="none" stroke="var(--text-primary)" strokeWidth="2" />
        <path d={path((v) => capacities(channel, v).C, 0, top, s.sx, s.sy, n)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((v) => capacities(channel, v).Q, 0, top, s.sx, s.sy, n)} fill="none" stroke="var(--signal)" strokeWidth="2"
          strokeDasharray={channel === 'depolarizing' ? '4 3' : ''} />
        <line x1={s.sx(x)} y1={s.top} x2={s.sx(x)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
      </svg>

      <p className="fig-dm-readout">
        <span>C<sub>E</sub>: <b>{r.CE.toFixed(3)}</b></span>
        <span style={{ color: 'var(--ch-accent)' }}>C: <b>{r.C.toFixed(3)}</b></span>
        <span style={{ color: 'var(--signal)' }}>Q: <b>{r.Q.toFixed(3)}{r.Qexact ? '' : ' or more'}</b></span>
      </p>
      <SettledReadout text={`${CHANNELS[channel].label} at ${x.toFixed(2)}: assisted ${r.CE.toFixed(3)}, classical ${r.C.toFixed(3)}, quantum ${r.Q.toFixed(3)}.`} />
    </div>
  )
}
