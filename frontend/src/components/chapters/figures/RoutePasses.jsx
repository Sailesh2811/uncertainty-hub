import { useMemo, useState } from 'react'
import { qaoaTriangle, lineMap, transpile } from '../../../lib/quantum/routing.js'
import RouteBars from './RouteBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one circuit through the passes.
 *
 * A QAOA layer on a triangle (H on each qubit, a ZZ rotation on each of the
 * three pairs, an X rotation on each qubit) compiled for a line of three:
 * unroll to {rz, sx, x, cx}, trivial layout, greedy routing, then the
 * peephole passes. Pick a stage to read its gate list; the bars give the
 * gate count after each stage.
 */

const fmtAngle = (t) => `${t < 0 ? '−' : ''}${Math.abs(t).toFixed(2)}`
const show = (g) => `${g.name}${g.theta !== undefined ? `(${fmtAngle(g.theta)})` : ''} ${g.qubits.join(',')}`

export default function RoutePasses() {
  const result = useMemo(() => transpile(qaoaTriangle(), lineMap(3), { layout: 'trivial', router: 'greedy' }), [])
  const [i, setI] = useState(2)
  const stage = result.stages[i]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Stage">
        {result.stages.map((s, k) => (
          <button key={s.stage} type="button" aria-pressed={i === k} className={`fig-dm-chip${i === k ? ' is-on' : ''}`}
            onClick={() => setI(k)}>{k + 1}. {s.stage}</button>
        ))}
      </div>

      <RouteBars label="Gates after each stage" max={42}
        rows={result.stages.map((s, k) => ({ key: `${k + 1}. ${s.stage}`, value: s.total, muted: k !== i, text: `${s.total} (${s.twoQ} CX)` }))} />

      <p className="fig-dm-readout">
        <span>{stage.stage}: <b>{stage.total}</b> gates</span>
        <span>two-qubit <b>{stage.twoQ}</b></span>
        <span>depth <b>{stage.depth}</b></span>
      </p>
      <p className="font-mono" style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6, wordSpacing: 2 }}>
        {stage.gates.map(show).join(' · ')}
      </p>
      <SettledReadout text={`${stage.stage}: ${stage.total} gates, ${stage.twoQ} two-qubit, depth ${stage.depth}.`} />
    </div>
  )
}
