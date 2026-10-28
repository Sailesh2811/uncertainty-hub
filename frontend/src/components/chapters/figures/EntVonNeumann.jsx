import { useState } from 'react'
import { rhoFromBloch, vonNeumann, purity, spectrum, binaryEntropy } from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the von Neumann entropy of a qubit, against its Bloch length.
 *
 * S(ρ) is the Shannon entropy of the eigenvalues, (1 ± |r|)/2. The curve is
 * S = h((1 + |r|)/2) from |r| = 0 (one bit, I/2) to |r| = 1 (zero, a pure
 * state); the marker is the chosen length. The dashed line is the purity,
 * for comparison: both measure mixedness, on different scales.
 */

const W = 260
const H = 150
const PAD = 28
const sx = (v) => PAD + (W - 2 * PAD) * v
const sy = (v) => H - PAD - (H - 2 * PAD) * v
const curve = (f) => Array.from({ length: 51 }, (_, i) => i / 50).map((v) => `${sx(v)},${sy(f(v))}`).join(' ')

export default function EntVonNeumann() {
  const [len, setLen] = useState(0.6)
  const rho = rhoFromBloch({ x: 0.6 * len, y: 0, z: 0.8 * len })
  const S = vonNeumann(rho)
  const [l1, l2] = spectrum(rho)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Length |r|</span>
          <input type="range" min="0" max="1" step="0.01" value={len} onChange={(e) => setLen(Number(e.target.value))}
            aria-label="Bloch length" aria-valuetext={len.toFixed(2)} />
          <b>{len.toFixed(2)}</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" aria-label={`Entropy against Bloch length. At length ${len.toFixed(2)} the entropy is ${S.toFixed(3)} bits.`}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
          {[0, 1].map((v) => (
            <g key={v}>
              <text x={sx(v)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{v}</text>
              <text x={PAD - 5} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
            </g>
          ))}
          <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">Bloch length |r|</text>
          <polyline points={curve((v) => binaryEntropy((1 + v) / 2))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
          <polyline points={curve((v) => (1 + v * v) / 2)} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
          <circle cx={sx(len)} cy={sy(S)} r="4.5" fill="var(--ch-accent)" />
        </svg>
        <DensityGrid rho={rho} title="ρ" />
      </div>

      <p className="fig-dm-readout">
        <span>Eigenvalues: <b>{l1.toFixed(3)}, {l2.toFixed(3)}</b></span>
        <span>S(ρ): <b>{S.toFixed(3)} bits</b></span>
        <span>Purity (dashed): <b>{purity(rho).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Bloch length ${len.toFixed(2)}: eigenvalues ${l1.toFixed(3)} and ${l2.toFixed(3)}, entropy ${S.toFixed(3)} bits, purity ${purity(rho).toFixed(3)}.`} />
    </div>
  )
}
