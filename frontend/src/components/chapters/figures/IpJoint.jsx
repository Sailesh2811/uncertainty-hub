import { useState } from 'react'
import { jointDensity, sameHalf, KINDS, KIND_NAMES } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import IpHeatMap from './IpHeatMap.jsx'

/**
 * Fig. - the three ways to put two particles in levels 1 and 2.
 *
 * Distinguishable: the product. Bosons: the symmetric combination.
 * Fermions: the antisymmetric one. The map is |ψ(x1, x2)|²; the readouts
 * are the density at (0.25, 0.75) and the chance both particles are found
 * in the same half of the box.
 */

const P = { x1: 0.25, x2: 0.75, label: 'P' }
const clean = (v) => (Math.abs(v) < 1e-9 ? 0 : v)

export default function IpJoint() {
  const [kind, setKind] = useState('boson')
  const atP = clean(jointDensity(1, 2, kind, P.x1, P.x2))
  const same = sameHalf(1, 2, kind)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Particle type">
        {KINDS.map((k) => (
          <button key={k} type="button" className={`fig-dm-chip${kind === k ? ' is-on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_NAMES[k]}</button>
        ))}
      </div>
      <IpHeatMap density={(x1, x2) => jointDensity(1, 2, kind, x1, x2)} marks={[P]}
        label={`${KIND_NAMES[kind]} in levels 1 and 2. Density ${atP.toFixed(2)} at P. Same half with probability ${same.toFixed(3)}.`} />
      <p className="fig-dm-readout">
        <span>|ψ|² at P (0.25, 0.75): <b>{atP.toFixed(2)}</b></span>
        <span>Both in the same half: <b>{same.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${KIND_NAMES[kind]}: density ${atP.toFixed(2)} at P, same half ${same.toFixed(3)}.`} />
    </div>
  )
}
