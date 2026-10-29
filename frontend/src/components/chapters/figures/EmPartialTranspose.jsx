import { useState } from 'react'
import {
  phiPlus, classicalCoins, productState, werner, partialTranspose, ptEigenvalues, negativity,
} from '../../../lib/info/entanglementMeasures.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the partial transpose test.
 *
 * Pick a state. Left: ρ. Right: ρ with qubit B transposed, which swaps the
 * entries ⟨a b|ρ|c d⟩ and ⟨a d|ρ|c b⟩. The bars are its four eigenvalues. A
 * separable state always gives four bars at zero or above; a negative bar,
 * in red, proves the state is entangled. For two qubits the converse holds
 * too. The negativity N is the size of the negative part.
 */

const STATES = [
  { id: 'bell', label: 'Φ+' },
  { id: 'coins', label: '|00⟩ or |11⟩, mixed' },
  { id: 'product', label: '|0⟩|+⟩' },
  { id: 'werner', label: 'Werner, visibility v' },
]

const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function stateOf(id, v) {
  if (id === 'bell') return phiPlus()
  if (id === 'coins') return classicalCoins()
  if (id === 'product') return productState()
  return werner(v)
}

export default function EmPartialTranspose() {
  const [id, setId] = useState('werner')
  const [v, setV] = useState(0.5)
  const rho = stateOf(id, v)
  const eig = ptEigenvalues(rho)
  const N = negativity(rho)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Two-qubit state">
        {STATES.map((x) => (
          <button key={x.id} type="button" aria-pressed={id === x.id} className={`fig-dm-chip${id === x.id ? ' is-on' : ''}`} onClick={() => setId(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      {id === 'werner' && (
        <div className="fig-dm-controls">
          <label className="fig-dm-slider">
            <span>v</span>
            <input type="range" min="0" max="1" step="0.05" value={v} onChange={(e) => setV(Number(e.target.value))}
              aria-label="Werner visibility" aria-valuetext={v.toFixed(2)} />
            <b>{v.toFixed(2)}</b>
          </label>
        </div>
      )}

      <div className="fig-dm-two">
        <DensityGrid rho={rho} title="ρ" compact />
        <DensityGrid rho={partialTranspose(rho, 'B')} title="ρ with B transposed" compact />
      </div>

      <div className="fig-dm-eigs" role="img" aria-label={`Eigenvalues of the partial transpose: ${eig.map(fmt).join(', ')}`}>
        {eig.map((l, i) => (
          <div key={i} className="fig-dm-eig">
            <span className="fig-dm-eig-key">λ{i + 1}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${l < -1e-9 ? ' is-neg' : ''}`} style={{ width: `${Math.min(50, Math.abs(l) * 50)}%`, [l < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{fmt(l)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Negativity N: <b>{fmt(N)}</b></span>
        <span>Verdict: <b>{N > 1e-9 ? 'entangled' : 'separable'}</b></span>
      </p>
      <SettledReadout text={`Partial transpose eigenvalues ${eig.map(fmt).join(', ')}. Negativity ${fmt(N)}.`} />
    </div>
  )
}
