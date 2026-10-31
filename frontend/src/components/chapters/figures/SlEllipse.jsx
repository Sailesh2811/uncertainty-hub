import { useState } from 'react'
import { coherentMean, rFromDb, squeezedVarAt, thermalQuadVar, VACUUM_VAR } from '../../../lib/sensing/lightStates.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - quadrature noise in the (x, p) plane.
 *
 * The dashed circle is the vacuum: one standard deviation √½ in every
 * direction. Each state is drawn as its centre (⟨x⟩, ⟨p⟩) and an ellipse
 * whose half-widths are the standard deviations along its two axes. A
 * coherent state is the vacuum circle moved out to √2 |α|; thermal light is
 * a bigger circle at the origin; a squeezed vacuum is an ellipse, thinner
 * than the vacuum along one axis and wider along the other, with the same
 * area. The squeeze angle θ turns the ellipse.
 */

const W = 300
const H = 170
const C = 85
const S = 26 // pixels per unit of x
const KINDS = [
  { value: 'vacuum', label: 'Vacuum' },
  { value: 'coherent', label: 'Coherent, |α| = 1' },
  { value: 'thermal', label: 'Thermal, n̄ = 1' },
  { value: 'squeezed', label: 'Squeezed' },
]

export default function SlEllipse() {
  const [kind, setKind] = useState('squeezed')
  const [db, setDb] = useState(6)
  const [deg, setDeg] = useState(0)
  const theta = (deg * Math.PI) / 180
  let centre = { x: 0, p: 0 }
  let a = Math.sqrt(VACUUM_VAR)
  let b = a
  let rot = 0
  if (kind === 'coherent') centre = coherentMean(1, 0)
  if (kind === 'thermal') {
    a = Math.sqrt(thermalQuadVar(1))
    b = a
  }
  if (kind === 'squeezed') {
    const r = rFromDb(db)
    a = Math.sqrt(squeezedVarAt(r, 0, 0))
    b = Math.sqrt(squeezedVarAt(r, 0, Math.PI / 2))
    rot = deg
  }
  const varX = kind === 'squeezed' ? squeezedVarAt(rFromDb(db), theta, 0) : a * a
  const varP = kind === 'squeezed' ? squeezedVarAt(rFromDb(db), theta, Math.PI / 2) : b * b
  const cx = C + centre.x * S
  const cy = C - centre.p * S

  return (
    <div className="fig-dm-panel">
      <Chips label="State" options={KINDS} value={kind} onChange={setKind} />
      {kind === 'squeezed' && (
        <div className="fig-dm-controls">
          <OsSlider label="Squeezing" value={db} min={0} max={12} step={1} onChange={setDb} aria="Squeezing in decibels" show={(v) => `${v} dB`} />
          <OsSlider label="θ" value={deg} min={0} max={180} step={15} onChange={setDeg} aria="Squeeze angle theta in degrees" show={(v) => `${v}°`} />
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`Noise ellipse of the ${kind} state: variance of x ${fmt(varX, 3)}, variance of p ${fmt(varP, 3)}, against the vacuum's 0.5.`}>
        <line x1={C - 80} y1={C} x2={C + 80} y2={C} stroke="var(--border-strong)" />
        <line x1={C} y1={C - 80} x2={C} y2={C + 80} stroke="var(--border-strong)" />
        <text x={C + 80} y={C + 11} fontSize="8" textAnchor="end" fill="var(--text-secondary)">x</text>
        <text x={C + 4} y={C - 72} fontSize="8" fill="var(--text-secondary)">p</text>
        <circle cx={C} cy={C} r={Math.sqrt(VACUUM_VAR) * S} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />
        <ellipse cx={cx} cy={cy} rx={a * S} ry={b * S} transform={`rotate(${-rot} ${cx} ${cy})`}
          fill="var(--signal)" opacity="0.3" stroke="var(--signal)" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r="2" fill="var(--signal)" />

        <text x={185} y={30} fontSize="8.5" fill="var(--text-secondary)">dashed: vacuum, Var = 0.5</text>
        <text x={185} y={50} fontSize="8.5" fill="var(--text-primary)">Var(x) = {fmt(varX, 3)}</text>
        <text x={185} y={66} fontSize="8.5" fill="var(--text-primary)">Var(p) = {fmt(varP, 3)}</text>
        <text x={185} y={82} fontSize="8.5" fill="var(--text-primary)">product = {fmt(a * a * b * b, 3)}</text>
      </svg>
      <SettledReadout text={`${kind}: variance of x ${fmt(varX, 3)}, variance of p ${fmt(varP, 3)}.`} />
    </div>
  )
}
