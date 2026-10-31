import { useState } from 'react'
import { knapsackProblem, branchAndBound } from '../../../lib/optimisation/integer.js'
import { Chips } from './snShared.jsx'
import BbTreeDiagram from './BbTreeDiagram.jsx'
import { STATUS } from './bbShared.js'

/**
 * Fig. - the same knapsack, searched in two orders.
 *
 * Six items, capacity 14. Depth-first with the down branch first leaves out
 * item 5 at the root and works through that whole half of the tree before
 * it looks at the other half, where the optimum is. Best-first always opens
 * the node with the highest bound, and finishes in 5 nodes.
 */

const RUNS = {
  depth: branchAndBound(knapsackProblem(), { order: 'depth' }),
  best: branchAndBound(knapsackProblem(), { order: 'best' }),
}
const ORDERS = [{ value: 'depth', label: 'Depth-first' }, { value: 'best', label: 'Best-first' }]

export default function BbOrder() {
  const [order, setOrder] = useState('depth')
  const run = RUNS[order]
  const at = run.nodes.findIndex((n) => n.status === 'integer' && n.z === run.best.z) + 1
  const counts = Object.keys(STATUS).map((s) => [s, run.nodes.filter((n) => n.status === s).length]).filter(([, c]) => c)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Node order" options={ORDERS} value={order} onChange={setOrder} />
      </div>
      <BbTreeDiagram nodes={run.nodes} values={false} edgeLabels={false} rem={order === 'depth' ? 24 : 12}
        label={`${order === 'depth' ? 'Depth-first' : 'Best-first'} search of the knapsack: ${run.count} nodes.`} />
      <p className="fig-dm-readout">
        <span>Nodes solved: <b>{run.count}</b></span>
        <span>Optimum 27 found at node: <b>{at}</b></span>
        {counts.map(([s, c]) => <span key={s}>{STATUS[s].label}: <b>{c}</b></span>)}
      </p>
    </div>
  )
}
