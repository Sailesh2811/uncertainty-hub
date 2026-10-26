/**
 * The drawing shared by the cluster-state figures and the ClusterStateLab: a
 * graph of qubits (circles) joined by CZ bonds (lines). Not a figure on its
 * own.
 *
 * `pos` gives each vertex a cell [col, row] on a grid. `kind(v)` picks a
 * style: 'plain', 'input', 'output', 'next', 'measured', 'removed' or
 * 'picked'. `tag(v)` is a short label drawn above the circle (a Pauli letter,
 * an outcome). `dim` is a set of edge keys "u-v" drawn faint.
 */

import { edgeKey } from './mbqcLayout.js'

const STEP = 56
const PAD = 30
const R = 15

const FILL = {
  plain: 'var(--surface-soft)',
  input: 'var(--ch-accent)',
  output: 'var(--surface-soft)',
  next: 'var(--surface-soft)',
  measured: 'var(--surface-muted)',
  removed: 'var(--surface-muted)',
  picked: 'var(--ch-accent)',
}

const ON_FILL = new Set(['input', 'picked'])


export default function MbqcGraphDiagram({ pos, edges, kind = () => 'plain', tag = () => null, dim = new Set(), label, maxWidth = 360 }) {
  const cols = Math.max(...pos.map((p) => p[0])) + 1
  const rows = Math.max(...pos.map((p) => p[1])) + 1
  const W = 2 * PAD + (cols - 1) * STEP
  const H = 2 * PAD + (rows - 1) * STEP + 8
  const at = (v) => [PAD + pos[v][0] * STEP, PAD + 8 + pos[v][1] * STEP]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}
      style={{ display: 'block', width: '100%', maxWidth: Math.min(maxWidth, W * 1.6), margin: '0 auto' }}>
      {edges.map(([u, v]) => {
        const [x1, y1] = at(u)
        const [x2, y2] = at(v)
        const faint = dim.has(edgeKey(u, v))
        return (
          <line key={edgeKey(u, v)} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={faint ? 'var(--border)' : 'var(--text-secondary)'} strokeWidth={faint ? 1 : 2}
            strokeDasharray={faint ? '3 3' : undefined} />
        )
      })}
      {pos.map((_, v) => {
        const [x, y] = at(v)
        const k = kind(v)
        const t = tag(v)
        return (
          <g key={v}>
            <circle cx={x} cy={y} r={R} fill={FILL[k] ?? FILL.plain}
              stroke={k === 'next' || k === 'output' ? 'var(--signal)' : k === 'removed' ? 'var(--border)' : 'var(--ch-accent)'}
              strokeWidth={k === 'next' || k === 'output' ? 2.5 : 1.5}
              strokeDasharray={k === 'removed' ? '3 3' : undefined} />
            <text x={x} y={y + 4} fontSize="11" textAnchor="middle"
              fill={ON_FILL.has(k) ? 'var(--on-accent)' : k === 'removed' || k === 'measured' ? 'var(--text-muted)' : 'var(--text-primary)'}>
              {v + 1}
            </text>
            {t && (
              <text x={x} y={y - R - 5} fontSize="10" textAnchor="middle" fill="var(--signal)" fontFamily="var(--font-mono)">{t}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
