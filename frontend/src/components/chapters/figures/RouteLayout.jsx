import { useMemo, useState } from 'react'
import { lineMap, routeGreedy, distances } from '../../../lib/quantum/routing.js'
import RouteMapSvg from './RouteMapSvg.jsx'
import RouteBars from './RouteBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the same four CNOTs from two starting layouts.
 *
 * The circuit is CNOT(q0, q2), CNOT(q2, q4), CNOT(q4, q1), CNOT(q1, q3) on a
 * line of five. Its pairs form a path q0, q2, q4, q1, q3, so a layout that
 * lays that path along the line needs no SWAP at all, while the trivial
 * layout (qk on physical k) needs seven with the greedy router.
 */

const line = lineMap(5)
const D = distances(line)
const CIRCUIT = { n: 5, gates: [[0, 2], [2, 4], [4, 1], [1, 3]].map((q) => ({ name: 'cx', qubits: q })) }
const LAYOUTS = [
  { id: 'trivial', label: 'Trivial: qk on k', l2p: [0, 1, 2, 3, 4] },
  { id: 'path', label: 'Along the path', l2p: [0, 3, 1, 4, 2] },
]

export default function RouteLayout() {
  const [id, setId] = useState('trivial')
  const layout = LAYOUTS.find((l) => l.id === id)
  const routed = useMemo(() => routeGreedy(CIRCUIT, line, layout.l2p), [layout])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Initial layout">
        {LAYOUTS.map((l) => (
          <button key={l.id} type="button" aria-pressed={id === l.id} className={`fig-dm-chip${id === l.id ? ' is-on' : ''}`}
            onClick={() => setId(l.id)}>{l.label}</button>
        ))}
      </div>

      <RouteMapSvg map={line} l2p={layout.l2p} maxUnit={64}
        label={`Line of five with layout ${layout.l2p.map((p, l) => `q${l} on ${p}`).join(', ')}.`} />

      <RouteBars label="Distance of each CNOT at the start" max={4} rows={CIRCUIT.gates.map((g) => {
        const dist = D[layout.l2p[g.qubits[0]]][layout.l2p[g.qubits[1]]]
        return { key: `CNOT(q${g.qubits[0]}, q${g.qubits[1]})`, value: dist, text: dist === 1 ? 'adjacent' : `${dist} apart` }
      })} />

      <p className="fig-dm-readout">
        <span>Distances at the start, before any SWAP</span>
        <span>SWAPs the greedy router adds: <b>{routed.swaps}</b></span>
      </p>
      <SettledReadout text={`${layout.label}: the greedy router adds ${routed.swaps} SWAPs.`} />
    </div>
  )
}
