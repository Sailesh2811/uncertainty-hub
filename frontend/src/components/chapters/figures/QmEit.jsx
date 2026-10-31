import { useState } from 'react'
import {
  eitTransmission, groupDelayIdeal, windowFwhm, groupVelocity, EIT_EXAMPLE, TAU,
} from '../../../lib/qcomm/memories.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { micro, sci, speed, CONTROL_MHZ } from './qmShared.js'

/**
 * Fig. - The transparency window.
 *
 * Probe transmission through a cloud of rubidium with resonant optical
 * depth d = 20, against probe detuning δ/2π from −10 to 10 MHz. With the
 * control off the cloud is a Lorentzian absorber that passes e^(−20) on
 * resonance. With the control on, a window opens at δ = 0. Its width grows
 * as Ωc², and the group delay falls as 1/Ωc²: 4.83 µs and 0.123 MHz at
 * Ωc = 2π × 2 MHz, 0.772 µs and 0.767 MHz at 5 MHz, 0.193 µs and 3.07 MHz
 * at 10 MHz. γ21 = 0 here.
 */

const W = 270
const H = 160
const X = EIT_EXAMPLE

export default function QmEit() {
  const [mhz, setMhz] = useState(5)
  const omegaC = TAU * mhz * 1e6
  const opts = { gamma: X.gamma, omegaC }
  const left = 28
  const right = W - 10
  const top = 10
  const bottom = H - 26
  const sx = lin(-10, 10, left, right)
  const sy = lin(0, 1, bottom, top)
  const path = (o) => {
    let d = ''
    for (let i = 0; i <= 400; i += 1) {
      const f = -10 + (20 * i) / 400
      d += `${i ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(eitTransmission(TAU * f * 1e6, X.d, o)).toFixed(1)}`
    }
    return d
  }
  const tg = mhz ? groupDelayIdeal(X.d, X.gamma, omegaC) : Infinity
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Control Rabi frequency" options={[0, ...CONTROL_MHZ].map((v) => ({ value: v, label: v ? `2π × ${v} MHz` : 'off' }))} value={mhz} onChange={setMhz} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={mhz ? `With the control at 2 pi times ${mhz} MHz the window is ${sci(windowFwhm(X.d, X.gamma, omegaC) / TAU / 1e6, 2)} MHz wide.` : 'With the control off the cloud absorbs on resonance.'}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[-10, -5, 0, 5, 10].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v < 0 ? `−${-v}` : v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">probe detuning δ/2π (MHz)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">transmission</text>
        <path d={path({ gamma: X.gamma, omegaC: 0 })} fill="none" stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 2" />
        {mhz > 0 && <path d={path(opts)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />}
      </svg>
      <p className="fig-dm-readout">
        <span>Window width: <b>{mhz ? `${sci(windowFwhm(X.d, X.gamma, omegaC) / TAU / 1e6, 2)} MHz` : 'none'}</b></span>
        <span>Group delay: <b>{mhz ? micro(tg) : 'none'}</b></span>
        <span>Speed in 1 cm: <b>{mhz ? speed(groupVelocity(X.L, tg)) : 'none'}</b></span>
      </p>
    </div>
  )
}
