import { useState } from 'react'
import {
  densityOf, partialTrace, schmidtPair, purity, blochOf, blochLength, ketKron, KETS,
} from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the state of one half of a pair is a partial trace.
 *
 * The slider sets cos(θ/2)|00⟩ + sin(θ/2)|11⟩: a product state at θ = 0
 * and Φ+ at θ = 90°. On the left is the 4 by 4 ρ of the pair, which stays
 * pure throughout. On the right is ρ_A, read off it by adding the two
 * diagonal blocks' matching entries. As θ grows, ρ_A's off-diagonal stays at
 * zero and its diagonal evens out, so A drifts to the centre of the ball
 * while the pair stays on the sphere. A separate button shows |1⟩|+⟩, a
 * product whose halves keep pure states of their own.
 */

export default function DmHalfPair() {
  const [theta, setTheta] = useState(90)
  const [product, setProduct] = useState(false)
  const psi = product ? ketKron(KETS['|1>'], KETS['|+>']) : schmidtPair((theta * Math.PI) / 180)
  const rho = densityOf(psi)
  const rhoA = partialTrace(rho, 'A')
  const rhoB = partialTrace(rho, 'B')
  const lenA = blochLength(blochOf(rhoA))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Pair">
          <button type="button" aria-pressed={!product} className={`fig-dm-chip${!product ? ' is-on' : ''}`} onClick={() => setProduct(false)}>
            cos(θ/2)|00⟩ + sin(θ/2)|11⟩
          </button>
          <button type="button" aria-pressed={product} className={`fig-dm-chip${product ? ' is-on' : ''}`} onClick={() => setProduct(true)}>
            |1⟩|+⟩
          </button>
        </div>
        {!product && (
          <label className="fig-dm-slider">
            <span>θ</span>
            <input type="range" min="0" max="180" step="1" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
              aria-label="Entangling angle theta" aria-valuetext={`theta ${theta} degrees`} />
            <b>{theta}°</b>
          </label>
        )}
      </div>

      <div className="fig-dm-pair">
        <DensityGrid rho={rho} title="The pair AB" compact digits={2} />
        <div className="fig-dm-pair-halves">
          <DensityGrid rho={rhoA} title="Qubit A alone (trace over B)" />
          <DensityGrid rho={rhoB} title="Qubit B alone (trace over A)" />
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>Purity of the pair: <b>{purity(rho).toFixed(2)}</b></span>
        <span>Purity of A: <b>{purity(rhoA).toFixed(2)}</b></span>
        <span>Bloch length of A: <b>{lenA.toFixed(2)}</b></span>
      </p>
      <SettledReadout
        text={`${product ? 'Product state one, plus' : `theta ${theta} degrees`}: the pair has purity ${purity(rho).toFixed(2)}, qubit A alone has purity ${purity(rhoA).toFixed(2)}.`}
      />
    </div>
  )
}
