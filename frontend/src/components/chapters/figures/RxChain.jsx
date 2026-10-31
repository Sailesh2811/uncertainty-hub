import { useState } from 'react'
import { PIN_DEFAULT, responsivity, dbmToW } from '../../../lib/comm/receivers.js'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'
import { num } from './rxShared.js'

/**
 * Fig. - The receiver chain: light, photodiode, transimpedance amplifier,
 * decision circuit, bits. A received average power P̄ (OOK, so a 1 carries
 * 2P̄) becomes a photocurrent I1 = 2RP̄, then a voltage I1 RF, then a 1 or a 0
 * by comparison with a threshold set halfway.
 */

const W = 300
const H = 120
const BOX = [
  { x: 6, label: 'Light', sub: 'P̄' },
  { x: 78, label: 'Photodiode', sub: 'I = RP' },
  { x: 150, label: 'TIA', sub: 'V = I RF' },
  { x: 222, label: 'Decision', sub: 'V > threshold?' },
]

export default function RxChain() {
  const [p, setP] = useState(-20)
  const rx = PIN_DEFAULT
  const R = responsivity(rx.eta, rx.lambdaNm)
  const i1 = 2 * R * dbmToW(p)
  const v1 = i1 * rx.rfOhm

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Average power" value={p} min={-30} max={-10} step={1} onChange={setP}
          aria="Average received power in dBm" show={(v) => `${num(v, 0)} dBm`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At ${p} dBm average power a 1 gives ${num(i1 * 1e6, 1)} microamps and ${num(v1 * 1e3, 1)} millivolts.`}>
        {BOX.map((b, i) => (
          <g key={b.label}>
            <rect x={b.x} y={30} width={66} height={40} rx={4} fill="var(--surface-soft)" stroke="var(--border-strong)" />
            <text x={b.x + 33} y={47} fontSize="8.5" textAnchor="middle" fill="var(--text-primary)">{b.label}</text>
            <text x={b.x + 33} y={60} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{b.sub}</text>
            {i < BOX.length - 1 && <line x1={b.x + 66} y1={50} x2={b.x + 72} y2={50} stroke="var(--ch-accent)" strokeWidth="1.5" />}
          </g>
        ))}
        <text x={39} y={88} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{num(p, 0)} dBm</text>
        <text x={111} y={88} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">I1 = {num(i1 * 1e6, 1)} µA</text>
        <text x={183} y={88} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">V1 = {num(v1 * 1e3, 1)} mV</text>
        <text x={255} y={88} fontSize="7.5" textAnchor="middle" fill="var(--signal)">1 0 1 1 0</text>
        <text x={150} y={110} fontSize="7" textAnchor="middle" fill="var(--text-muted)">R = {num(R, 2)} A/W, RF = {rx.rfOhm} Ω, a 0 sends no light</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Current in a 1: <b>{num(i1 * 1e6, 2)} µA</b></span>
        <span>Voltage in a 1: <b>{num(v1 * 1e3, 2)} mV</b></span>
      </p>
    </div>
  )
}
