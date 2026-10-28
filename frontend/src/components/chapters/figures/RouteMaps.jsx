import { useMemo, useState } from 'react'
import { LESSON_MAPS, graphStats, shortestPath, swapCost } from '../../../lib/quantum/routing.js'
import RouteMapSvg from './RouteMapSvg.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - five coupling maps of 27 qubits.
 *
 * A coupling map is a graph: a circle per physical qubit, a line per pair
 * that can run a two-qubit gate directly. Pick a map and read its largest
 * degree (most neighbours of any qubit) and its diameter (the longest
 * shortest path). Tap two qubits to see the path between them and the
 * SWAPs a CNOT between them would need.
 */

const MAPS = [
  { id: 'line', label: 'Line' },
  { id: 'ring', label: 'Ring' },
  { id: 'grid', label: 'Square grid' },
  { id: 'heavyhex', label: 'Heavy hex' },
  { id: 'all', label: 'All to all' },
]

export default function RouteMaps() {
  const [kind, setKind] = useState('heavyhex')
  const [picked, setPicked] = useState([0, 26])
  const map = useMemo(() => LESSON_MAPS[kind](), [kind])
  const stats = useMemo(() => graphStats(map), [map])
  const path = picked.length === 2 ? shortestPath(map, picked[0], picked[1]) : null
  const d = path ? path.length - 1 : null
  const cost = d !== null ? swapCost(d) : null

  const pick = (p) => setPicked((prev) => (prev.length >= 2 ? [p] : prev[0] === p ? [] : [...prev, p]))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Coupling map">
        {MAPS.map((m) => (
          <button key={m.id} type="button" aria-pressed={kind === m.id} className={`fig-dm-chip${kind === m.id ? ' is-on' : ''}`}
            onClick={() => setKind(m.id)}>{m.label}</button>
        ))}
      </div>

      <RouteMapSvg map={map} path={path} picked={picked} onPick={pick} maxUnit={kind === 'heavyhex' ? 44 : 40}
        label={`${map.name}. Largest degree ${stats.maxDegree}, diameter ${stats.diameter}.`} />

      <p className="fig-dm-readout">
        <span>Largest degree <b>{stats.maxDegree}</b></span>
        <span>Mean degree <b>{stats.meanDegree.toFixed(2)}</b></span>
        <span>Diameter <b>{stats.diameter}</b></span>
        {d !== null
          ? <span>Qubits {picked[0]} and {picked[1]}: distance <b>{d}</b>, <b>{cost.swaps}</b> SWAPs</span>
          : <span>Tap two qubits</span>}
      </p>
      <SettledReadout text={`${map.name}: largest degree ${stats.maxDegree}, diameter ${stats.diameter}.${d !== null ? ` Qubits ${picked[0]} and ${picked[1]} are ${d} apart, ${cost.swaps} SWAPs.` : ''}`} />
    </div>
  )
}
