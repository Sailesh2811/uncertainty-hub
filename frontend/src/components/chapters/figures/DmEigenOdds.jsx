import { useState } from 'react'
import { rhoFromBloch, spectrum, purity } from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the eigenvalues of ρ are probabilities, and that is what makes ρ a
 * state.
 *
 * One slider sets the Bloch length along a fixed direction, x : z = 0.6 : 0.8
 * (the direction of the chapter's worked example), and is allowed past 1 on
 * purpose. The eigenvalues are
 * (1 + |r|)/2 and (1 − |r|)/2. Up to length 1 both are between 0 and 1 and
 * the matrix is a state. Past 1 the smaller one goes negative: the matrix
 * still has trace 1 and is still Hermitian, but it would predict a negative
 * probability, so it describes nothing.
 */

const DIR = { x: 0.6, y: 0, z: 0.8 }

export default function DmEigenOdds() {
  const [len, setLen] = useState(0.6)
  const rho = rhoFromBloch({ x: DIR.x * len, y: 0, z: DIR.z * len })
  const [hi, lo] = spectrum(rho)
  const ok = lo >= -1e-12

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Length |r|</span>
          <input type="range" min="0" max="1.4" step="0.01" value={len} onChange={(e) => setLen(Number(e.target.value))}
            aria-label="Bloch length, allowed past 1" aria-valuetext={`length ${len.toFixed(2)}`} />
          <b>{len.toFixed(2)}</b>
        </label>
      </div>

      <DensityGrid rho={rho} title="ρ" />

      <div className="fig-dm-eigs" role="img" aria-label={`Eigenvalues ${hi.toFixed(2)} and ${lo.toFixed(2)}`}>
        {[{ k: 'λ₁ = (1 + |r|)/2', v: hi }, { k: 'λ₂ = (1 − |r|)/2', v: lo }].map(({ k, v }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${v < 0 ? ' is-neg' : ''}`} style={{ width: `${Math.min(50, Math.abs(v) * 50)}%`, [v < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{v < 0 ? '−' : ''}{Math.abs(v).toFixed(2)}</b>
          </div>
        ))}
      </div>

      <p className={`fig-dm-verdict${ok ? '' : ' is-bad'}`}>
        {ok
          ? `A state. The eigenvalues ${hi.toFixed(2)} and ${lo.toFixed(2)} are the probabilities of two orthogonal states; purity ${purity(rho).toFixed(2)}.`
          : `Not a state. An eigenvalue of ${lo.toFixed(2)} would be a negative probability.`}
      </p>
      <SettledReadout text={`Length ${len.toFixed(2)}: eigenvalues ${hi.toFixed(2)} and ${lo.toFixed(2)}. ${ok ? 'A state.' : 'Not a state.'}`} />
    </div>
  )
}
