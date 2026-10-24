import { useState } from 'react'
import { densityOf, ketFromAngles, formatComplex } from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the density matrix of a pure state, |ψ⟩⟨ψ|.
 *
 * Two sliders set the state cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩. The grid is
 * the outer product: entry (i, j) is ψᵢ times the complex conjugate of ψⱼ.
 * The diagonal is the two Born probabilities. The off-diagonal entry is
 * cos(θ/2) sin(θ/2) e^{−iφ}, so it carries the relative phase φ that no
 * Z measurement can see.
 */

const deg = (r) => Math.round((r * 180) / Math.PI)

export default function DmOuterProduct() {
  const [theta, setTheta] = useState(Math.PI / 2)
  const [phi, setPhi] = useState(0)
  const psi = ketFromAngles(theta, phi)
  const rho = densityOf(psi)
  const coh = Math.hypot(rho[0][1][0], rho[0][1][1])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input
            type="range" min="0" max="180" step="1" value={deg(theta)}
            onChange={(e) => setTheta((Number(e.target.value) * Math.PI) / 180)}
            aria-label="Polar angle theta" aria-valuetext={`theta ${deg(theta)} degrees`}
          />
          <b>{deg(theta)}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>φ</span>
          <input
            type="range" min="-180" max="180" step="1" value={deg(phi)}
            onChange={(e) => setPhi((Number(e.target.value) * Math.PI) / 180)}
            aria-label="Phase phi" aria-valuetext={`phi ${deg(phi)} degrees`}
          />
          <b>{deg(phi)}°</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <div className="fig-dm-ket" aria-label="The ket as a column">
          <span className="fig-dm-ket-label">|ψ⟩</span>
          <span>{formatComplex(psi[0])}</span>
          <span>{formatComplex(psi[1])}</span>
        </div>
        <span className="fig-dm-op" aria-hidden="true">→</span>
        <DensityGrid rho={rho} title="ρ = |ψ⟩⟨ψ|" />
      </div>

      <p className="fig-dm-readout">
        <span>P(0) = ρ₀₀ = <b>{rho[0][0][0].toFixed(2)}</b></span>
        <span>P(1) = ρ₁₁ = <b>{rho[1][1][0].toFixed(2)}</b></span>
        <span>|ρ₀₁| = <b>{coh.toFixed(2)}</b></span>
      </p>
      <SettledReadout
        text={`theta ${deg(theta)} degrees, phi ${deg(phi)} degrees: diagonal ${rho[0][0][0].toFixed(2)} and ${rho[1][1][0].toFixed(2)}, off-diagonal size ${coh.toFixed(2)}.`}
      />
    </div>
  )
}
