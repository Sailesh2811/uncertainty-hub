import { useState } from 'react'
import PsMap from './PsMap.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { fmt, presetGrid, LEVELS, VACUUM_RADIUS } from './psShared.js'
import { makeState, quadratureMoments, squeezingDb } from '../../../lib/sensing/phaseSpace.js'

/**
 * Fig. Four Gaussians. Vacuum, coherent, squeezed and thermal light all have
 * Gaussian Wigner functions; they differ in where the centre is and how wide
 * each direction is. The dashed circle is the vacuum's one standard
 * deviation, radius 1/√2, drawn at the state's centre for comparison.
 */
const OPTIONS = [
  { value: 'vacuum', label: 'Vacuum' },
  { value: 'coherent', label: 'Coherent α = 2' },
  { value: 'squeezed', label: 'Squeezed r = 0.5' },
  { value: 'thermal', label: 'Thermal n̄ = 1' },
]

export default function PsGaussians() {
  const [key, setKey] = useState('squeezed')
  const rho = makeState(key, LEVELS[key])
  const mx = quadratureMoments(rho, 0)
  const mp = quadratureMoments(rho, Math.PI / 2)
  const g = presetGrid(key, 'W')
  const db = squeezingDb(Math.min(mx.variance, mp.variance))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="State" options={OPTIONS} value={key} onChange={setKey} />
      </div>
      <PsMap g={g} scale={1 / Math.PI}
        label={`Wigner function of the ${key} state. Variance of x ${fmt(mx.variance)}, of p ${fmt(mp.variance)}.`}
        overlay={(sx, sy) => (
          <circle cx={sx(mx.mean)} cy={sy(mp.mean)} r={sx(VACUUM_RADIUS) - sx(0)} fill="none"
            stroke="var(--text-primary)" strokeDasharray="2 2" strokeWidth="0.9" />
        )}
      />
      <p className="fig-dm-readout">
        <span>Var(x): <b>{fmt(mx.variance)}</b></span>
        <span>Var(p): <b>{fmt(mp.variance)}</b></span>
        <span>Below vacuum: <b>{db > 0.005 ? `${fmt(db, 2)} dB` : 'no'}</b></span>
      </p>
      <SettledReadout text={`${key}: Var(x) ${fmt(mx.variance)}, Var(p) ${fmt(mp.variance)}.`} />
    </div>
  )
}
