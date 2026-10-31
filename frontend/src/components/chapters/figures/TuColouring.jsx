import { useState } from 'react'
import { GRAPHS, colouringToSat, bruteForce, coloursOf } from '../../../lib/complexity/turing.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { whole } from './nlShared.js'

/**
 * Fig. - 3-colouring, rewritten as SAT and solved by brute force.
 *
 * The chips pick a graph. The reduction writes 3V variables and V + 3V + 3E
 * clauses; brute force tries assignments in order and the first one that
 * satisfies every clause is read back as colours 1, 2 and 3 on the
 * vertices. The triangle needs 85 tries out of 512, the kite 675 out of
 * 4,096; the complete graph on four vertices has no colouring, so all 4,096
 * fail.
 */

const POS = {
  3: [[70, 20], [120, 100], [20, 100]],
  4: [[30, 25], [110, 25], [110, 105], [30, 105]],
}
const FILL = ['var(--ch-accent, var(--accent))', 'var(--text-secondary)', 'var(--surface-muted)']
const INK = ['var(--on-accent)', 'var(--surface)', 'var(--text-primary)']

export default function TuColouring() {
  const [key, setKey] = useState('triangle')
  const g = GRAPHS[key]
  const { cnf, variables } = colouringToSat(g.vertices, g.edges)
  const b = bruteForce(cnf, variables)
  const col = b.found ? coloursOf(b.found, g.vertices) : null
  const pos = POS[g.vertices]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Graph" options={Object.entries(GRAPHS).map(([k, v]) => ({ value: k, label: v.name }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox="0 0 140 125" style={svgStyle(12)} role="img"
        aria-label={col ? `${g.name}: coloured ${col.map((c) => c + 1).join(', ')} after ${b.tried} tries.` : `${g.name}: no colouring in ${b.total} tries.`}>
        {g.edges.map(([u, v]) => (
          <line key={`${u}${v}`} x1={pos[u][0]} y1={pos[u][1]} x2={pos[v][0]} y2={pos[v][1]} stroke="var(--border-strong)" strokeWidth="1.4" />
        ))}
        {pos.map(([x, y], v) => (
          <g key={v}>
            <circle cx={x} cy={y} r="11" fill={col ? FILL[col[v]] : 'var(--surface)'} stroke="var(--text-primary)" strokeWidth="1" />
            <text x={x} y={y + 4} fontSize="10" textAnchor="middle" fill={col ? INK[col[v]] : 'var(--text-primary)'}>{col ? col[v] + 1 : '?'}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Variables: <b>{variables}</b></span>
        <span>Clauses: <b>{cnf.length}</b></span>
        <span>Tried: <b>{whole(b.tried)} of {whole(b.total)}</b></span>
        <span>Colourings: <b>{b.count}</b></span>
      </p>
    </div>
  )
}
