import { useState } from 'react'
import {
  KETS, ketKron, ketFromAngles, densityOf, applyUnitary, CNOT, partialTrace, fidelityToPure,
} from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a copier that works for |0⟩ and |1⟩ fails for their superpositions.
 *
 * The input is cos(θ/2)|0⟩ + sin(θ/2)|1⟩ and the copier is a CNOT onto a
 * blank qubit in |0⟩. It copies |0⟩ and |1⟩ perfectly. For anything else
 * linearity gives cos(θ/2)|00⟩ + sin(θ/2)|11⟩, not two copies. The curve is
 * the copy score ⟨ψ|ρ_B|ψ⟩, the probability that the copy passes a test for
 * |ψ⟩, which works out to (1 + cos²θ)/2: 1 at the poles and 1/2 at |+⟩.
 */

const W = 260
const H = 120
const PAD = 26
const score = (deg) => (1 + Math.cos((deg * Math.PI) / 180) ** 2) / 2
const sx = (deg) => PAD + ((W - 2 * PAD) * deg) / 180
const sy = (v) => H - PAD - (H - 2 * PAD) * ((v - 0.5) / 0.5)

export default function QcClone() {
  const [deg, setDeg] = useState(90)
  const psi = ketFromAngles((deg * Math.PI) / 180, 0)
  const pair = applyUnitary(densityOf(ketKron(psi, KETS['|0>'])), CNOT)
  const copy = partialTrace(pair, 'B')
  const f = fidelityToPure(copy, psi)
  const both = fidelityToPure(pair, ketKron(psi, psi))
  const curve = Array.from({ length: 61 }, (_, i) => i * 3).map((d) => `${sx(d)},${sy(score(d))}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Input θ</span>
          <input type="range" min="0" max="180" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Input angle theta" aria-valuetext={`theta ${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      </div>

      <div className="fig-dm-pair">
        <DensityGrid rho={pair} title="Original and copy after the CNOT" compact />
        <div className="fig-dm-pair-halves">
          <DensityGrid rho={densityOf(psi)} title="What a true copy would be" />
          <DensityGrid rho={copy} title="The copy you get" />
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" aria-label={`Copy score against theta. At ${deg} degrees the score is ${f.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={PAD - 4} y={sy(0.5) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0.5</text>
        {[0, 90, 180].map((d) => (
          <text key={d} x={sx(d)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{d}°</text>
        ))}
        <polyline points={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(deg)} cy={sy(f)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Copy score ⟨ψ|ρ<sub>copy</sub>|ψ⟩: <b>{f.toFixed(3)}</b></span>
        <span>Chance the pair passes a test for two copies: <b>{both.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Theta ${deg} degrees: copy score ${f.toFixed(3)}, pair passes a two-copy test with probability ${both.toFixed(3)}.`} />
    </div>
  )
}
