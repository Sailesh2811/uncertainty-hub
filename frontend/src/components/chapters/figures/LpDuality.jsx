import { useState } from 'react'
import { simplex, shadowPrices, dualOf, FACTORY } from '../../../lib/optimisation/linear.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the factory and its dual, solved side by side. The primal chooses
 * production; the dual prices each plant hour. Whatever the hours, the two
 * optima are equal (strong duality), and the dual's solution is the
 * primal's shadow prices: what one more hour of each plant is worth.
 */

export default function LpDuality() {
  const [b, setB] = useState([4, 12, 18])
  const lp = { ...FACTORY, b }
  const primal = simplex(lp)
  const dual = simplex(dualOf(lp), { method: 'twoPhase' })
  const y = shadowPrices(primal)
  const set = (i) => (v) => setB(b.map((x, k) => (k === i ? v : x)))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Plant 1 hours b1" value={b[0]} min={0} max={10} step={1} onChange={set(0)} aria="Plant 1 hours" />
        <OsSlider label="Plant 2 hours b2" value={b[1]} min={0} max={24} step={1} onChange={set(1)} aria="Plant 2 hours" />
        <OsSlider label="Plant 3 hours b3" value={b[2]} min={0} max={30} step={1} onChange={set(2)} aria="Plant 3 hours" />
      </div>
      <table className="fig-bell-table" aria-label="Primal and dual optima">
        <thead><tr><th scope="col" /><th scope="col">Primal: max 3x1 + 5x2</th><th scope="col">Dual: min b·y</th></tr></thead>
        <tbody>
          <tr><th scope="row">Optimum</th><td>Z = <b>{String(primal.z)}</b></td><td>W = <b>{String(dual.z)}</b></td></tr>
          <tr><th scope="row">Solution</th><td>x = ({primal.x.map(String).join(', ')})</td><td>y = ({dual.x.map(String).join(', ')})</td></tr>
          <tr><th scope="row">Shadow prices</th><td>({y.map(String).join(', ')})</td><td>read off as y</td></tr>
        </tbody>
      </table>
      <p className="fig-dm-readout">
        <span>Z equals W: <b>{primal.z.eq(dual.z) ? 'yes' : 'no'}</b></span>
      </p>
      <p className="fig-dm-note">At a degenerate optimum, such as b2 = 6 or 18, the dual can have more than one optimal y, and the shadow prices are one of them.</p>
      <SettledReadout text={`Hours ${b.join(', ')}: Z = ${primal.z}, W = ${dual.z}, shadow prices ${y.join(', ')}.`} />
    </div>
  )
}
