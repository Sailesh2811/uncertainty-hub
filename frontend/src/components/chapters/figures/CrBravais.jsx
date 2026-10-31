import { useState } from 'react'
import { BRAVAIS_2D, lattice2D, latticePoints, cellArea, length } from '../../../lib/solid/crystal.js'
import CrPlane from './CrPlane.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { LATTICE_OPTIONS, LATTICE_DEFAULTS, angleBetween, fix } from './crShared.js'

/**
 * Fig. - the five Bravais lattices of the plane. Dots are lattice points;
 * the shaded parallelogram is the primitive cell spanned by a1 and a2. For
 * the centred rectangular lattice the dashed rectangle is the conventional
 * cell, twice the area, chosen because it shows the right angles.
 */

export default function CrBravais() {
  const [type, setType] = useState('centred')
  const { a1, a2, conventional } = lattice2D(type, LATTICE_DEFAULTS)
  const pts = latticePoints(a1, a2, 4).map((x) => x.p)
  const cell = [[0, 0], a1, [a1[0] + a2[0], a1[1] + a2[1]], a2]
  const polygons = [{ pts: cell }]
  if (conventional) {
    const [c1, c2] = conventional
    polygons.push({ pts: [[0, 0], c1, [c1[0] + c2[0], c1[1] + c2[1]], c2], fill: 'none', stroke: 'var(--text-secondary)', dash: '4 3' })
  }
  const info = BRAVAIS_2D.find((b) => b.key === type)
  const ang = angleBetween(a1, a2)

  return (
    <div className="fig-dm-panel">
      <Chips label="Lattice" options={LATTICE_OPTIONS} value={type} onChange={setType} />
      <CrPlane R={2.6} points={pts} polygons={polygons}
        vectors={[{ to: a1, label: 'a1' }, { to: a2, label: 'a2' }]}
        label={`${info.name} lattice. Primitive cell of area ${fix(cellArea(a1, a2))}.`} />
      <p className="fig-dm-readout">
        <span>Rule: <b>{info.rule}</b></span>
        <span>|a1|, |a2|: <b>{fix(length(a1))}, {fix(length(a2))}</b></span>
        <span>Angle: <b>{fix(ang, 1)}°</b></span>
        <span>Primitive cell area: <b>{fix(cellArea(a1, a2))}</b></span>
      </p>
      <SettledReadout text={`${info.name}: primitive cell area ${fix(cellArea(a1, a2))}, angle ${fix(ang, 1)} degrees.`} />
    </div>
  )
}
