import { useState } from 'react'
import { A_CC, A_LAT, cellArea, latticeVectors, bondVectors, points } from '../../../lib/materials/twoD.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The honeycomb and its zone.
 *
 * Real space: the A sites (filled) and B sites (open) of graphene, the
 * primitive vectors a1 and a2, the cell they span, and the three bonds from
 * each A atom. Reciprocal space: the hexagonal Brillouin zone with Γ at the
 * centre, K and K′ on alternate corners, M at an edge midpoint, and the path
 * Γ to K to M to Γ that the band figures follow.
 */

const VIEWS = [{ value: 'real', label: 'Real space' }, { value: 'zone', label: 'Brillouin zone' }]
const W = 260
const H = 200

function RealSpace() {
  const { a1, a2 } = latticeVectors()
  const bonds = bondVectors()
  const sc = 52 // px per nm
  const cx = W / 2 - 20
  const cy = H / 2 + 10
  const X = (x) => cx + sc * x
  const Y = (y) => cy - sc * y
  const sites = []
  for (let i = -5; i <= 5; i += 1) {
    for (let j = -5; j <= 5; j += 1) {
      const x = i * a1[0] + j * a2[0]
      const y = i * a1[1] + j * a2[1]
      if (Math.abs(X(x) - W / 2) < W / 2 + 10 && Math.abs(Y(y) - H / 2) < H / 2 + 10) sites.push([x, y])
    }
  }
  const lines = []
  sites.forEach(([x, y]) => bonds.forEach(([dx, dy]) => lines.push([x, y, x + dx, y + dy])))
  const cell = `M${X(0)} ${Y(0)}L${X(a1[0])} ${Y(a1[1])}L${X(a1[0] + a2[0])} ${Y(a1[1] + a2[1])}L${X(a2[0])} ${Y(a2[1])}Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img" aria-label="Graphene's honeycomb lattice with its two sublattices, primitive vectors and unit cell.">
      <defs><clipPath id="td-lat-clip"><rect x="2" y="2" width={W - 4} height={H - 4} /></clipPath></defs>
      <g clipPath="url(#td-lat-clip)">
        {lines.map(([x1, y1, x2, y2], k) => (
          <line key={k} x1={X(x1)} y1={Y(y1)} x2={X(x2)} y2={Y(y2)} stroke="var(--border-strong)" strokeWidth="1" />
        ))}
        <path d={cell} fill="var(--ch-accent, var(--accent))" fillOpacity="0.12" stroke="var(--ch-accent, var(--accent))" strokeDasharray="3 2" />
        {sites.map(([x, y], k) => (
          <g key={k}>
            <circle cx={X(x)} cy={Y(y)} r="3.4" fill="var(--ch-accent, var(--accent))" />
            <circle cx={X(x + bonds[0][0])} cy={Y(y + bonds[0][1])} r="3.4" fill="var(--surface)" stroke="var(--text-primary)" strokeWidth="1.2" />
          </g>
        ))}
      </g>
      <line x1={X(0)} y1={Y(0)} x2={X(a1[0])} y2={Y(a1[1])} stroke="var(--text-primary)" strokeWidth="1.6" />
      <line x1={X(0)} y1={Y(0)} x2={X(a2[0])} y2={Y(a2[1])} stroke="var(--text-primary)" strokeWidth="1.6" />
      <text x={X(a1[0]) + 3} y={Y(a1[1]) + 12} fontSize="9" fill="var(--text-primary)">a1</text>
      <text x={X(a2[0]) - 14} y={Y(a2[1]) - 3} fontSize="9" fill="var(--text-primary)">a2</text>
      <rect x="4" y={H - 28} width="58" height="25" fill="var(--surface)" fillOpacity="0.9" />
      <text x="8" y={H - 17} fontSize="8" fill="var(--text-secondary)">● A sites</text>
      <text x="8" y={H - 7} fontSize="8" fill="var(--text-secondary)">○ B sites</text>
    </svg>
  )
}

function Zone() {
  const P = points()
  const sc = 4.2 // px per (1/nm)
  const X = (x) => W / 2 + sc * x
  const Y = (y) => H / 2 - sc * y
  const r = P.K[0]
  const corners = [0, 1, 2, 3, 4, 5].map((k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)])
  const hex = corners.map(([x, y], k) => `${k ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('') + 'Z'
  const route = `M${X(0)} ${Y(0)}L${X(P.K[0])} ${Y(0)}L${X(P.M[0])} ${Y(P.M[1])}Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img" aria-label="The hexagonal Brillouin zone of graphene with the points gamma, K, K prime and M, and the path from gamma to K to M and back.">
      <path d={hex} fill="var(--ch-accent, var(--accent))" fillOpacity="0.08" stroke="var(--border-strong)" />
      <path d={route} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
      {corners.map(([x, y], k) => (
        <g key={k}>
          <circle cx={X(x)} cy={Y(y)} r="3.5" fill={k % 2 === 0 ? 'var(--text-primary)' : 'var(--surface)'} stroke="var(--text-primary)" />
          <text x={X(x) + (x > 1 ? 6 : x < -1 ? -16 : -4)} y={Y(y) + (y > 1 ? -6 : y < -1 ? 13 : 4)} fontSize="9" fill="var(--text-primary)">{k % 2 === 0 ? 'K' : 'K′'}</text>
        </g>
      ))}
      <circle cx={X(0)} cy={Y(0)} r="3" fill="var(--text-primary)" />
      <text x={X(0) - 12} y={Y(0) + 4} fontSize="9" fill="var(--text-primary)">Γ</text>
      <circle cx={X(P.M[0])} cy={Y(P.M[1])} r="3" fill="var(--text-primary)" />
      <text x={X(P.M[0]) + 5} y={Y(P.M[1]) + 3} fontSize="9" fill="var(--text-primary)">M</text>
    </svg>
  )
}

export default function TdLattice() {
  const [view, setView] = useState('real')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="View" options={VIEWS} value={view} onChange={setView} />
      </div>
      {view === 'real' ? <RealSpace /> : <Zone />}
      <p className="fig-dm-readout">
        {view === 'real' ? (
          <>
            <span>Bond: <b>{num(A_CC, 3)} nm</b></span>
            <span>Lattice constant, √3 × bond: <b>{num(A_LAT, 3)} nm</b></span>
            <span>Cell area: <b>{num(cellArea(), 4)} nm²</b>, two atoms</span>
          </>
        ) : (
          <>
            <span>Γ to K: <b>{num(points().K[0], 2)} per nm</b></span>
            <span>Γ to M: <b>{num(Math.hypot(...points().M), 2)} per nm</b></span>
          </>
        )}
      </p>
    </div>
  )
}
