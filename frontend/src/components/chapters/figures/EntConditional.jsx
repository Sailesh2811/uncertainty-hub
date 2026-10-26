import { useState } from 'react'
import {
  KETS, PAIRS, densityOf, ketKron, mixEnsemble, schmidtPair, partialTrace, vonNeumann,
  conditionalEntropy, mutualInformation,
} from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the whole can have less entropy than its part.
 *
 * Four two-qubit states: a product, two classically correlated bits (|00⟩ or
 * |11⟩, half each, a mixture), Φ+, and the dial cos(θ/2)|00⟩ + sin(θ/2)|11⟩.
 * The signed bars are S(AB), S(A), S(B) and the conditional entropy
 * S(A|B) = S(AB) − S(B). Classically S(A|B) is never negative. For Φ+ it is
 * −1: the pair is known exactly while each half is a fair coin.
 */

const STATES = [
  { id: 'product', label: '|0⟩|0⟩' },
  { id: 'classical', label: '|00⟩ or |11⟩, mixed' },
  { id: 'bell', label: 'Φ+' },
  { id: 'dial', label: 'cos(θ/2)|00⟩ + sin(θ/2)|11⟩' },
]

function stateFor(id, deg) {
  if (id === 'product') return densityOf(ketKron(KETS['|0>'], KETS['|0>']))
  if (id === 'bell') return densityOf(PAIRS['Φ+'])
  if (id === 'classical') {
    return mixEnsemble([
      { p: 0.5, psi: ketKron(KETS['|0>'], KETS['|0>']) },
      { p: 0.5, psi: ketKron(KETS['|1>'], KETS['|1>']) },
    ])
  }
  return densityOf(schmidtPair((deg * Math.PI) / 180))
}

const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function EntConditional() {
  const [id, setId] = useState('bell')
  const [deg, setDeg] = useState(90)
  const rho = stateFor(id, deg)
  const rows = [
    { k: 'S(AB), the pair', v: vonNeumann(rho) },
    { k: 'S(A)', v: vonNeumann(partialTrace(rho, 'A')) },
    { k: 'S(B)', v: vonNeumann(partialTrace(rho, 'B')) },
    { k: 'S(A|B) = S(AB) − S(B)', v: conditionalEntropy(rho) },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Two-qubit state">
        {STATES.map((s) => (
          <button key={s.id} type="button" aria-pressed={id === s.id} className={`fig-dm-chip${id === s.id ? ' is-on' : ''}`} onClick={() => setId(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      {id === 'dial' && (
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="180" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Entangling angle theta" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      )}

      <div className="fig-dm-eigs" role="img" aria-label={rows.map((r) => `${r.k} ${fmt(r.v)}`).join(', ')}>
        {rows.map(({ k, v }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${v < -1e-9 ? ' is-neg' : ''}`} style={{ width: `${Math.min(50, Math.abs(v) * 25)}%`, [v < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{fmt(v)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Mutual information I(A:B): <b>{fmt(mutualInformation(rho))} bits</b></span>
        <span>Bars run from −2 to 2 bits.</span>
      </p>
      <SettledReadout text={`${STATES.find((s) => s.id === id).label}: S(AB) ${fmt(rows[0].v)}, S(A) ${fmt(rows[1].v)}, conditional entropy ${fmt(rows[3].v)} bits.`} />
    </div>
  )
}
