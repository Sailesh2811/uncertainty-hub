import { useState } from 'react'
import { KETS, mixEnsemble, blochOf, blochLength, purity } from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a mixture is a weighted sum of outer products.
 *
 * Two pure states, prepared with probabilities w and 1 − w. The grid is
 * ρ = w|a⟩⟨a| + (1 − w)|b⟩⟨b|. The diagonal is the weighted average of each
 * state's Born probabilities. The off-diagonal entry is the weighted average
 * of their coherences, so mixing |+⟩ with |−⟩ cancels it at w = 1/2 while
 * mixing |0⟩ with |1⟩ never had any.
 */

const PAIRS = [
  { id: '01', a: '|0>', b: '|1>', label: '|0⟩ and |1⟩' },
  { id: '0+', a: '|0>', b: '|+>', label: '|0⟩ and |+⟩' },
  { id: '+-', a: '|+>', b: '|->', label: '|+⟩ and |−⟩' },
]
const ket = (s) => s.replace('>', '⟩').replace('-', '−')

export default function DmEnsembleMixer() {
  const [pairId, setPairId] = useState('0+')
  const [w, setW] = useState(0.75)
  const pair = PAIRS.find((p) => p.id === pairId)
  const rho = mixEnsemble([{ p: w, psi: KETS[pair.a] }, { p: 1 - w, psi: KETS[pair.b] }])
  const coh = Math.hypot(rho[0][1][0], rho[0][1][1])
  const len = blochLength(blochOf(rho))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Pair of states">
          {PAIRS.map((p) => (
            <button
              key={p.id} type="button" aria-pressed={p.id === pairId}
              className={`fig-dm-chip${p.id === pairId ? ' is-on' : ''}`}
              onClick={() => setPairId(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>w for {ket(pair.a)}</span>
          <input
            type="range" min="0" max="1" step="0.01" value={w}
            onChange={(e) => setW(Number(e.target.value))}
            aria-label="Probability of the first state" aria-valuetext={`w ${w.toFixed(2)}`}
          />
          <b>{w.toFixed(2)}</b>
        </label>
      </div>

      <DensityGrid rho={rho} title={`ρ at w = ${w.toFixed(2)}`} />

      <p className="fig-dm-readout">
        <span>P(0) = <b>{rho[0][0][0].toFixed(3)}</b></span>
        <span>|ρ₀₁| = <b>{coh.toFixed(3)}</b></span>
        <span>Purity Tr ρ² = <b>{purity(rho).toFixed(3)}</b></span>
        <span>Bloch length <b>{len.toFixed(3)}</b></span>
      </p>
      <SettledReadout
        text={`${pair.label}, w ${w.toFixed(2)}: probability of 0 is ${rho[0][0][0].toFixed(3)}, off-diagonal size ${coh.toFixed(3)}, purity ${purity(rho).toFixed(3)}.`}
      />
    </div>
  )
}
