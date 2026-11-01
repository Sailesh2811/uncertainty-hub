import { huffmanTree } from '../../../lib/info/shannon.js'

/**
 * The best yes or no question tree for a distribution, drawn top down.
 * Shared by Fig. ShTree and the lab. Each inner node is one question; each
 * leaf is a symbol with its probability. Leaves are spaced in the order the
 * tree visits them, and depth is the number of questions.
 */

const W = 300
const DY = 34

function layout(root) {
  const nodes = []
  const edges = []
  let leaf = 0
  let leaves = 0
  const count = (n) => (n.symbol != null ? 1 : count(n.yes) + count(n.no))
  leaves = count(root)
  const place = (n, depth) => {
    if (n.symbol != null) {
      const x = 20 + ((W - 40) * (leaf + 0.5)) / leaves
      leaf += 1
      nodes.push({ x, y: 18 + depth * DY, n })
      return x
    }
    const xa = place(n.yes, depth + 1)
    const xb = place(n.no, depth + 1)
    const x = (xa + xb) / 2
    const y = 18 + depth * DY
    edges.push({ x1: x, y1: y, x2: xa, y2: y + DY, label: 'yes' }, { x1: x, y1: y, x2: xb, y2: y + DY, label: 'no' })
    nodes.push({ x, y, n })
    return x
  }
  place(root, 0)
  const depth = Math.max(...nodes.map((d) => d.y))
  return { nodes, edges, height: depth + 34 }
}

export default function ShTreeDiagram({ probs, symbols }) {
  const root = huffmanTree(probs)
  if (!root) return null
  const { nodes, edges, height } = layout(root)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} style={{ maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Question tree. ${nodes.filter((d) => d.n.symbol != null).map((d) => `${symbols[d.n.symbol]} after ${Math.round((d.y - 18) / DY)} questions`).join(', ')}.`}>
      {edges.map((e, i) => (
        <g key={i}>
          <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="var(--border-strong)" />
          <text x={(e.x1 + e.x2) / 2 + (e.label === 'yes' ? -6 : 6)} y={(e.y1 + e.y2) / 2} fontSize="8" textAnchor={e.label === 'yes' ? 'end' : 'start'} fill="var(--text-muted)">{e.label}</text>
        </g>
      ))}
      {nodes.map((d, i) => (d.n.symbol != null ? (
        <g key={i}>
          <rect x={d.x - 17} y={d.y - 9} width="34" height="18" rx="3" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
          <text x={d.x} y={d.y + 3} fontSize="9" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{symbols[d.n.symbol]}</text>
          <text x={d.x} y={d.y + 20} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{d.n.p.toFixed(3)}</text>
        </g>
      ) : (
        <circle key={i} cx={d.x} cy={d.y} r="5" fill="var(--signal)" />
      )))}
    </svg>
  )
}
