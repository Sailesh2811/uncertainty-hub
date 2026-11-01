import { useState } from 'react'
import { occupation, OCC_NAMES } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the mean occupation of one state against u = (E − μ)/kT.
 *
 * Bose-Einstein 1/(eᵘ − 1) rises without limit as u → 0; Fermi-Dirac
 * 1/(eᵘ + 1) never passes 1; Maxwell-Boltzmann e⁻ᵘ sits between them. For
 * u of a few, all three agree: particles are then rarely close enough in
 * energy for their kind to matter.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 4, y0: 0, y1: 2 })
const LAWS = [
  { law: 'be', stroke: 'var(--ch-accent)', dash: undefined },
  { law: 'fd', stroke: 'var(--text-primary)', dash: '5 3' },
  { law: 'mb', stroke: 'var(--text-muted)', dash: '2 3' },
]

export default function IpOccupation() {
  const [u, setU] = useState(1)
  const vals = LAWS.map(({ law }) => occupation(u, law))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>u</span>
          <input type="range" min="0.1" max="4" step="0.1" value={u} onChange={(e) => setU(Number(e.target.value))}
            aria-label="u, the energy above mu in units of kT" aria-valuetext={u.toFixed(1)} />
          <b>{u.toFixed(1)}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Occupation against u. At u = ${u.toFixed(1)}: ${LAWS.map(({ law }, i) => `${OCC_NAMES[law]} ${vals[i].toFixed(3)}`).join(', ')}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4]} yTicks={[0, 1, 2]} xLabel="u = (E − μ)/kT" yLabel="mean number" />
        {LAWS.map(({ law, stroke, dash }) => (
          <path key={law} d={path((x) => occupation(x, law), 0.05, 4, s.sx, s.sy, 160, 0, 2)} fill="none" stroke={stroke} strokeWidth="2" strokeDasharray={dash} />
        ))}
        <line x1={s.sx(u)} y1={s.top} x2={s.sx(u)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="2 2" />
        <text x={s.sx(0.6)} y={s.sy(1.75)} fontSize="8" fill="var(--ch-accent)">Bose-Einstein</text>
        <text x={s.sx(2.3)} y={s.sy(0.45)} fontSize="8" fill="var(--text-secondary)">Fermi-Dirac and Maxwell-Boltzmann</text>
      </svg>
      <p className="fig-dm-readout">
        {LAWS.map(({ law }, i) => <span key={law}>{OCC_NAMES[law]}: <b>{vals[i].toFixed(3)}</b></span>)}
      </p>
      <SettledReadout text={`u ${u.toFixed(1)}: ${LAWS.map(({ law }, i) => `${OCC_NAMES[law]} ${vals[i].toFixed(3)}`).join(', ')}.`} />
    </div>
  )
}
