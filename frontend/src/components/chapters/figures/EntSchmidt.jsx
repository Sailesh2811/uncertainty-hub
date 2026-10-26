import { useState } from 'react'
import {
  densityOf, partialTrace, schmidtPair, schmidt, vonNeumann, randomPurePair, seededRng,
} from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - every pure pair has a Schmidt form, and its two halves share their
 * eigenvalues.
 *
 * Either the dial state cos(θ/2)|00⟩ + sin(θ/2)|11⟩, already in Schmidt
 * form, or a random pure pair drawn from a fixed seed. For both, the halves A
 * and B have different matrices but the same eigenvalues, the squared Schmidt
 * coefficients, so the same entropy.
 */

export default function EntSchmidt() {
  const [mode, setMode] = useState('dial')
  const [deg, setDeg] = useState(60)
  const [draw, setDraw] = useState(1)
  const psi = mode === 'dial' ? schmidtPair((deg * Math.PI) / 180) : randomPurePair(seededRng(draw * 7919))
  const rho = densityOf(psi)
  const A = partialTrace(rho, 'A')
  const B = partialTrace(rho, 'B')
  const [c1, c2] = schmidt(psi)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pair">
        <button type="button" aria-pressed={mode === 'dial'} className={`fig-dm-chip${mode === 'dial' ? ' is-on' : ''}`} onClick={() => setMode('dial')}>
          cos(θ/2)|00⟩ + sin(θ/2)|11⟩
        </button>
        <button type="button" aria-pressed={mode === 'random'} className={`fig-dm-chip${mode === 'random' ? ' is-on' : ''}`}
          onClick={() => { setMode('random'); setDraw((d) => d + 1) }}>
          {mode === 'random' ? 'Draw another random pair' : 'A random pure pair'}
        </button>
      </div>
      {mode === 'dial' && (
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="180" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Entangling angle theta" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      )}

      <div className="fig-dm-outer">
        <DensityGrid rho={A} title="Qubit A alone" />
        <DensityGrid rho={B} title="Qubit B alone" />
      </div>

      <p className="fig-dm-readout">
        <span>Schmidt coefficients: <b>{c1.toFixed(3)}, {c2.toFixed(3)}</b></span>
        <span>Eigenvalues of each half: <b>{(c1 * c1).toFixed(3)}, {(c2 * c2).toFixed(3)}</b></span>
        <span>S(A): <b>{vonNeumann(A).toFixed(3)}</b></span>
        <span>S(B): <b>{vonNeumann(B).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Schmidt coefficients ${c1.toFixed(3)} and ${c2.toFixed(3)}. Both halves have entropy ${vonNeumann(A).toFixed(3)} bits.`} />
    </div>
  )
}
