import { useState } from 'react'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { zeroPoint, H, E_CHARGE, C } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - the energy ladder of one mode.
 *
 * Classically the mode may hold any energy. Quantised, it holds (n + ½) h f:
 * evenly spaced rungs, one photon apart, starting half a rung above zero.
 * The chips pick a mode and print the size of one rung and of the half rung
 * the vacuum keeps.
 */

const MODES = [
  { value: 'mw', label: '7 GHz', f: 7e9 },
  { value: 'opt', label: '1550 nm', f: C / 1.55e-6 },
]
const W = 260
const HH = 170
const BASE = 150
const STEP = 24

const eV = (j) => j / E_CHARGE
const show = (j) => {
  const v = eV(j)
  return v < 1e-3 ? `${(v * 1e6).toFixed(1)} µeV` : `${v.toFixed(3)} eV`
}

export default function FqLadder() {
  const [key, setKey] = useState('mw')
  const m = MODES.find((x) => x.value === key)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Mode" options={MODES} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${HH}`} style={svgStyle(18)} role="img"
        aria-label={`Energy ladder of a ${m.label} mode: rungs one photon apart, ${show(H * m.f)} each, and a vacuum rung at ${show(zeroPoint(m.f))}.`}>
        <line x1="40" y1={BASE} x2={W - 20} y2={BASE} stroke="var(--border-strong)" />
        <text x="34" y={BASE + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
        {[0, 1, 2, 3, 4, 5].map((n) => {
          const y = BASE - STEP * (n + 0.5)
          return (
            <g key={n}>
              <line x1="60" y1={y} x2="170" y2={y} stroke={n === 0 ? 'var(--signal)' : 'var(--ch-accent)'} strokeWidth="2" />
              <text x="176" y={y + 3} fontSize="8" fill="var(--text-secondary)">n = {n}</text>
              <text x="54" y={y + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{n + 0.5} hf</text>
            </g>
          )
        })}
        <text x="215" y={BASE - STEP * 0.5 + 3} fontSize="8" fill="var(--signal)">vacuum</text>
      </svg>
      <p className="fig-dm-readout">
        <span>One photon, h f: <b>{show(H * m.f)}</b></span>
        <span>Vacuum, h f / 2: <b>{show(zeroPoint(m.f))}</b></span>
      </p>
      <SettledReadout text={`${m.label} mode: one photon ${show(H * m.f)}, vacuum ${show(zeroPoint(m.f))}.`} />
    </div>
  )
}
