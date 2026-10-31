import { useState } from 'react'
import { vortexLattice, vortexDensity, vortexSpacing } from '../../../lib/materials/superconductivity.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'
import { SUP_FIELDS } from './supShared.js'

/**
 * Fig. - Vortices in a field.
 *
 * A square of type II film 10 µm on a side. Each dot is a vortex carrying one
 * flux quantum, on a triangular lattice whose spacing √(2Φ0/(√3 B)) is set by
 * the field alone.
 */

const SIZE = 180
const L = 10e-6

export default function SupVortex() {
  const [B, setB] = useState(1e-3)
  const pts = vortexLattice(B, L)
  const r = B >= 10e-3 ? 1.6 : 3
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Field" options={SUP_FIELDS.map(([v, l]) => ({ value: v, label: l }))} value={B} onChange={setB} />
      </div>
      <svg viewBox={`0 0 ${SIZE + 20} ${SIZE + 20}`} style={svgStyle(14)} role="img"
        aria-label={`${pts.length} vortices in a 10 micrometre square.`}>
        <rect x={10} y={10} width={SIZE} height={SIZE} fill="var(--surface-soft)" stroke="var(--text-secondary)" />
        {pts.map(([x, y]) => <circle key={`${x}-${y}`} cx={10 + x * SIZE} cy={10 + y * SIZE} r={r} fill="var(--ch-accent, var(--accent))" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Vortices drawn: <b>{pts.length}</b></span>
        <span>Density: <b>{num(vortexDensity(B) * 1e-12, B < 1e-4 ? 4 : 3)}</b> per µm²</span>
        <span>Spacing: <b>{num(vortexSpacing(B) * 1e6, 2)}</b> µm</span>
      </p>
    </div>
  )
}
