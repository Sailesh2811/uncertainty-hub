import { useState } from 'react'
import { dSpacing2D } from '../../../lib/solid/crystal.js'
import CrPlane from './CrPlane.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { fix } from './crShared.js'

/**
 * Fig. - a family of lattice lines, the 2D version of Miller planes, on a
 * square lattice of spacing a = 1. The (hk) lines cut the a1 axis at 1/h
 * and the a2 axis at 1/k; together they pass through every lattice point,
 * a distance d = a/√(h² + k²) apart.
 */

const FAMILIES = [
  { value: '10', label: '(10)', h: 1, k: 0 },
  { value: '11', label: '(11)', h: 1, k: 1 },
  { value: '21', label: '(21)', h: 2, k: 1 },
  { value: '12', label: '(12)', h: 1, k: 2 },
]

export default function CrMiller() {
  const [key, setKey] = useState('11')
  const f = FAMILIES.find((x) => x.value === key)
  const pts = []
  for (let i = -3; i <= 3; i += 1) for (let j = -3; j <= 3; j += 1) pts.push([i, j])
  const d = dSpacing2D(1, f.h, f.k)
  // Lines h x + k y = m for integer m.
  const lines = []
  for (let m = -8; m <= 8; m += 1) lines.push(m)

  return (
    <div className="fig-dm-panel">
      <Chips label="Line family" options={FAMILIES} value={key} onChange={setKey} />
      <CrPlane R={2.6} points={pts} label={`The ${f.label} lines of a square lattice, spaced ${fix(d, 3)} apart.`}>
        {(sx, sy) => lines.map((m) => {
          // Two points on h x + k y = m, far apart.
          const n = Math.hypot(f.h, f.k)
          const p0 = [(m * f.h) / (n * n), (m * f.k) / (n * n)]
          const t = [-f.k / n, f.h / n]
          return (
            <line key={m} x1={sx(p0[0] - 6 * t[0])} y1={sy(p0[1] - 6 * t[1])} x2={sx(p0[0] + 6 * t[0])} y2={sy(p0[1] + 6 * t[1])}
              stroke={m === 1 ? 'var(--signal)' : 'var(--ch-accent)'} strokeWidth={m === 1 ? 1.8 : 0.9} />
          )
        })}
      </CrPlane>
      <p className="fig-dm-readout">
        <span>Cuts the axes at: <b>{f.h ? `1/${f.h}` : 'never'} and {f.k ? `1/${f.k}` : 'never'}</b></span>
        <span>Spacing d: <b>{fix(d, 3)}a</b></span>
      </p>
      <SettledReadout text={`${f.label} lines, spacing ${fix(d, 3)} a.`} />
    </div>
  )
}
