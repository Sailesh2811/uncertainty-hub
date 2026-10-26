import { useState } from 'react'
import { gridEdges, carveMany, fmt } from '../../../lib/quantum/mbqc.js'
import { seededRng } from '../../../lib/quantum/densityMatrix.js'
import MbqcGraphDiagram from './MbqcGraphDiagram.jsx'
import { gridPos, edgeKey } from './mbqcLayout.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a Z measurement deletes a vertex, so a pattern is carved out of a
 * larger cluster.
 *
 * Toggle vertices of a 3 × 3 cluster to measure them in Z (outcomes drawn
 * from a seeded generator). The removed vertices and their bonds turn faint.
 * After a Z correction on each neighbour of a vertex that gave outcome 1,
 * what is left is exactly the graph state of the remaining graph: the
 * fidelity readout is computed on the nine-qubit state.
 */

const EDGES = gridEdges(3, 3)
const POS = gridPos(3, 3)
const L_SHAPE = [1, 2, 4, 5]

export default function MbqcCarve() {
  const [removed, setRemoved] = useState([])
  const [seed, setSeed] = useState(1)
  const r = carveMany(9, EDGES, removed, seededRng(seed))
  const dim = new Set(EDGES.filter(([u, v]) => removed.includes(u) || removed.includes(v)).map(([u, v]) => edgeKey(u, v)))
  const toggle = (v) => setRemoved((rs) => (rs.includes(v) ? rs.filter((x) => x !== v) : [...rs, v].sort((a, b) => a - b)))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Measure in Z">
        <span className="fig-dm-note" style={{ alignSelf: 'center' }}>Measure in Z</span>
        {POS.map((_, v) => (
          <button key={v} type="button" aria-pressed={removed.includes(v)} className={`fig-dm-chip${removed.includes(v) ? ' is-on' : ''}`} onClick={() => toggle(v)}>{v + 1}</button>
        ))}
      </div>
      <div className="fig-dm-row">
        <button type="button" className="fig-dm-chip" onClick={() => setRemoved(L_SHAPE)}>Carve an L-shaped wire</button>
        <button type="button" className="fig-dm-chip" onClick={() => setRemoved([])}>Restore</button>
        <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New outcomes</button>
      </div>

      <MbqcGraphDiagram pos={POS} edges={EDGES} dim={dim}
        kind={(v) => (removed.includes(v) ? 'removed' : 'plain')}
        tag={(v) => (removed.includes(v) ? `Z:${r.outcomes[v]}` : null)}
        maxWidth={260}
        label={`A 3 by 3 cluster with ${removed.length} vertices measured in Z; ${r.qubits.length} qubits and ${r.edges.length} bonds remain.`} />

      <p className="fig-dm-readout">
        <span>Qubits left: <b>{r.qubits.length}</b></span>
        <span>Bonds left: <b>{r.edges.length}</b></span>
        <span>Fidelity with the smaller graph state: <b>{fmt(r.fidelity)}</b></span>
      </p>
      <SettledReadout text={`${r.qubits.length} qubits and ${r.edges.length} bonds remain, fidelity ${fmt(r.fidelity)} with the graph state of what is left.`} />
    </div>
  )
}
