import { useState } from 'react'
import { resonance, seriesQ, bandwidth, rlcResponse } from '../../../lib/lab/electronics.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle, logScale, lin } from './snScales.js'

/**
 * Fig. - the series RLC as a band-pass filter: the voltage across R over the
 * drive, against frequency on a log axis. L = 10 µH and C = 1 nF fix the
 * resonance at 1.59 MHz; R sets Q = (1/R)√(L/C) and so the width.
 */

const W = 300
const H = 150
const L = 10e-6
const C = 1e-9
const F1 = 0.5e6
const F2 = 5e6
const RS = [{ value: 10, label: '10 Ω' }, { value: 20, label: '20 Ω' }, { value: 50, label: '50 Ω' }]

export default function ElRlc() {
  const [R, setR] = useState(10)
  const f0 = resonance(L, C)
  const Q = seriesQ(R, L, C)
  const bw = bandwidth(f0, Q)
  const sx = logScale(F1, F2, 30, W - 10)
  const sy = lin(0, 1.05, H - 26, 10)
  let d = ''
  for (let i = 0; i <= 240; i += 1) {
    const f = F1 * (F2 / F1) ** (i / 240)
    d += `${i ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(rlcResponse(R, L, C, f).gain).toFixed(1)}`
  }
  const half = Math.SQRT1_2
  const fLo = f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) - 1 / (2 * Q))
  const fHi = fLo + bw

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Resistance R" options={RS} value={R} onChange={setR} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Resonance at 1.59 megahertz. With R ${R} ohms, Q is ${Q.toFixed(0)} and the bandwidth ${(bw / 1e3).toFixed(0)} kilohertz.`}>
        <line x1={30} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={30} y1={sy(0)} x2={30} y2={sy(1.05)} stroke="var(--border-strong)" />
        {[0.5e6, 1e6, 2e6, 5e6].map((f) => (
          <text key={f} x={sx(f)} y={H - 14} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{f / 1e6} MHz</text>
        ))}
        {[0, 0.5, 1].map((g) => (
          <text key={g} x={26} y={sy(g) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{g}</text>
        ))}
        <line x1={30} y1={sy(half)} x2={W - 10} y2={sy(half)} stroke="var(--border)" strokeDasharray="3 2" />
        <text x={W - 12} y={sy(half) - 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">1/√2</text>
        <rect x={sx(fLo)} y={sy(1.05)} width={sx(fHi) - sx(fLo)} height={sy(0) - sy(1.05)} fill="var(--signal)" fillOpacity="0.1" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={sx(f0)} y1={sy(0)} x2={sx(f0)} y2={sy(1)} stroke="var(--signal)" strokeDasharray="2 2" />
        <text x={W - 10} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">frequency</text>
        <text x={34} y={16} fontSize="8" fill="var(--text-secondary)">V across R / V drive</text>
      </svg>

      <p className="fig-dm-readout">
        <span>f0 <b>{(f0 / 1e6).toFixed(2)} MHz</b></span>
        <span>Q <b>{Q.toFixed(0)}</b></span>
        <span>Bandwidth <b>{(bw / 1e3).toFixed(0)} kHz</b></span>
      </p>
      <SettledReadout text={`R ${R} ohms: Q ${Q.toFixed(0)}, bandwidth ${(bw / 1e3).toFixed(0)} kilohertz.`} />
    </div>
  )
}
