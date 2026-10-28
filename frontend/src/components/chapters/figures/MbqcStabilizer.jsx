import { useState } from 'react'
import { gridEdges, graphState, expectPauli, stabilizerOf, stabilizerLabel, neighbours, fmt } from '../../../lib/quantum/mbqc.js'
import MbqcGraphDiagram from './MbqcGraphDiagram.jsx'
import { gridPos } from './mbqcLayout.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - each vertex a of a graph state carries a stabilizer
 * K_a = X_a Π_{b ∈ N(a)} Z_b.
 *
 * Pick a vertex of the 2 × 3 cluster. The drawing marks X on it and Z on its
 * neighbours. The readout is ⟨G|K_a|G⟩, computed on the six-qubit state:
 * 1 for every vertex, while X_a alone averages to 0.
 */

const EDGES = gridEdges(2, 3)
const POS = gridPos(2, 3)
const G = graphState(6, EDGES)

export default function MbqcStabilizer() {
  const [a, setA] = useState(1)
  const nb = neighbours(EDGES, a)
  const k = expectPauli(G, stabilizerOf(EDGES, a))
  const xOnly = expectPauli(G, { [a]: 'X' })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Vertex a">
        <span className="fig-dm-note" style={{ alignSelf: 'center' }}>Vertex a</span>
        {POS.map((_, v) => (
          <button key={v} type="button" aria-pressed={a === v} className={`fig-dm-chip${a === v ? ' is-on' : ''}`} onClick={() => setA(v)}>
            {v + 1}
          </button>
        ))}
      </div>

      <MbqcGraphDiagram pos={POS} edges={EDGES}
        kind={(v) => (v === a ? 'picked' : 'plain')}
        tag={(v) => (v === a ? 'X' : nb.includes(v) ? 'Z' : null)}
        label={`The 2 by 3 cluster with X on vertex ${a + 1} and Z on its neighbours ${nb.map((b) => b + 1).join(', ')}.`} />

      <p className="fig-dm-readout">
        <span>K{a + 1} = <b>{stabilizerLabel(EDGES, a)}</b></span>
        <span>⟨G|K{a + 1}|G⟩: <b>{fmt(k)}</b></span>
        <span>⟨G|X{a + 1}|G⟩ alone: <b>{fmt(xOnly)}</b></span>
      </p>
      <SettledReadout text={`K${a + 1} is ${stabilizerLabel(EDGES, a)}, with expectation ${fmt(k)}. X on vertex ${a + 1} alone has expectation ${fmt(xOnly)}.`} />
    </div>
  )
}
