import { useState } from 'react'
import { HG_LINES, METALS, photonEv, thresholdNm, stoppingVoltage } from '../../../lib/lab/quantumExperiments.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { svgStyle } from './exShared.js'

/**
 * Fig. - which lamp lines can free an electron.
 *
 * One bar per mercury line, its height the photon energy hf in eV. The
 * dashed line is the chosen cathode's work function φ. A line whose bar
 * reaches above φ ejects electrons, with up to hf − φ of kinetic energy (the
 * part above the dashes); a line below it ejects none however bright it is.
 */

const OPTIONS = Object.entries(METALS).map(([value, m]) => ({ value, label: m.label }))
const W = 280
const Hh = 160
const TOP = 10
const BOTTOM = 130
const MAX_EV = 4.5
const sy = (ev) => BOTTOM - ((BOTTOM - TOP) * Math.min(ev, MAX_EV)) / MAX_EV

export default function ExThreshold() {
  const [metal, setMetal] = useState('cs')
  const phi = METALS[metal].phi
  const live = HG_LINES.filter((l) => stoppingVoltage(l, phi) != null).length
  const text = `${METALS[metal].label}, work function ${phi.toFixed(2)} eV: threshold ${thresholdNm(phi).toFixed(0)} nm, ${live} of 5 lines eject electrons.`
  const bw = 34
  const gap = (W - 56 - 5 * bw) / 4

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Cathode" options={OPTIONS} value={metal} onChange={setMetal} />
      </div>
      <svg viewBox={`0 0 ${W} ${Hh}`} style={svgStyle(22)} role="img" aria-label={`Photon energies of the five mercury lines against the work function. ${text}`}>
        <line x1={40} y1={BOTTOM} x2={W - 6} y2={BOTTOM} stroke="var(--border-strong)" />
        {[0, 1, 2, 3, 4].map((t) => (
          <text key={t} x={34} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={44} y={TOP + 4} fontSize="8" fill="var(--text-secondary)">hf in eV</text>
        {HG_LINES.map((l, i) => {
          const ev = photonEv(l)
          const x = 48 + i * (bw + gap)
          const on = ev > phi
          return (
            <g key={l}>
              <rect x={x} y={sy(ev)} width={bw} height={BOTTOM - sy(ev)} fill={on ? 'var(--ch-accent)' : 'var(--border-strong)'} opacity={on ? 0.85 : 0.5} />
              <text x={x + bw / 2} y={BOTTOM + 11} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{l.toFixed(0)}</text>
              <text x={x + bw / 2} y={sy(ev) - 3} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{ev.toFixed(2)}</text>
            </g>
          )
        })}
        <line x1={40} y1={sy(phi)} x2={W - 6} y2={sy(phi)} stroke="var(--text-primary)" strokeDasharray="4 3" />
        <text x={W - 8} y={Math.max(TOP + 8, sy(phi) - 4)} fontSize="8" textAnchor="end" fill="var(--text-primary)">φ = {phi.toFixed(2)} eV</text>
        <text x={W - 8} y={BOTTOM + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">line, nm</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Threshold wavelength: <b>{thresholdNm(phi).toFixed(0)} nm</b></span>
        <span>Lines that eject electrons: <b>{live} of 5</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
