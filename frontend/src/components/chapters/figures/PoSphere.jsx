import { useState } from 'react'
import { STATES, STATE_KEYS, bloch, poincare, linearAt, measureIn } from '../../../lib/qcomm/polarisation.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import PoSphereView from './PoSphereView.jsx'
import { triple } from './poShared.js'
import { num } from './nlShared.js'

/**
 * Fig. - The polarisation qubit on the Poincaré sphere.
 *
 * Pick one of the six named states, or drag the slider for linear light at
 * angle θ. The sphere shows the state; the readout gives its Bloch vector
 * (x, y, z) and the probability of the first outcome in the H/V, D/A and
 * R/L bases. Linear light at θ sits on the equator of the S1, S2 plane at
 * angle 2θ, so linear at 30° has Bloch vector (0.87, 0.00, 0.50) and is
 * found as H with probability 0.75.
 */

export default function PoSphere() {
  const [pick, setPick] = useState({ key: 'D', theta: 30 })
  const v = pick.key ? STATES[pick.key] : linearAt(pick.theta)
  const name = pick.key ? `|${pick.key}⟩` : `linear at ${pick.theta}°`
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="State" options={STATE_KEYS.map((k) => ({ value: k, label: k }))} value={pick.key}
          onChange={(k) => setPick({ ...pick, key: k })} />
        <OsSlider label="Linear at θ" value={pick.theta} min={0} max={180} step={15}
          onChange={(t) => setPick({ key: null, theta: t })} aria="Linear polarisation angle" show={(t) => `${t}°`} />
      </div>
      <svg viewBox="0 0 160 156" style={svgStyle(14)} role="img"
        aria-label={`${name} on the Poincaré sphere, Bloch vector ${triple(bloch(v))}.`}>
        <PoSphereView marks={[{ p: poincare(v) }]} />
        <text x={156} y={152} fontSize="7" textAnchor="end" fill="var(--text-muted)">S1 right, S3 up, S2 toward you</text>
      </svg>
      <p className="fig-dm-readout">
        <span>State: <b>{name}</b></span>
        <span>Bloch (x, y, z): <b>{triple(bloch(v))}</b></span>
        <span>P(H), P(D), P(R): <b>{['HV', 'DA', 'RL'].map((b) => num(measureIn(v, b), 2)).join(', ')}</b></span>
      </p>
    </div>
  )
}
