import { useState } from 'react'
import { DETECTORS, DETECTOR_KEYS, darkPerGate, etaTotal, bb84Clicks, lossForQber } from '../../../lib/qcomm/polarisation.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - From detector to QBER.
 *
 * BB84 QBER against channel loss for each detector, with μ = 0.5 photons a
 * pulse and a 1% misalignment error e_d. Signal clicks fall as 10^(−loss/10)
 * while dark clicks Y0 and afterpulses do not, so each curve sits near e_d
 * and then climbs. The dashed line is 11%, where BB84 stops giving a key.
 * The gated InGaAs SPAD reaches it at 39.9 dB, about 200 km of fibre at
 * 0.2 dB/km; the SNSPD at 70.6 dB, about 353 km. The PMT and the Si SPAD do
 * not work at 1550 nm, so their curves are a comparison of noise only.
 */

const SHORT = { pmt: 'PMT', si: 'Si SPAD', ingaas: 'InGaAs', snspd: 'SNSPD' }
const W = 260
const H = 150
const MU = 0.5
const ED = 0.01

const qber = (k, L) => {
  const d = DETECTORS[k]
  return bb84Clicks({ mu: MU, eta: etaTotal(L, d.eta), y0: darkPerGate(d), ed: ED, ap: d.ap }).E
}

export default function PoClicks() {
  const [key, setKey] = useState('ingaas')
  const left = 30
  const right = W - 44
  const top = 10
  const bottom = H - 24
  const sx = lin(0, 80, left, right)
  const sy = lin(0, 0.3, bottom, top)
  const curve = (k) => {
    let d = ''
    for (let L = 0; L <= 80; L += 1) d += `${L ? 'L' : 'M'}${sx(L).toFixed(1)} ${sy(Math.min(0.3, qber(k, L))).toFixed(1)}`
    return d
  }
  const at = lossForQber(DETECTORS[key], { mu: MU, ed: ED })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Detector" options={DETECTOR_KEYS.map((k) => ({ value: k, label: SHORT[k] }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`${SHORT[key]} reaches 11 percent QBER at ${num(at, 1)} dB of channel loss.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.1, 0.2, 0.3].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{`${Math.round(v * 100)}%`}</text>
        ))}
        {[0, 20, 40, 60, 80].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">channel loss (dB)</text>
        <text x={left + 4} y={top + 6} fontSize="8" fill="var(--text-secondary)">QBER</text>
        <line x1={left} y1={sy(0.11)} x2={right} y2={sy(0.11)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={right + 3} y={sy(0.11) + 3} fontSize="7" fill="var(--text-muted)">11%</text>
        {DETECTOR_KEYS.map((k) => (
          <g key={k}>
            <path d={curve(k)} fill="none" stroke={k === key ? 'var(--ch-accent, var(--accent))' : 'var(--text-muted)'} strokeWidth={k === key ? 1.8 : 1} />
          </g>
        ))}
        <line x1={sx(at)} y1={sy(0.11)} x2={sx(at)} y2={bottom} stroke="var(--ch-accent, var(--accent))" strokeDasharray="2 2" />
      </svg>
      <p className="fig-dm-readout">
        <span>Y0 per gate: <b>{sci(darkPerGate(DETECTORS[key]), 2)}</b></span>
        <span>QBER at 20 dB: <b>{num(100 * qber(key, 20), 2)}%</b></span>
        <span>11% reached at: <b>{num(at, 1)} dB</b></span>
      </p>
    </div>
  )
}
