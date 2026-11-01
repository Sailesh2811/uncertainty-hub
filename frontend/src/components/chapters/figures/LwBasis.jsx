import { useState } from 'react'
import { det2, norm, orthogonality } from '../../../lib/pqc/lattice.js'
import { Chips } from './snShared.jsx'
import LwPlane from './LwPlane.jsx'
import { BASES, BASIS_OPTIONS, plane, num, vec } from './lwShared.js'

/**
 * Fig. - one lattice, two bases.
 *
 * The dots are the lattice: every integer combination of two basis vectors.
 * The good basis (6, 1), (1, 5) and the bad basis (20, 13), (27, 19) make
 * exactly the same dots. The shaded cell has the same area, 29, in both; the
 * difference is its shape, read off as the sine of the angle between the
 * vectors.
 */

const p = plane()

export default function LwBasis() {
  const [which, setWhich] = useState('good')
  const B = BASES[which]
  const o = orthogonality(B)
  const cell = [[0, 0], B[0], [B[0][0] + B[1][0], B[0][1] + B[1][1]], B[1]]
  const deg = (Math.asin(o) * 180) / Math.PI

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Basis" options={BASIS_OPTIONS} value={which} onChange={setWhich} />
      </div>
      <LwPlane p={p} B={B} label={`The lattice with the ${which} basis ${vec(B[0])} and ${vec(B[1])}. The cell has area ${Math.abs(det2(B))}.`}>
        {(q) => (
          <polygon points={cell.map(([x, y]) => `${q.sx(x)},${q.sy(y)}`).join(' ')}
            fill="var(--ch-accent)" fillOpacity="0.12" stroke="var(--ch-accent)" strokeOpacity="0.5" />
        )}
      </LwPlane>
      <p className="fig-dm-readout">
        <span>b₁ = <b>{vec(B[0])}</b>, length {num(norm(B[0]))}</span>
        <span>b₂ = <b>{vec(B[1])}</b>, length {num(norm(B[1]))}</span>
        <span>Cell area: <b>{Math.abs(det2(B))}</b></span>
        <span>Angle: <b>{num(deg, 1)}°</b> (sine {num(o, 3)})</span>
      </p>
    </div>
  )
}
