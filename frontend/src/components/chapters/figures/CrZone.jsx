import { useState } from 'react'
import { lattice2DReport, latticePoints } from '../../../lib/solid/crystal.js'
import CrPlane from './CrPlane.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { LATTICE_OPTIONS, LATTICE_DEFAULTS, fix } from './crShared.js'

/**
 * Fig. - a lattice and its reciprocal lattice side by side. Left: real
 * space, with the Wigner-Seitz cell. Right: k-space, with the reciprocal
 * vectors b1 and b2 and the first Brillouin zone, the Wigner-Seitz cell of
 * the reciprocal lattice. A long direction in real space is a short one in
 * k-space, and the two cell areas multiply to (2π)².
 */

export default function CrZone() {
  const [type, setType] = useState('square')
  const r = lattice2DReport(type, LATTICE_DEFAULTS)
  const real = latticePoints(r.a1, r.a2, 3.2).map((x) => x.p)
  const recip = latticePoints(r.b1, r.b2, 19).map((x) => x.p)

  return (
    <div className="fig-dm-panel">
      <Chips label="Lattice" options={LATTICE_OPTIONS} value={type} onChange={setType} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(9rem, 1fr))', gap: 8 }}>
        <CrPlane R={2.4} rem={11} title="Real space" points={real} polygons={[{ pts: r.ws }]}
          vectors={[{ to: r.a1, label: 'a1' }, { to: r.a2, label: 'a2' }]}
          label={`Real lattice with its Wigner-Seitz cell of area ${fix(r.wsArea)}.`} />
        <CrPlane R={14} rem={11} title="k-space" points={recip.map((p) => [...p, 2.6, 'var(--signal)'])} polygons={[{ pts: r.bz }]}
          vectors={[{ to: r.b1, label: 'b1' }, { to: r.b2, label: 'b2' }]}
          label={`Reciprocal lattice with the first Brillouin zone of area ${fix(r.bzArea)}.`} />
      </div>
      <p className="fig-dm-readout">
        <span>Cell area: <b>{fix(r.area, 3)}</b></span>
        <span>Zone area: <b>{fix(r.bzArea)}</b></span>
        <span>Product: <b>{fix(r.area * r.bzArea)}</b> = (2π)²</span>
        <span>Zone sides: <b>{r.bzSides}</b></span>
      </p>
      <SettledReadout text={`${type}: cell area ${fix(r.area, 3)}, Brillouin zone area ${fix(r.bzArea)}, ${r.bzSides} sides.`} />
    </div>
  )
}
