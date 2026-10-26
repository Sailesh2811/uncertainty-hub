import { useMemo, useState } from 'react'
import { qftCircuit, heavyHexMap, allToAllMap, routeLesson, successEstimate, ILLUSTRATIVE } from '../../../lib/quantum/routing.js'
import RouteBars from './RouteBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - from gate counts to the chance a run has no error.
 *
 * The six-qubit QFT compiled four ways. For each, the estimate multiplies
 * (1 − e2) per two-qubit gate, (1 − e1) per one-qubit gate, and
 * exp(−n × depth × layer time / T) for decoherence while the run lasts. Move
 * e2 and T and watch the ranking of the four hold or change.
 */

const QFT = qftCircuit(6)
const PLANS = [
  { key: 'Heavy hex, greedy', map: heavyHexMap(), layout: 'trivial', router: 'greedy' },
  { key: 'Heavy hex, SABRE', map: heavyHexMap(), layout: 'trivial', router: 'sabre' },
  { key: 'Heavy hex, SABRE + layout', map: heavyHexMap(), layout: 'sabre', router: 'sabre' },
  { key: 'All to all', map: allToAllMap(27), layout: 'sabre', router: 'sabre' },
]

export default function RouteSuccess() {
  const [e2, setE2] = useState(0.5)
  const [T, setT] = useState(200)
  const routed = useMemo(() => PLANS.map((p) => ({ ...p, r: routeLesson(QFT, p.map, p) })), [])
  const rates = { ...ILLUSTRATIVE, e2: e2 / 100, coherenceUs: T }
  const rows = routed.map((p) => {
    const est = successEstimate(p.r, rates)
    return { key: p.key, value: est.total, text: est.total.toFixed(3), r: p.r, est }
  })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Two-qubit error e2</span>
          <input type="range" min="0.1" max="2" step="0.1" value={e2} onChange={(e) => setE2(Number(e.target.value))}
            aria-label="Two-qubit error e2 in percent" aria-valuetext={`${e2.toFixed(1)}%`} />
          <b>{e2.toFixed(1)}%</b>
        </label>
        <label className="fig-dm-slider">
          <span>Coherence T</span>
          <input type="range" min="50" max="500" step="50" value={T} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Coherence time T in microseconds" aria-valuetext={`${T} microseconds`} />
          <b>{T} µs</b>
        </label>
      </div>

      <RouteBars label="Estimated chance of no error" max={1} rows={rows} />

      <p className="fig-dm-readout">
        {rows.map((r) => <span key={r.key}>{r.key}: <b>{r.r.twoQ}</b> CX, depth <b>{r.r.depth}</b></span>)}
      </p>
      <p className="fig-dm-note" style={{ margin: 0 }}>
        e1 = 0.03% per one-qubit gate and 0.1 µs per layer, both illustrative.
      </p>
      <SettledReadout text={`e2 ${e2.toFixed(1)}%, T ${T} microseconds: ${rows.map((r) => `${r.key} ${r.text}`).join('; ')}.`} />
    </div>
  )
}
