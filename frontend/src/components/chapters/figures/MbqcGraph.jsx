import { useState } from 'react'
import { linearEdges, gridEdges, ringEdges, starEdges, graphState, fidelity, fmt } from '../../../lib/quantum/mbqc.js'
import { seededRng } from '../../../lib/quantum/densityMatrix.js'
import MbqcGraphDiagram from './MbqcGraphDiagram.jsx'
import { gridPos, linePos } from './mbqcLayout.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a graph state is |+⟩ on every vertex and one CZ per edge.
 *
 * Pick a shape. The readout counts qubits and CZ gates (one per edge). The
 * shuffle button applies the same CZs in a new random order and prints the
 * overlap |⟨G|G'⟩|² with the state built in the listed order: always 1,
 * because CZ gates are diagonal and commute.
 */

const ringPos = [[1, 0], [2, 0], [2.5, 1], [1.5, 1.8], [0.5, 1]]
const starPos = [[1, 1], [0, 0], [2, 0], [2, 2], [0, 2]]

const SHAPES = [
  { id: 'line4', label: 'Line of 4', n: 4, edges: linearEdges(4), pos: linePos(4) },
  { id: 'line6', label: 'Line of 6', n: 6, edges: linearEdges(6), pos: linePos(6) },
  { id: 'grid', label: '2 × 3 grid', n: 6, edges: gridEdges(2, 3), pos: gridPos(2, 3) },
  { id: 'ring', label: 'Ring of 5', n: 5, edges: ringEdges(5), pos: ringPos },
  { id: 'star', label: 'Star of 5', n: 5, edges: starEdges(5), pos: starPos },
]

function shuffled(k, seed) {
  const rng = seededRng(seed)
  const a = Array.from({ length: k }, (_, i) => i)
  for (let i = k - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function MbqcGraph() {
  const [id, setId] = useState('grid')
  const [seed, setSeed] = useState(0)
  const shape = SHAPES.find((s) => s.id === id)
  const order = seed ? shuffled(shape.edges.length, seed) : shape.edges.map((_, i) => i)
  const overlap = fidelity(graphState(shape.n, shape.edges).amp, graphState(shape.n, shape.edges, {}, order).amp)
  const orderText = order.map((i) => `${shape.edges[i][0] + 1}-${shape.edges[i][1] + 1}`).join(', ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Graph shape">
        {SHAPES.map((s) => (
          <button key={s.id} type="button" aria-pressed={id === s.id} className={`fig-dm-chip${id === s.id ? ' is-on' : ''}`}
            onClick={() => { setId(s.id); setSeed(0) }}>
            {s.label}
          </button>
        ))}
      </div>

      <MbqcGraphDiagram pos={shape.pos} edges={shape.edges}
        label={`${shape.label}: ${shape.n} qubits and ${shape.edges.length} CZ bonds.`} />

      <div className="fig-dm-row">
        <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>Apply the CZs in another order</button>
      </div>
      <p className="fig-dm-note">CZ order: <b>{orderText}</b></p>
      <p className="fig-dm-readout">
        <span>Qubits: <b>{shape.n}</b></span>
        <span>CZ gates: <b>{shape.edges.length}</b></span>
        <span>Overlap with the listed order: <b>{fmt(overlap)}</b></span>
      </p>
      <SettledReadout text={`${shape.label}: ${shape.n} qubits, ${shape.edges.length} CZ gates, overlap ${fmt(overlap)}.`} />
    </div>
  )
}
