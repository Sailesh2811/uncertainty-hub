import { useState } from 'react'
import { ringTransmission, abFieldPeriod, PHI0_E, PHI0_SC } from '../../../lib/materials/topology.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Interference set by enclosed flux.
 *
 * The current through a two-arm ring, cos²(πΦ/Φ0), against the flux through
 * the hole in units of Φ0. The field never touches the electrons in the arms,
 * yet the pattern repeats every flux quantum. The readout converts one period
 * to a field step for a ring of the chosen radius, for electrons (h/e) and
 * for Cooper pairs (h/2e).
 */

const RADII = [0.25, 0.5, 1]
const CARRIERS = [{ value: 'e', label: 'Electrons, h/e' }, { value: 'pair', label: 'Cooper pairs, h/2e' }]

export default function TmAharonovBohm() {
  const [r, setR] = useState(0.5)
  const [carrier, setCarrier] = useState('e')
  const phi0 = carrier === 'e' ? PHI0_E : PHI0_SC
  const dB = abFieldPeriod(r * 1e-6, phi0) * 1e3
  const s = scales({ W: 260, H: 150, padL: 26, padR: 10, padT: 10, padB: 28, x0: 0, x1: 3, y0: 0, y1: 1.05 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Ring radius" options={RADII.map((v) => ({ value: v, label: `r = ${v} µm` }))} value={r} onChange={setR} />
        <Chips label="Carrier" options={CARRIERS} value={carrier} onChange={setCarrier} />
      </div>
      <svg viewBox="0 0 260 150" style={svgStyle(19)} role="img" aria-label={`Ring transmission against flux; one period is ${num(dB, 2)} millitesla.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 1]} xLabel="Φ / Φ0" yLabel="transmission" />
        <path d={path(ringTransmission, 0, 3, s.sx, s.sy, 240)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
      </svg>
      <p className="fig-dm-readout">
        <span>One period Φ0 = <b>{num(phi0 * 1e15, 4)} × 10⁻¹⁵ Wb</b></span>
        <span>Field step for one period: <b>{num(dB, 2)} mT</b></span>
      </p>
    </div>
  )
}
