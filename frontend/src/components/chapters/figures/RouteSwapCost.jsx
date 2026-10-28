import { useMemo, useState } from 'react'
import { lineMap, routeGreedy, swapCost, layoutAfter } from '../../../lib/quantum/routing.js'
import RouteMapSvg from './RouteMapSvg.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the cost of one distant CNOT on a line.
 *
 * q0 sits on physical qubit 0 and q1 on physical qubit d. The router SWAPs
 * q0 one step at a time until the two are neighbours: d − 1 SWAPs, each
 * three CNOTs, then the CNOT itself. Step through the SWAPs and read the
 * CNOT count and the chance that no two-qubit gate fails at 0.5% each.
 */

const E2 = 0.005
const line = lineMap(8)

export default function RouteSwapCost() {
  const [d, setD] = useState(5)
  const [k, setK] = useState(0)
  const routed = useMemo(() => routeGreedy({ n: 2, gates: [{ name: 'cx', qubits: [0, 1] }] }, line, [0, d]), [d])
  const cost = swapCost(d)
  const step = Math.min(k, routed.steps.length)
  const l2p = layoutAfter(routed, step)
  const current = step > 0 ? routed.steps[step - 1].swap : null
  const p = (1 - E2) ** cost.cnots

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Distance d</span>
          <input type="range" min="1" max="7" step="1" value={d} onChange={(e) => { setD(Number(e.target.value)); setK(0) }}
            aria-label="Distance d" aria-valuetext={String(d)} />
          <b>{d}</b>
        </label>
        <label className="fig-dm-slider">
          <span>SWAPs done</span>
          <input type="range" min="0" max={Math.max(0, d - 1)} step="1" value={step} onChange={(e) => setK(Number(e.target.value))}
            aria-label="SWAPs done" aria-valuetext={String(step)} disabled={d === 1} />
          <b>{step}</b>
        </label>
      </div>

      <RouteMapSvg map={line} l2p={l2p} swap={current} maxUnit={56}
        label={`A line of 8. q0 on physical ${l2p[0]}, q1 on physical ${l2p[1]}.`} />

      <p className="fig-dm-readout">
        <span>SWAPs d − 1 = <b>{cost.swaps}</b></span>
        <span>CNOTs 3(d − 1) + 1 = <b>{cost.cnots}</b></span>
        <span>No two-qubit error, at 0.5% each: <b>{p.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Distance ${d}: ${cost.swaps} SWAPs, ${cost.cnots} CNOTs, chance of no two-qubit error ${p.toFixed(3)}.`} />
    </div>
  )
}
