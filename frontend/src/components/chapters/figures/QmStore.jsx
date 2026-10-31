import { useState } from 'react'
import {
  groupDelayIdeal, groupVelocity, photonicShare, pulseLengthInside, EIT_EXAMPLE, TAU,
} from '../../../lib/qcomm/memories.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { sci, speed, CONTROL_MHZ } from './qmShared.js'

/**
 * Fig. - Stopping light by switching off the control.
 *
 * The timeline of an EIT memory. The probe pulse enters (dashed) while the
 * control is on, and slows to vg inside the cloud. The control ramps to
 * zero: vg goes to zero and the pulse is held as a spin wave, a
 * coherence between |1⟩ and |2⟩. The control ramps back on after the
 * chosen storage time and the pulse leaves (solid). The readout gives vg,
 * the photonic share of the dark-state polariton vg/c, and the length a
 * 1 µs pulse occupies inside a 1 cm cloud at the chosen control: 12.9 km/s,
 * 4.3 × 10⁻⁵ and 1.29 cm at Ωc = 2π × 5 MHz.
 */

const W = 280
const H = 140
const X = EIT_EXAMPLE
const HOLDS = [1, 3, 5]

export default function QmStore() {
  const [mhz, setMhz] = useState(5)
  const [hold, setHold] = useState(3)
  const left = 14
  const right = W - 10
  const sx = lin(0, 13, left, right)
  const off0 = 3.5
  const off1 = off0 + 0.8
  const on0 = off1 + hold
  const on1 = on0 + 0.8
  const control = (t) => (t < off0 ? 1 : t < off1 ? 1 - (t - off0) / 0.8 : t < on0 ? 0 : t < on1 ? (t - on0) / 0.8 : 1)
  const cy = lin(0, 1, 62, 22)
  const py = lin(0, 1, 122, 82)
  const pulse = (c) => (t) => Math.exp(-((t - c) ** 2) / (2 * 0.35 ** 2))
  const trace = (f, sy) => {
    let d = ''
    for (let i = 0; i <= 260; i += 1) {
      const t = (13 * i) / 260
      d += `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(f(t)).toFixed(1)}`
    }
    return d
  }
  const vg = groupVelocity(X.L, groupDelayIdeal(X.d, X.gamma, TAU * mhz * 1e6))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Control Rabi frequency" options={CONTROL_MHZ.map((v) => ({ value: v, label: `2π × ${v} MHz` }))} value={mhz} onChange={setMhz} />
        <Chips label="Storage time" options={HOLDS.map((v) => ({ value: v, label: `${v} µs` }))} value={hold} onChange={setHold} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Control on, ramped off for ${hold} microseconds while the pulse is stored, then on again to release it.`}>
        <rect x={sx(off1)} y={18} width={sx(on0) - sx(off1)} height={108} fill="var(--surface-muted)" />
        <text x={(sx(off1) + sx(on0)) / 2} y={76} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">stored as a spin wave</text>
        <text x={left} y={14} fontSize="8" fill="var(--text-secondary)">control Ωc(t)</text>
        <line x1={left} y1={62} x2={right} y2={62} stroke="var(--border-strong)" />
        <path d={trace(control, cy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.6" />
        <text x={left} y={80} fontSize="8" fill="var(--text-secondary)">probe light</text>
        <line x1={left} y1={122} x2={right} y2={122} stroke="var(--border-strong)" />
        <path d={trace(pulse(2), py)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.2" strokeDasharray="3 2" />
        <path d={trace(pulse(on1 + 0.8), py)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <text x={sx(2)} y={134} fontSize="7" textAnchor="middle" fill="var(--text-muted)">in</text>
        <text x={sx(on1 + 0.8)} y={134} fontSize="7" textAnchor="middle" fill="var(--text-muted)">out</text>
        <text x={right} y={134} fontSize="7" textAnchor="end" fill="var(--text-muted)">time</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Group velocity: <b>{speed(vg)}</b></span>
        <span>Photonic share vg/c: <b>{sci(photonicShare(vg), 1)}</b></span>
        <span>A 1 µs pulse inside: <b>{sci(pulseLengthInside(1e-6, vg) * 100, 2)} cm</b></span>
      </p>
    </div>
  )
}
