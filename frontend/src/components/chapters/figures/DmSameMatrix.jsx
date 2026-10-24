import { useState } from 'react'
import { KETS, mixEnsemble, ketFromAngles, probabilityOf, maxDiff } from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two different recipes, one density matrix, identical statistics.
 *
 * Each case pairs two preparations that look nothing alike. In the first,
 * |0⟩ or |1⟩ against |+⟩ or |−⟩, both half and half, both make I/2. In the
 * second, |0⟩ (3/4) or |1⟩ (1/4) against two tilted states at θ = 60° on
 * either side of z, half each: both make the Bloch vector (0, 0, 1/2). The
 * reader turns the measurement direction anywhere on the sphere and the two
 * bars never part.
 */

const tiltA = ketFromAngles(Math.PI / 3, 0)
const tiltB = ketFromAngles(Math.PI / 3, Math.PI)

const CASES = [
  {
    id: 'centre',
    label: 'The centre',
    left: { name: '|0⟩ or |1⟩, half each', ens: [{ p: 0.5, psi: KETS['|0>'] }, { p: 0.5, psi: KETS['|1>'] }] },
    right: { name: '|+⟩ or |−⟩, half each', ens: [{ p: 0.5, psi: KETS['|+>'] }, { p: 0.5, psi: KETS['|->'] }] },
  },
  {
    id: 'half',
    label: 'Halfway up',
    left: { name: '|0⟩ (3/4) or |1⟩ (1/4)', ens: [{ p: 0.75, psi: KETS['|0>'] }, { p: 0.25, psi: KETS['|1>'] }] },
    right: { name: 'Two states tilted 60° from z, half each', ens: [{ p: 0.5, psi: tiltA }, { p: 0.5, psi: tiltB }] },
  },
]

const rad = (d) => (d * Math.PI) / 180

export default function DmSameMatrix() {
  const [caseId, setCaseId] = useState('centre')
  const [theta, setTheta] = useState(90)
  const [phi, setPhi] = useState(0)
  const cs = CASES.find((c) => c.id === caseId)
  const L = mixEnsemble(cs.left.ens)
  const R = mixEnsemble(cs.right.ens)
  const axis = ketFromAngles(rad(theta), rad(phi))
  const pL = probabilityOf(L, axis)
  const pR = probabilityOf(R, axis)
  const same = maxDiff(L, R) < 1e-9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Pair of recipes">
          {CASES.map((c) => (
            <button
              key={c.id} type="button" aria-pressed={c.id === caseId}
              className={`fig-dm-chip${c.id === caseId ? ' is-on' : ''}`}
              onClick={() => setCaseId(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Direction θ</span>
          <input type="range" min="0" max="180" step="5" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Measurement direction, polar angle theta" aria-valuetext={`theta ${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Direction φ</span>
          <input type="range" min="0" max="355" step="5" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Measurement direction, azimuth phi" aria-valuetext={`phi ${phi} degrees`} />
          <b>{phi}°</b>
        </label>
      </div>

      <div className="fig-dm-two">
        {[{ side: cs.left, rho: L, p: pL }, { side: cs.right, rho: R, p: pR }].map(({ side, rho, p }) => (
          <div key={side.name} className="fig-dm-card">
            <p className="fig-dm-card-title">{side.name}</p>
            <DensityGrid rho={rho} compact />
            <div className="fig-dm-bar" aria-hidden="true"><span style={{ width: `${p * 100}%` }} /></div>
            <p className="fig-dm-note">P(+ along the direction) = <b>{p.toFixed(3)}</b></p>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Matrices equal: <b>{same ? 'yes' : 'no'}</b></span>
        <span>Difference in probability: <b>{Math.abs(pL - pR).toFixed(3)}</b></span>
      </p>
      <SettledReadout
        text={`${cs.label}, direction theta ${theta}, phi ${phi}: both recipes give probability ${pL.toFixed(3)}.`}
      />
    </div>
  )
}
