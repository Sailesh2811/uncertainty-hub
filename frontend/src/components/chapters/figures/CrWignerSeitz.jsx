import { useState } from 'react'
import { lattice2D, latticePoints, wignerSeitz2D, polygonArea, cellArea } from '../../../lib/solid/crystal.js'
import CrPlane from './CrPlane.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { LATTICE_OPTIONS, LATTICE_DEFAULTS, fix } from './crShared.js'

/**
 * Fig. - building the Wigner-Seitz cell. Thin lines join the central point
 * to its neighbours; the perpendicular bisector of each line cuts the plane
 * in two, and the region on the centre's side of every cut is the cell.
 */

export default function CrWignerSeitz() {
  const [type, setType] = useState('hexagonal')
  const { a1, a2 } = lattice2D(type, LATTICE_DEFAULTS)
  const pts = latticePoints(a1, a2, 3.2).map((x) => x.p)
  const ws = wignerSeitz2D(a1, a2)
  const near = latticePoints(a1, a2, 2.2).map((x) => x.p).filter((p) => Math.hypot(...p) > 1e-9)

  return (
    <div className="fig-dm-panel">
      <Chips label="Lattice" options={LATTICE_OPTIONS} value={type} onChange={setType} />
      <CrPlane R={2.4} points={pts} polygons={[{ pts: ws, opacity: 0.25 }]}
        label={`Wigner-Seitz cell of the ${type} lattice: ${ws.length} sides, area ${fix(polygonArea(ws))}.`}>
        {(sx, sy) => near.map((p, i) => {
          // The bisector of the line from the origin to p: through p/2, along p rotated 90°.
          const m = [p[0] / 2, p[1] / 2]
          const t = [-p[1], p[0]]
          const L = 4 / Math.hypot(...t)
          return (
            <g key={i}>
              <line x1={sx(0)} y1={sy(0)} x2={sx(p[0])} y2={sy(p[1])} stroke="var(--border-strong)" strokeWidth="0.6" />
              <line x1={sx(m[0] - t[0] * L)} y1={sy(m[1] - t[1] * L)} x2={sx(m[0] + t[0] * L)} y2={sy(m[1] + t[1] * L)}
                stroke="var(--ch-accent)" strokeWidth="0.5" strokeDasharray="3 3" />
            </g>
          )
        })}
      </CrPlane>
      <p className="fig-dm-readout">
        <span>Sides: <b>{ws.length}</b></span>
        <span>Cell area: <b>{fix(polygonArea(ws))}</b></span>
        <span>Primitive cell area: <b>{fix(cellArea(a1, a2))}</b></span>
      </p>
      <SettledReadout text={`${type}: Wigner-Seitz cell with ${ws.length} sides and area ${fix(polygonArea(ws))}.`} />
    </div>
  )
}
