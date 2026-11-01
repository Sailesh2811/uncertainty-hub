import { useState } from 'react'
import { invertingGain, closedLoopBandwidth, gainAt, dB } from '../../../lib/lab/electronics.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle, logScale, lin } from './snScales.js'

/**
 * Fig. - the gain-bandwidth trade of an op amp with a 10 MHz gain-bandwidth
 * product. Inverting amplifiers with Rin = 1 kΩ and Rf of 10 kΩ, 100 kΩ or
 * 1 MΩ: the flat gain is Rf/Rin, and it rolls off at GBW/(1 + Rf/Rin). The
 * dashed line is the open-loop gain falling 20 dB per decade; every
 * closed-loop curve ends on it.
 */

const W = 300
const H = 150
const GBW = 10e6
const RIN = 1e3
const RFS = [{ value: 10e3, label: 'Rf 10 kΩ' }, { value: 100e3, label: 'Rf 100 kΩ' }, { value: 1e6, label: 'Rf 1 MΩ' }]
const F1 = 100
const F2 = 1e8

export default function ElOpAmp() {
  const [rf, setRf] = useState(10e3)
  const g0 = Math.abs(invertingGain(rf, RIN))
  const fb = closedLoopBandwidth(GBW, rf, RIN)
  const sx = logScale(F1, F2, 34, W - 10)
  const sy = lin(-10, 70, H - 24, 10)
  let d = ''
  for (let i = 0; i <= 200; i += 1) {
    const f = F1 * (F2 / F1) ** (i / 200)
    d += `${i ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(dB(gainAt(g0, f, fb))).toFixed(1)}`
  }
  // Open loop: GBW/f, drawn where it is under 70 dB.
  const ol = `M${sx(GBW / 10 ** 3.5).toFixed(1)} ${sy(70).toFixed(1)} L${sx(F2).toFixed(1)} ${sy(dB(GBW / F2)).toFixed(1)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Feedback resistor" options={RFS} value={rf} onChange={setRf} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Inverting gain ${g0.toFixed(0)}, ${dB(g0).toFixed(0)} decibels, flat up to ${(fb / 1e3).toPrecision(3)} kilohertz.`}>
        <line x1={34} y1={sy(-10)} x2={W - 10} y2={sy(-10)} stroke="var(--border-strong)" />
        <line x1={34} y1={sy(-10)} x2={34} y2={sy(70)} stroke="var(--border-strong)" />
        {[0, 20, 40, 60].map((t) => <text key={t} x={30} y={sy(t) + 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">{t}</text>)}
        {[100, 1e4, 1e6, 1e8].map((t) => (
          <text key={t} x={sx(t)} y={H - 12} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{t >= 1e6 ? `${t / 1e6} MHz` : t >= 1e3 ? `${t / 1e3} kHz` : `${t} Hz`}</text>
        ))}
        <text x={38} y={16} fontSize="8" fill="var(--text-secondary)">gain, dB</text>
        <path d={ol} fill="none" stroke="var(--text-muted)" strokeDasharray="3 2" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={sx(fb)} y1={sy(-10)} x2={sx(fb)} y2={sy(dB(g0) - 3)} stroke="var(--signal)" strokeDasharray="2 2" />
        <circle cx={sx(fb)} cy={sy(dB(g0) - 3.01)} r="2.6" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Gain <b>−{g0.toFixed(0)}</b></span>
        <span>In dB <b>{dB(g0).toFixed(0)} dB</b></span>
        <span>Bandwidth <b>{fb >= 1e6 ? `${(fb / 1e6).toPrecision(3)} MHz` : `${(fb / 1e3).toPrecision(3)} kHz`}</b></span>
      </p>
      <SettledReadout text={`Gain ${g0.toFixed(0)}: bandwidth ${(fb / 1e3).toPrecision(3)} kilohertz.`} />
    </div>
  )
}
