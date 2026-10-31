import { useState } from 'react'
import { wellEnergy, wellPsi } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - the infinite square well of width L for an electron.
 *
 * Each horizontal line is an allowed energy En = n²π²ħ²/2mL², labelled in
 * eV, and the curve drawn on it is ψn, with n − 1 nodes inside the box.
 * The vertical scale is fixed to E4, so the picture keeps its shape while
 * the labels show the energies fall as 1/L².
 */

const W = 280
const H = 190
const left = 70
const right = 230
const bottom = H - 16
const top = 14

export default function OpInfiniteWell() {
  const [L, setL] = useState(1)
  const E = [1, 2, 3, 4].map((n) => wellEnergy(n, L))
  const sy = (e) => bottom - ((bottom - top) * e) / (E[3] * 1.12)
  const sx = (x) => left + ((right - left) * x) / L
  const amp = (sy(0) - sy(E[0])) * 0.55

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>width L (nm)</span>
          <input type="range" min="0.5" max="3" step="0.1" value={L} onChange={(e) => setL(Number(e.target.value))}
            aria-label="Well width L in nanometres" aria-valuetext={`${L.toFixed(1)} nanometres`} />
          <b>{L.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Infinite well ${L.toFixed(1)} nanometres wide. Lowest energies ${E.slice(0, 3).map((e) => e.toFixed(3)).join(', ')} electronvolts.`}>
        <rect x={left - 10} y={top} width="10" height={bottom - top} fill="var(--border-strong)" opacity="0.5" />
        <rect x={right} y={top} width="10" height={bottom - top} fill="var(--border-strong)" opacity="0.5" />
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        {E.map((e, i) => {
          const n = i + 1
          let d = ''
          for (let j = 0; j <= 120; j += 1) {
            const x = (L * j) / 120
            d += `${j ? 'L' : 'M'}${sx(x).toFixed(1)} ${(sy(e) - amp * wellPsi(n, x, L) * Math.sqrt(L / 2)).toFixed(1)}`
          }
          return (
            <g key={n}>
              <line x1={left} y1={sy(e)} x2={right} y2={sy(e)} stroke="var(--border)" strokeDasharray="3 3" />
              <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
              <text x={left - 14} y={sy(e) + 3} fontSize="9" textAnchor="end" fill="var(--text-secondary)">n = {n}</text>
              <text x={right + 14} y={sy(e) + 3} fontSize="9" fill="var(--text-secondary)">{e.toFixed(3)}</text>
            </g>
          )
        })}
        <text x={right + 14} y={top + 4} fontSize="8" fill="var(--text-muted)">E (eV)</text>
        <text x={(left + right) / 2} y={H - 3} fontSize="8" textAnchor="middle" fill="var(--text-muted)">0 to L = {L.toFixed(1)} nm</text>
      </svg>

      <p className="fig-dm-readout">
        <span>E1: <b>{E[0].toFixed(3)} eV</b></span>
        <span>E2: <b>{E[1].toFixed(3)} eV</b></span>
        <span>E2/E1: <b>{(E[1] / E[0]).toFixed(0)}</b></span>
      </p>
      <SettledReadout text={`Width ${L.toFixed(1)} nanometres: ground energy ${E[0].toFixed(3)} electronvolts.`} />
    </div>
  )
}
