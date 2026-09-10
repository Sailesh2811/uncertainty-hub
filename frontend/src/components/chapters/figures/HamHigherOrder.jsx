import { useMemo, useState } from 'react'
import { errorAt, gateCount1, gateCount2 } from './hamiltonianSim.js'

/**
 * Fig. — two product formulas, matched two ways.
 *
 * At the same step count, the second-order formula
 * (e^{-iXt/2m} e^{-iZt/m} e^{-iXt/2m})^m is far more accurate than the first
 * order one, and it is not free: it needs three exponentials per step rather
 * than two. The honest comparison is therefore not "same m", it is "same gate
 * budget", and the toggle below switches between the two so the reader sees
 * which one the vendor is actually claiming.
 */

const STEPS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32]

export default function HamHigherOrder() {
  const [matchGates, setMatchGates] = useState(false)

  const rows = useMemo(() => STEPS.map((m1) => {
    const e1 = errorAt(m1, 1)
    const depth1 = gateCount1(m1)
    // Same-gate-budget comparison: pick the largest m2 whose second-order
    // depth does not exceed depth1.
    const m2 = matchGates ? Math.max(1, Math.floor(depth1 / 3)) : m1
    const e2 = errorAt(m2, 2)
    return { m1, m2, e1, e2, depth1, depth2: gateCount2(m2) }
  }), [matchGates])

  return (
    <div className="fig12-panel">
      <div className="fig12-chips" role="group" aria-label="How the two formulas are matched">
        <button type="button" className={`fig12-chip${!matchGates ? ' is-active' : ''}`} onClick={() => setMatchGates(false)}>Same step count</button>
        <button type="button" className={`fig12-chip${matchGates ? ' is-active' : ''}`} onClick={() => setMatchGates(true)}>Same gate budget</button>
      </div>

      <table className="fig12-table">
        <thead>
          <tr>
            <th>Steps (1st order)</th>
            <th>1st order error</th>
            <th>2nd order error</th>
            <th>Gates, 1st / 2nd</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.m1}>
              <th scope="row">{r.m1}</th>
              <td>{r.e1.toExponential(2)}</td>
              <td className={r.e2 < r.e1 ? 'is-key' : 'is-neg'}>{r.e2.toExponential(2)}</td>
              <td>{r.depth1} / {r.depth2}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-note">
        Same step count is flattering to second order and is not the honest
        comparison: it hides that each of its steps costs half again as many
        gates. Same gate budget answers the question that matters on
        hardware, how much accuracy a fixed circuit depth actually buys, and
        second order still wins there, by less than the first table suggests
        and definitely not for free.
      </p>
    </div>
  )
}
