import { useState } from 'react'
import {
  quantumCapacity, depolarizingPaulis, hashingBound, hashingZero, DEPOLARIZING_CLONING_P, CHANNELS,
} from '../../../lib/info/capacity.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the quantum capacity Q of the four channels against strength.
 *
 * Exact for dephasing (1 − h(p)), erasure (1 − 2ε) and amplitude damping
 * (zero from γ = ½). For depolarising, the dashed curve is the hashing
 * bound, a lower bound that reaches zero near p = 0.252; the shaded band up
 * to p = 1/3 is where Q is not known; from p = 1/3 it is exactly zero.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1.05 })
const STYLE = {
  dephasing: { stroke: 'var(--text-muted)', dash: '' },
  erasure: { stroke: 'var(--text-primary)', dash: '' },
  amp_damping: { stroke: 'var(--signal)', dash: '' },
  depolarizing: { stroke: 'var(--ch-accent)', dash: '4 3' },
}
const ORDER = ['dephasing', 'erasure', 'amp_damping', 'depolarizing']
const ZERO = hashingZero()

export default function CapQuantum() {
  const [p, setP] = useState(0.2)
  const vals = ORDER.map((id) => ({ id, ...quantumCapacity(id, id === 'dephasing' ? Math.min(p, 0.5) : p) }))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Strength p, ε or γ" value={p} min={0} max={1} step={0.05} onChange={setP} aria="Channel strength" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Quantum capacity of four channels against strength. At ${p.toFixed(2)}: ${vals.map((v) => `${CHANNELS[v.id].label} ${v.value.toFixed(3)}${v.exact ? '' : ' or more'}`).join(', ')}.`}>
        <rect x={s.sx(ZERO)} y={s.top} width={s.sx(DEPOLARIZING_CLONING_P) - s.sx(ZERO)} height={s.bottom - s.top} fill="var(--ch-accent)" opacity="0.08" />
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="strength" yLabel="Q (bits)" />
        <path d={path((x) => quantumCapacity('dephasing', x).value, 0, 0.5, s.sx, s.sy)} fill="none" stroke={STYLE.dephasing.stroke} strokeWidth="2" />
        <path d={path((x) => quantumCapacity('erasure', x).value, 0, 1, s.sx, s.sy)} fill="none" stroke={STYLE.erasure.stroke} strokeWidth="2" />
        <path d={path((x) => quantumCapacity('amp_damping', x).value, 0, 1, s.sx, s.sy, 120)} fill="none" stroke={STYLE.amp_damping.stroke} strokeWidth="2" />
        <path d={path((x) => Math.max(0, hashingBound(depolarizingPaulis(x))), 0, 1, s.sx, s.sy)} fill="none" stroke={STYLE.depolarizing.stroke} strokeWidth="2" strokeDasharray="4 3" />
        <line x1={s.sx(p)} y1={s.top} x2={s.sx(p)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={s.sx((ZERO + DEPOLARIZING_CLONING_P) / 2)} y={s.top + 9} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">unknown</text>
      </svg>

      <p className="fig-dm-readout">
        {vals.map((v) => (
          <span key={v.id} style={{ color: STYLE[v.id].stroke }}>{CHANNELS[v.id].label}: <b>{v.value.toFixed(3)}{v.exact ? '' : ' or more'}</b></span>
        ))}
      </p>
      <SettledReadout text={`Strength ${p.toFixed(2)}: ${vals.map((v) => `${CHANNELS[v.id].label} ${v.value.toFixed(3)}${v.exact ? '' : ' or more'}`).join(', ')} qubits per use.`} />
    </div>
  )
}
