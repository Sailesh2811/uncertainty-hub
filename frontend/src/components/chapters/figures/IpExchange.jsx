import { useState } from 'react'
import { twoParticle } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import IpHeatMap from './IpHeatMap.jsx'

/**
 * Fig. - a labelled product state and its exchange.
 *
 * |ψ1(x1)ψ2(x2)|² on the (x1, x2) square: particle 1 in the ground state,
 * particle 2 in the first excited state. Swapping the labels (P12) mirrors
 * the map in the diagonal. The two marked points are (0.5, 0.25) and
 * (0.25, 0.5): the product gives them densities 4 and 0, so it says which
 * particle is where, a claim identical particles cannot support.
 */

const A = { x1: 0.5, x2: 0.25, label: 'A' }
const B = { x1: 0.25, x2: 0.5, label: 'B' }

export default function IpExchange() {
  const [swapped, setSwapped] = useState(false)
  const f = (x1, x2) => (swapped ? twoParticle(1, 2, 'dist', x2, x1) : twoParticle(1, 2, 'dist', x1, x2))
  const d = (p) => f(p.x1, p.x2) ** 2
  const fmt = (v) => (Math.abs(v) < 1e-9 ? '0' : v.toFixed(0))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Labels">
        <button type="button" className={`fig-dm-chip${!swapped ? ' is-on' : ''}`} aria-pressed={!swapped} onClick={() => setSwapped(false)}>ψ1(x1) ψ2(x2)</button>
        <button type="button" className={`fig-dm-chip${swapped ? ' is-on' : ''}`} aria-pressed={swapped} onClick={() => setSwapped(true)}>After P12</button>
      </div>
      <IpHeatMap density={(x1, x2) => f(x1, x2) ** 2} marks={[A, B]}
        label={`Probability map of a product state${swapped ? ' after exchange' : ''}. Density ${fmt(d(A))} at A and ${fmt(d(B))} at B.`} />
      <p className="fig-dm-readout">
        <span>|ψ|² at A (0.5, 0.25): <b>{fmt(d(A))}</b></span>
        <span>|ψ|² at B (0.25, 0.5): <b>{fmt(d(B))}</b></span>
      </p>
      <SettledReadout text={`${swapped ? 'After exchange' : 'Product state'}: density ${fmt(d(A))} at A, ${fmt(d(B))} at B.`} />
    </div>
  )
}
