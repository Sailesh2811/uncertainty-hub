import { useState } from 'react'
import { EXAMPLE, cuttingPlanes, polygon2D } from '../../../lib/optimisation/integer.js'
import { Chips } from './snShared.jsx'
import BbPlane from './BbPlane.jsx'
import { pt, num, cutText } from './bbShared.js'

/**
 * Fig. - Gomory cuts on the running example.
 *
 * Each cut is read off the optimal tableau, removes the current LP optimum,
 * and keeps every whole-number point. Choose how many cuts are in: the
 * shaded region shrinks, the dashed lines are the cuts, and the square is
 * the LP optimum of what is left. After the third cut it is (0, 5), a whole
 * number point, so the LP has solved the integer program.
 */

const CP = cuttingPlanes(EXAMPLE)
const OPTIONS = [0, 1, 2, 3].map((k) => ({ value: k, label: k === 1 ? '1 cut' : `${k} cuts` }))

export default function BbCuts() {
  const [k, setK] = useState(1)
  const cuts = CP.rounds.slice(0, k).map((r) => r.cut)
  const extra = cuts.map((c) => ({ a: c.a, op: '>=', b: c.b }))
  const round = CP.rounds[k]
  const region = polygon2D(EXAMPLE, extra)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Cuts added" options={OPTIONS} value={k} onChange={setK} />
      </div>
      <BbPlane region={k ? region : null} cuts={cuts.map((c) => ({ a: c.a, b: c.b }))}
        label={`After ${k} cuts the LP optimum is ${pt(round.x)} with value ${num(round.z)}.`}>
        {({ sx, sy }) => <rect x={sx(round.x[0]) - 3.5} y={sy(round.x[1]) - 3.5} width="7" height="7" fill="var(--ch-accent)" />}
      </BbPlane>
      <p className="fig-dm-readout">
        <span>LP optimum: <b>{pt(round.x)}</b></span>
        <span>LP value: <b>{num(round.z)}</b></span>
        <span>Whole numbers: <b>{round.integral ? 'yes' : 'no'}</b></span>
      </p>
      {k > 0 && (
        <p className="fig-dm-readout" style={{ marginTop: 0 }}>
          {cuts.map((c, i) => <span key={i}>Cut {i + 1}: <b>{cutText(c)}</b></span>)}
        </p>
      )}
    </div>
  )
}
