import { useState } from 'react'
import { vertices, FACTORY } from '../../../lib/optimisation/linear.js'
import LpPlot from './LpPlot.jsx'
import SettledReadout from './SettledReadout.jsx'
import { rowText } from './lpShared.js'

/**
 * Fig. - the factory's feasible region, one plant at a time. Each
 * constraint removes a half-plane; what is left is the set of production
 * plans every plant can make. Turn the plants on and off.
 */

const PLANTS = ['Plant 1', 'Plant 2', 'Plant 3']

export default function LpRegion() {
  const [on, setOn] = useState([true, true, true])
  const shown = { ...FACTORY, A: FACTORY.A.filter((_, i) => on[i]), b: FACTORY.b.filter((_, i) => on[i]), rel: FACTORY.rel.filter((_, i) => on[i]) }
  const corners = vertices(shown)
  // Plant 3 caps both products at once; without it, plant 1 caps x1 and plant 2 caps x2.
  const bounded = on[2] || (on[0] && on[1])
  const toggle = (i) => setOn(on.map((v, k) => (k === i ? !v : v)))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Plants">
        {PLANTS.map((p, i) => (
          <button key={p} type="button" className={`fig-dm-chip${on[i] ? ' is-on' : ''}`} aria-pressed={on[i]} onClick={() => toggle(i)}>
            {p}: {rowText(FACTORY.A[i], '<=', FACTORY.b[i])}
          </button>
        ))}
      </div>
      <LpPlot lp={FACTORY} box={[7, 10]} show={on} label={`The feasible region with ${on.filter(Boolean).length} of 3 plant limits.`} />
      <p className="fig-dm-readout">
        <span>Limits on: <b>{on.filter(Boolean).length} of 3</b></span>
        <span>Corner points: <b>{corners.length}</b></span>
        <span>Region: <b>{bounded ? 'closed' : 'open to the edge of the window'}</b></span>
      </p>
      <SettledReadout text={`${on.filter(Boolean).length} plant limits on, ${corners.length} corner points.`} />
    </div>
  )
}
