import { useMemo, useState } from 'react'
import { CIRCUITS, LESSON_MAPS, graphStats, routeLesson } from '../../../lib/quantum/routing.js'
import RouteBars from './RouteBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one circuit, four chips.
 *
 * Six-qubit GHZ, QFT and a seeded random circuit, each routed by SABRE with
 * its reverse-pass layout on four 27-qubit maps. The bars are CNOTs after
 * routing (each SWAP counted as three); the label gives the SWAPs. Fewer
 * neighbours per qubit means more SWAPs, except when the circuit's own pairs
 * already form a path the chip contains.
 */

const MAPS = [
  { id: 'line', label: 'Line' },
  { id: 'heavyhex', label: 'Heavy hex' },
  { id: 'grid', label: 'Square grid' },
  { id: 'all', label: 'All to all' },
]
const KINDS = [
  { id: 'ghz', label: 'GHZ 6' },
  { id: 'qft', label: 'QFT 6' },
  { id: 'random', label: 'Random 6' },
]

export default function RouteHeavyHex() {
  const [kind, setKind] = useState('qft')
  const rows = useMemo(() => MAPS.map((m) => {
    const map = LESSON_MAPS[m.id]()
    const r = routeLesson(CIRCUITS[kind](6), map)
    return { ...m, swaps: r.swaps, cx: r.twoQ, degree: graphStats(map).maxDegree }
  }), [kind])
  const top = Math.max(...rows.map((r) => r.cx))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Circuit">
        {KINDS.map((c) => (
          <button key={c.id} type="button" aria-pressed={kind === c.id} className={`fig-dm-chip${kind === c.id ? ' is-on' : ''}`}
            onClick={() => setKind(c.id)}>{c.label}</button>
        ))}
      </div>

      <RouteBars label="CNOTs after routing on each chip" max={top}
        rows={rows.map((r) => ({ key: `${r.label} (degree ${r.degree})`, value: r.cx, text: `${r.cx} CX, ${r.swaps} SW` }))} />

      <p className="fig-dm-readout">
        {rows.map((r) => <span key={r.id}>{r.label}: <b>{r.swaps}</b> SWAPs</span>)}
      </p>
      <SettledReadout text={`${KINDS.find((c) => c.id === kind).label}: ${rows.map((r) => `${r.label} ${r.swaps} SWAPs, ${r.cx} CNOTs`).join('; ')}.`} />
    </div>
  )
}
