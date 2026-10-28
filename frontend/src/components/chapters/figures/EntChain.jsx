import { useState } from 'react'
import { KETS, densityOf, holevo, shannon, TRINE } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the chain of inequalities behind the Holevo bound.
 *
 * Alice picks one of several states with equal odds. The bars are the bits
 * of choice H(X), the Holevo quantity χ, and the ceiling log₂ 2 = 1 bit that
 * one qubit can never exceed, whatever the ensemble. The four BB84 states
 * carry two bits of choice and one bit of χ; the trine carries log₂ 3 bits of
 * choice and one bit of χ, of which a measurement extracts log₂ 3 − 1.
 */

const ENSEMBLES = [
  { id: 'z', label: '|0⟩ or |1⟩', kets: [KETS['|0>'], KETS['|1>']] },
  { id: 'zx', label: '|0⟩ or |+⟩', kets: [KETS['|0>'], KETS['|+>']] },
  { id: 'trine', label: 'Trine, three states', kets: TRINE },
  { id: 'bb84', label: 'BB84, four states', kets: [KETS['|0>'], KETS['|1>'], KETS['|+>'], KETS['|->']] },
]

export default function EntChain() {
  const [id, setId] = useState('bb84')
  const { kets, label } = ENSEMBLES.find((e) => e.id === id)
  const p = 1 / kets.length
  const choice = shannon(kets.map(() => p))
  const chi = holevo(kets.map((psi) => ({ p, rho: densityOf(psi) })))
  const rows = [
    { k: 'Choice H(X)', v: choice },
    { k: 'Holevo χ', v: chi },
    { k: 'One qubit, log₂ 2', v: 1 },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Ensemble">
        {ENSEMBLES.map((e) => (
          <button key={e.id} type="button" aria-pressed={id === e.id} className={`fig-dm-chip${id === e.id ? ' is-on' : ''}`} onClick={() => setId(e.id)}>
            {e.label}
          </button>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {rows.map(({ k, v }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-bar"><span style={{ width: `${(v / 2) * 100}%` }} /></span>
            <b>{v.toFixed(3)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Bars run from 0 to 2 bits.</span>
        <span>Bits Bob can learn: <b>at most {chi.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${label}: ${choice.toFixed(3)} bits of choice, Holevo quantity ${chi.toFixed(3)} bits, never more than 1 bit for one qubit.`} />
    </div>
  )
}
