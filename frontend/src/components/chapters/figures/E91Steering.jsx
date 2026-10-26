import { useState } from 'react'
import { bobConditional, siftedError, noisyBell } from '../../../lib/quantum/e91.js'
import { blochOf } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what Alice's measurement leaves on Bob's side.
 *
 * Alice measures her half of v·Φ+ + (1 − v)·I/4 in Z or X and gets bit x.
 * Bob's conditional state, Tr_A[(P ⊗ I)ρ(P ⊗ I)]/p from e91.js, is drawn in
 * the x-z plane of the Bloch sphere. At v = 1 it is exactly the BB84 state
 * for (x, basis); at lower v it shrinks to length v, and Bob's error in the
 * same basis is (1 − v)/2.
 */

const R = 62
const C = 80
const NAMES = { Z0: '|0⟩', Z1: '|1⟩', X0: '|+⟩', X1: '|−⟩' }

export default function E91Steering() {
  const [basis, setBasis] = useState('X')
  const [x, setX] = useState(0)
  const [v, setV] = useState(1)
  const rho = noisyBell(v)
  const { p, rho: bob } = bobConditional(rho, basis === 'Z' ? 0 : 90, x)
  const b = blochOf(bob)
  const Q = siftedError(rho, basis === 'Z' ? 0 : 90)
  const len = Math.hypot(b.x, b.z)
  const tip = { x: C + R * b.x, y: C - R * b.z }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Alice's basis">
        {['Z', 'X'].map((k) => (
          <button key={k} type="button" className={`fig-dm-chip${basis === k ? ' is-on' : ''}`} aria-pressed={basis === k} onClick={() => setBasis(k)}>
            Alice measures {k}
          </button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Alice's result">
        {[0, 1].map((k) => (
          <button key={k} type="button" className={`fig-dm-chip${x === k ? ' is-on' : ''}`} aria-pressed={x === k} onClick={() => setX(k)}>
            Alice gets bit {k}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Visibility v</span>
          <input type="range" min="0" max="1" step="0.01" value={v} onChange={(e) => setV(Number(e.target.value))}
            aria-label="Visibility v" aria-valuetext={v.toFixed(2)} />
          <b>{v.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox="0 0 160 160" role="img" style={{ maxWidth: 220, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Bob's Bloch vector in the x-z plane has length ${len.toFixed(2)} and points at ${NAMES[basis + x]}.`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
        <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
        <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--border)" />
        <text x={C} y={C - R - 5} fontSize="9" textAnchor="middle" fill="var(--text-muted)">|0⟩</text>
        <text x={C} y={C + R + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">|1⟩</text>
        <text x={C + R + 4} y={C + 3} fontSize="9" fill="var(--text-muted)">|+⟩</text>
        <text x={C - R - 4} y={C + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">|−⟩</text>
        <line x1={C} y1={C} x2={tip.x} y2={tip.y} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={tip.x} cy={tip.y} r="4" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>P(Alice gets {x}) = <b>{p.toFixed(2)}</b></span>
        <span>Bob holds <b>{v === 1 ? NAMES[basis + x] : `${NAMES[basis + x]} shrunk to length ${len.toFixed(2)}`}</b></span>
        <span>Bob's error in basis {basis}: <b>{Q.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Alice measured ${basis} and got ${x}. Bob's state points at ${NAMES[basis + x]} with length ${len.toFixed(2)}, and his error in the same basis is ${Q.toFixed(3)}.`} />
    </div>
  )
}
