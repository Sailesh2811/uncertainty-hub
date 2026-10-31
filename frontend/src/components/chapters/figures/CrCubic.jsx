import { useState } from 'react'
import { BASES, CUBIC, STRUCTURE_NAMES } from '../../../lib/solid/crystal.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { STRUCTURE_OPTIONS, fix } from './crShared.js'

/**
 * Fig. - the conventional cubic cells, drawn in a tilted view. Every atom
 * inside or on the cube is drawn; corner atoms are shared by 8 cells and
 * face atoms by 2, which is why the counts in the readout are smaller than
 * the number of dots. For diamond the bonds to each atom's 4 nearest
 * neighbours are drawn.
 */

const W = 200
const H = 190

// A tilted view: x to the right and down, y to the left and down, z up.
const proj = ([x, y, z]) => [100 + (x - y) * 70, 120 + (x + y) * 30 - z * 92]

function atomsInCube(structure) {
  const out = []
  const seen = new Set()
  for (const b of BASES[structure]) {
    for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
      const p = [b[0] + i, b[1] + j, b[2] + k]
      if (p.some((c) => c > 1 + 1e-9)) continue
      const key = p.map((c) => c.toFixed(3)).join(',')
      if (!seen.has(key)) { seen.add(key); out.push(p) }
    }
  }
  return out
}

const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
const EDGES = CORNERS.flatMap((p, i) => CORNERS.slice(i + 1).filter((q) => p.reduce((s, c, k) => s + Math.abs(c - q[k]), 0) === 1).map((q) => [p, q]))

export default function CrCubic() {
  const [s, setS] = useState('fcc')
  const atoms = atomsInCube(s)
  const info = CUBIC[s]
  const bonds = []
  if (s === 'diamond') {
    for (let i = 0; i < atoms.length; i += 1) {
      for (let j = i + 1; j < atoms.length; j += 1) {
        const d = Math.hypot(...atoms[i].map((c, k) => c - atoms[j][k]))
        if (Math.abs(d - info.nn) < 1e-6) bonds.push([atoms[i], atoms[j]])
      }
    }
  }
  // Far atoms first, so near ones paint over them.
  const order = [...atoms].sort((p, q) => (p[0] + p[1] - p[2]) - (q[0] + q[1] - q[2]))

  return (
    <div className="fig-dm-panel">
      <Chips label="Structure" options={STRUCTURE_OPTIONS} value={s} onChange={setS} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img"
        aria-label={`${STRUCTURE_NAMES[s]} conventional cell: ${atoms.length} atoms drawn, ${info.atoms} belong to the cell.`}>
        {EDGES.map(([p, q], i) => {
          const [x1, y1] = proj(p)
          const [x2, y2] = proj(q)
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border-strong)" />
        })}
        {bonds.map(([p, q], i) => {
          const [x1, y1] = proj(p)
          const [x2, y2] = proj(q)
          return <line key={`b${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-secondary)" strokeWidth="2" />
        })}
        {order.map((p, i) => {
          const [x, y] = proj(p)
          const inside = p.every((c) => c > 1e-9 && c < 1 - 1e-9)
          return <circle key={i} cx={x} cy={y} r={inside ? 6 : 5} fill={inside ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Atoms drawn: <b>{atoms.length}</b></span>
        <span>Atoms per cell: <b>{info.atoms}</b></span>
        <span>Nearest neighbours: <b>{info.coordination}</b></span>
        <span>Neighbour distance: <b>{fix(info.nn, 3)}a</b></span>
        <span>Packing fraction: <b>{fix(info.packing, 3)}</b></span>
      </p>
      <SettledReadout text={`${STRUCTURE_NAMES[s]}: ${info.atoms} atoms per cell, ${info.coordination} nearest neighbours, packing ${fix(info.packing, 3)}.`} />
    </div>
  )
}
