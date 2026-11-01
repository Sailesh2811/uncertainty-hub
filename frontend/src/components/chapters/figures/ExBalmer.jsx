import { useState } from 'react'
import { BALMER_LEVELS, balmerNm, balmerLimitNm, hydrogenLevelEv, photonEv, gratingAngleDeg } from '../../../lib/lab/quantumExperiments.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { svgStyle } from './exShared.js'

/**
 * Fig. - hydrogen's Balmer lines from its energy levels.
 *
 * Left: the levels Eₙ = −13.6 eV / n² for n = 2 to 6, with a downward arrow
 * from the chosen upper level n to n = 2. Right: the spectrum from 350 to
 * 700 nm, one tick per Balmer line, the chosen one bold, and the series limit
 * dashed. Wavelengths are in vacuum.
 */

const W = 300
const Hh = 160
const OPTIONS = BALMER_LEVELS.map((n) => ({ value: n, label: `n = ${n}` }))
const NAMES = { 3: 'Hα', 4: 'Hβ', 5: 'Hγ', 6: 'Hδ' }
// Level diagram: energy from −3.6 eV (n = 2) to 0 on the left panel.
const ly = (ev) => 140 - (130 * (ev + 3.6)) / 3.6
// Spectrum: 350 to 700 nm across the right panel.
const sx = (nm) => 130 + (160 * (nm - 350)) / 350

export default function ExBalmer() {
  const [n, setN] = useState(3)
  const lam = balmerNm(n)
  const ev = photonEv(lam)
  const angle = gratingAngleDeg(lam, 600)
  const text = `${NAMES[n]}: n = ${n} to 2, ${lam.toFixed(2)} nm, photon ${ev.toFixed(3)} eV, first order at ${angle.toFixed(2)} degrees on 600 lines per mm.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Upper level" options={OPTIONS} value={n} onChange={setN} />
      </div>
      <svg viewBox={`0 0 ${W} ${Hh}`} style={svgStyle(24)} role="img" aria-label={`Hydrogen levels and the Balmer spectrum. ${text}`}>
        {[2, 3, 4, 5, 6].map((k) => (
          <g key={k}>
            <line x1={20} y1={ly(hydrogenLevelEv(k))} x2={100} y2={ly(hydrogenLevelEv(k))} stroke="var(--border-strong)" />
            <text x={104} y={ly(hydrogenLevelEv(k)) + 3} fontSize="7.5" fill="var(--text-muted)">{k}</text>
          </g>
        ))}
        <text x={20} y={ly(hydrogenLevelEv(2)) + 12} fontSize="7.5" fill="var(--text-muted)">−3.40 eV</text>
        <line x1={60} y1={ly(hydrogenLevelEv(n))} x2={60} y2={ly(hydrogenLevelEv(2)) - 4} stroke="var(--ch-accent)" strokeWidth="1.6" />
        <path d={`M60 ${ly(hydrogenLevelEv(2)) - 1} l-3 -6 l6 0 z`} fill="var(--ch-accent)" />

        <line x1={130} y1={110} x2={290} y2={110} stroke="var(--border-strong)" />
        {[400, 500, 600, 700].map((t) => (
          <text key={t} x={sx(t)} y={122} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={290} y={133} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">λ, nm</text>
        <line x1={sx(balmerLimitNm())} y1={40} x2={sx(balmerLimitNm())} y2={110} stroke="var(--text-muted)" strokeDasharray="2 3" />
        <text x={sx(balmerLimitNm()) + 2} y={38} fontSize="7" fill="var(--text-muted)">limit</text>
        {BALMER_LEVELS.map((k) => (
          <g key={k}>
            <line x1={sx(balmerNm(k))} y1={50} x2={sx(balmerNm(k))} y2={110} stroke={k === n ? 'var(--ch-accent)' : 'var(--text-secondary)'} strokeWidth={k === n ? 2.4 : 1} />
            <text x={sx(balmerNm(k))} y={46} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{NAMES[k]}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Wavelength: <b>{lam.toFixed(2)} nm</b></span>
        <span>Photon: <b>{ev.toFixed(3)} eV</b></span>
        <span>Angle at 600 per mm: <b>{angle.toFixed(2)}°</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
