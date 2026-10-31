import { useState } from 'react'
import { phiPlus, classicalCoins, werner, partialTrace, vonNeumann } from '../../../lib/info/entanglementMeasures.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one half cannot tell you whether the pair is entangled.
 *
 * Three two-qubit states with the same reduced state: Φ+ (entangled), the
 * classical coins |00⟩ or |11⟩ (separable but correlated) and I/4 (no
 * correlation at all). The left grid is the whole pair, the right grid is
 * qubit A alone, and it is I/2 every time.
 */

const STATES = [
  { id: 'bell', label: 'Φ+', rho: phiPlus, verdict: 'entangled' },
  { id: 'coins', label: '|00⟩ or |11⟩, mixed', rho: classicalCoins, verdict: 'separable' },
  { id: 'noise', label: 'I/4', rho: () => werner(0), verdict: 'separable' },
]

export default function EmTwoStates() {
  const [id, setId] = useState('bell')
  const s = STATES.find((x) => x.id === id)
  const rho = s.rho()
  const rhoA = partialTrace(rho, 'A')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Two-qubit state">
        {STATES.map((x) => (
          <button key={x.id} type="button" aria-pressed={id === x.id} className={`fig-dm-chip${id === x.id ? ' is-on' : ''}`} onClick={() => setId(x.id)}>
            {x.label}
          </button>
        ))}
      </div>

      <div className="fig-dm-two">
        <DensityGrid rho={rho} title="The pair, ρ" compact />
        <DensityGrid rho={rhoA} title="Qubit A alone" />
      </div>

      <p className="fig-dm-readout">
        <span>S(A): <b>{vonNeumann(rhoA).toFixed(3)} bits</b></span>
        <span>The pair is <b>{s.verdict}</b></span>
      </p>
      <SettledReadout text={`${s.label}: qubit A alone is I/2 with entropy 1 bit, and the pair is ${s.verdict}.`} />
    </div>
  )
}
