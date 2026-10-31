import { useState } from 'react'
import { EXAMPLE, XY, branchAndBound, polygon2D, boundRows } from '../../../lib/optimisation/integer.js'
import OsSlider from './OsSlider.jsx'
import BbTreeDiagram from './BbTreeDiagram.jsx'
import BbPlane from './BbPlane.jsx'
import { STATUS, pt, num } from './bbShared.js'

/**
 * Fig. - branch and bound on the running example, one node at a time.
 *
 * Depth-first, down branch first. The slider sets how many nodes have been
 * solved. Left: the tree so far, each box holding its LP value. Right: the
 * region of the node just solved, which is the original polygon cut down by
 * every branch on the way to it, with its LP point.
 */

const BB = branchAndBound(EXAMPLE, { order: 'depth', names: XY })

export default function BbTree() {
  const [k, setK] = useState(BB.count)
  const node = BB.nodes[k - 1]
  const region = polygon2D(EXAMPLE, boundRows(node.bounds))
  const found = BB.nodes.slice(0, k).filter((n) => n.status === 'integer')
  const incumbent = found.length ? found[found.length - 1] : null

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Nodes solved" value={k} min={1} max={BB.count} step={1} onChange={setK} aria="Nodes solved" show={(v) => `${v} of ${BB.count}`} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))', gap: 12, alignItems: 'center' }}>
        <BbTreeDiagram nodes={BB.nodes} shown={k} rem={20} label={`The branch-and-bound tree after ${k} of ${BB.count} nodes.`} />
        <BbPlane region={region} rem={16} label={`The region of the node ${node.branch}: ${region.length >= 3 ? 'shaded' : 'empty'}.`}>
          {({ sx, sy }) => (node.x
            ? <rect x={sx(node.x[0]) - 3.5} y={sy(node.x[1]) - 3.5} width="7" height="7" fill="var(--ch-accent)" />
            : null)}
        </BbPlane>
      </div>
      <p className="fig-dm-readout">
        <span>Node: <b>{node.branch === 'root' ? 'root' : node.bounds.map((b) => `${XY[b.j]} ${b.op === '<=' ? '≤' : '≥'} ${b.k}`).join(', ')}</b></span>
        <span>LP point: <b>{node.x ? pt(node.x) : 'none'}</b></span>
        <span>LP value: <b>{node.z === null ? 'none' : num(node.z, 2)}</b></span>
        <span>Status: <b>{STATUS[node.status].label}</b></span>
        <span>Best so far: <b>{incumbent ? `${pt(incumbent.x)}, z = ${incumbent.z}` : 'none'}</b></span>
      </p>
    </div>
  )
}
