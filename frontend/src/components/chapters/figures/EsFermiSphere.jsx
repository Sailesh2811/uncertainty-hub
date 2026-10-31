import { useState } from 'react'
import { METALS, fermiGas, filledGrid } from '../../../lib/solid/electrons.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'
import OsSlider from './OsSlider.jsx'

/**
 * Fig. - Filling the Fermi sea.
 *
 * Left: allowed wavevectors of a 2D box form a grid; electrons fill the
 * lowest-energy points first, two per point (spin up and down), so the
 * filled points make a disc of radius k_F. Right: the 3D numbers for three
 * metals, from lib/solid/electrons.js.
 */

const W = 200
const HALF = 7
const STEP = 12

export default function EsFermiSphere() {
  const [radius, setRadius] = useState(4)
  const [metal, setMetal] = useState('Cu')
  const pts = filledGrid(radius, HALF)
  const filled = pts.filter((p) => p.filled).length
  const g = fermiGas(METALS[metal].n)
  const c = W / 2

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Fermi radius" value={radius} min={1} max={6.5} step={0.5} onChange={setRadius}
          aria="Fermi radius in grid units" show={(v) => num(v, 1)} />
        <Chips label="Metal" options={Object.keys(METALS).map((k) => ({ value: k, label: METALS[k].name }))} value={metal} onChange={setMetal} />
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(14)} role="img"
        aria-label={`A disc of radius ${num(radius, 1)} grid steps holds ${filled} allowed wavevectors, so ${2 * filled} electrons.`}>
        <line x1={0} y1={c} x2={W} y2={c} stroke="var(--border)" />
        <line x1={c} y1={0} x2={c} y2={W} stroke="var(--border)" />
        <circle cx={c} cy={c} r={radius * STEP} fill="var(--ch-accent)" fillOpacity="0.1" stroke="var(--ch-accent)" />
        {pts.map((p) => (
          <circle key={`${p.i},${p.j}`} cx={c + p.i * STEP} cy={c - p.j * STEP} r={p.filled ? 2.6 : 1.4}
            fill={p.filled ? 'var(--ch-accent)' : 'var(--text-muted)'} />
        ))}
        <text x={W - 4} y={c - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">kx</text>
        <text x={c + 4} y={9} fontSize="8" fill="var(--text-muted)">ky</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Filled wavevectors: <b>{filled}</b>, electrons: <b>{2 * filled}</b></span>
      </p>
      <p className="fig-dm-readout">
        <span>{METALS[metal].name}: k<sub>F</sub> = <b>{num(g.kF * 1e-9, 1)}</b> per nm</span>
        <span>E<sub>F</sub> = <b>{num(g.EF, 2)}</b> eV</span>
        <span>v<sub>F</sub> = <b>{num(g.vF * 1e-6, 2)}</b> × 10⁶ m/s</span>
        <span>T<sub>F</sub> = <b>{whole(Math.round(g.TF / 100) * 100)}</b> K</span>
      </p>
    </div>
  )
}
