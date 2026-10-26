import { useMemo, useState } from 'react'
import { LESSON_MAPS, heavyHexMap, qftCircuit, routeLesson, layoutAfter } from '../../../lib/quantum/routing.js'
import RouteMapSvg from './RouteMapSvg.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three ways to route the six-qubit QFT.
 *
 * The greedy router from the trivial layout, SABRE from the trivial layout,
 * and SABRE from the layout its reverse pass finds, on a line and on the
 * 27-qubit heavy hex map. Step through the SWAPs to watch the logical qubits
 * move; the counts are for the whole circuit.
 */

const MAPS = { line: LESSON_MAPS.line(), heavyhex: heavyHexMap() }
const PLANS = [
  { id: 'greedy', label: 'Greedy', layout: 'trivial', router: 'greedy' },
  { id: 'sabre', label: 'SABRE', layout: 'trivial', router: 'sabre' },
  { id: 'sabre-layout', label: 'SABRE + reverse pass', layout: 'sabre', router: 'sabre' },
]
const QFT = qftCircuit(6)

export default function RouteRouters() {
  const [mapId, setMapId] = useState('line')
  const [planId, setPlanId] = useState('greedy')
  const [k, setK] = useState(0)
  const plan = PLANS.find((p) => p.id === planId)
  const map = MAPS[mapId]
  const routed = useMemo(() => routeLesson(QFT, map, plan), [map, plan])
  const step = Math.min(k, routed.steps.length)
  const l2p = layoutAfter(routed, step)
  const swap = step > 0 ? routed.steps[step - 1].swap : null

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Coupling map">
        {[['line', 'Line'], ['heavyhex', 'Heavy hex']].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={mapId === id} className={`fig-dm-chip${mapId === id ? ' is-on' : ''}`}
            onClick={() => { setMapId(id); setK(0) }}>{label}</button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Router">
        {PLANS.map((p) => (
          <button key={p.id} type="button" aria-pressed={planId === p.id} className={`fig-dm-chip${planId === p.id ? ' is-on' : ''}`}
            onClick={() => { setPlanId(p.id); setK(0) }}>{p.label}</button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>SWAP</span>
          <input type="range" min="0" max={routed.steps.length} step="1" value={step} onChange={(e) => setK(Number(e.target.value))}
            aria-label="SWAP shown" aria-valuetext={`${step} of ${routed.steps.length}`} />
          <b>{step}/{routed.steps.length}</b>
        </label>
      </div>

      <RouteMapSvg map={map} l2p={l2p} swap={swap} maxUnit={mapId === 'line' ? 56 : 44}
        label={`QFT on six qubits, ${plan.label} on ${mapId === 'line' ? 'a line' : 'heavy hex'}, after ${step} SWAPs.`} />

      <p className="fig-dm-readout">
        <span>Starts at <b>{routed.initialLayout.join(', ')}</b></span>
        <span>SWAPs <b>{routed.swaps}</b></span>
        <span>CNOTs <b>{routed.twoQ}</b></span>
        <span>Depth <b>{routed.depth}</b></span>
      </p>
      <SettledReadout text={`${plan.label} on ${mapId === 'line' ? 'a line' : 'heavy hex'}: ${routed.swaps} SWAPs, ${routed.twoQ} CNOTs, depth ${routed.depth}.`} />
    </div>
  )
}
