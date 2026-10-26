import { useState } from 'react'
import { distancesForEveryItem, summedBound, queryLowerBound } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - every marked item at once, N = 16.
 *
 * Sixteen real Grover runs, one per marked item, each compared with the run
 * that has nothing marked. One bar per item is the distance after T queries.
 * The readout adds them and sets the sum against 2T√N = 8T, and against
 * 16 × (2/3 − 1/16) = 9.667, the total that finding every item with
 * probability 2/3 would need.
 */

const N = 16
const NEED = N * (2 / 3 - 1 / N)
const W = 300
const H = 140
const P = 24

export default function LbSum() {
  const [T, setT] = useState(1)
  const ds = distancesForEveryItem(N, T)
  const sum = ds.reduce((a, b) => a + b, 0)
  const bound = summedBound(N, T)
  const bw = (W - 2 * P) / N
  const sy = (v) => H - P - (H - 2 * P) * (v / 2)
  const verdict = bound >= NEED ? 'The bound now allows success 2/3.' : 'Too few queries: the bound forbids success 2/3.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Queries T</span>
          <input type="range" min="0" max="4" step="1" value={T} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Queries T" aria-valuetext={`${T}`} />
          <b>{T}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`N 16, T ${T}: each distance is ${ds[0].toFixed(3)}, the sum ${sum.toFixed(3)}, the bound ${bound}.`}>
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={sy(2)} x2={W - P} y2={sy(2)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - P} y={sy(2) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">2</text>
        <line x1={P} y1={sy(2 * T / Math.sqrt(N))} x2={W - P} y2={sy(2 * T / Math.sqrt(N))} stroke="var(--ch-accent)" strokeDasharray="2 2" />
        {ds.map((d, x) => (
          <rect key={x} x={P + x * bw + 2} y={sy(d)} width={bw - 4} height={Math.max(0, H - P - sy(d))} fill="var(--signal)" />
        ))}
        {[0, 5, 10, 15].map((x) => (
          <text key={x} x={P + (x + 0.5) * bw} y={H - P + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{x}</text>
        ))}
        <text x={W / 2} y={H - 2} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">marked item w</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Σ<sub>w</sub> ‖ψ<sub>T</sub> − ψ<sub>T</sub><sup>w</sup>‖ = <b>{sum.toFixed(3)}</b></span>
        <span>2T√N = <b>{bound}</b></span>
        <span>needed <b>{NEED.toFixed(3)}</b></span>
      </p>
      <p className="fig-dm-note">{verdict} Bound on T: <b>{queryLowerBound(N).toFixed(3)}</b>.</p>
      <SettledReadout text={`T ${T}: summed distance ${sum.toFixed(3)}, bound ${bound}, needed ${NEED.toFixed(3)}. ${verdict}`} />
    </div>
  )
}
