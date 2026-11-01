import { useState } from 'react'
import { babai, closestByEnum, TARGET } from '../../../lib/pqc/lattice.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import LwPlane from './LwPlane.jsx'
import { BASES, BASIS_OPTIONS, plane, num, vec } from './lwShared.js'

/**
 * Fig. - Babai rounding with a good and a bad basis.
 *
 * The cross is a target point t. Babai writes t in the basis, rounds both
 * coefficients, and returns that lattice point (filled ring). The dashed ring
 * is the true closest point, found by search. With the good basis they agree
 * at the default target; with the bad basis the rounding lands far away.
 */

const p = plane()

export default function LwBabai() {
  const [which, setWhich] = useState('good')
  const [tx, setTx] = useState(TARGET[0])
  const [ty, setTy] = useState(TARGET[1])
  const B = BASES[which]
  const t = [tx, ty]
  const b = babai(B, t)
  const c = closestByEnum(B, t)
  const hit = b.p[0] === c.p[0] && b.p[1] === c.p[1]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Basis" options={BASIS_OPTIONS} value={which} onChange={setWhich} />
        <OsSlider label="Target x" value={tx} min={0} max={22} step={0.1} onChange={setTx} aria="Target x coordinate" show={(v) => num(v, 1)} />
        <OsSlider label="Target y" value={ty} min={0} max={18} step={0.1} onChange={setTy} aria="Target y coordinate" show={(v) => num(v, 1)} />
      </div>
      <LwPlane p={p} B={B} label={`Target ${vec(t, 1)}. Babai with the ${which} basis returns ${vec(b.p)} at distance ${num(b.distance)}; the closest point is ${vec(c.p)} at ${num(c.distance)}.`}>
        {(q) => (
          <g>
            <line x1={q.sx(t[0])} y1={q.sy(t[1])} x2={q.sx(b.p[0])} y2={q.sy(b.p[1])} stroke="var(--ch-accent)" strokeDasharray="3 2" />
            <circle cx={q.sx(c.p[0])} cy={q.sy(c.p[1])} r="6.5" fill="none" stroke="var(--text-secondary)" strokeDasharray="2 2" />
            <circle cx={q.sx(b.p[0])} cy={q.sy(b.p[1])} r="4.5" fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <path d={`M${q.sx(t[0]) - 4} ${q.sy(t[1]) - 4} l8 8 m-8 0 l8 -8`} stroke="var(--text-primary)" strokeWidth="1.6" />
            <text x={q.sx(t[0]) + 6} y={q.sy(t[1]) + 12} fontSize="9" fill="var(--text-primary)">t</text>
          </g>
        )}
      </LwPlane>
      <p className="fig-dm-readout">
        <span>t in the basis: <b>{vec(b.x, 3)}</b></span>
        <span>Rounded: <b>{vec(b.c)}</b>, point {vec(b.p)}</span>
        <span>Distance: <b>{num(b.distance)}</b></span>
        <span>Closest point: {vec(c.p)}, distance {num(c.distance)}</span>
        <span>{hit ? 'Babai found the closest point' : 'Babai missed the closest point'}</span>
      </p>
    </div>
  )
}
