import { useState } from 'react'
import { swapOutcomes, BELL_ORDER } from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - entanglement swapping, one outcome at a time.
 *
 * Qubits 1 and 2 share Φ+, so do qubits 3 and 4. A Bell measurement on 2 and
 * 3 has four outcomes. Pick one: the figure shows its probability, the Bell
 * state it leaves on 1 and 4, the correction on qubit 4, and the fidelity
 * with Φ+ after the correction. Every number is computed from the four-qubit
 * state vector by lib/quantum/repeaterMath.js::swapOutcomes.
 */

const OUT = swapOutcomes()
const W = 320
const H = 150
const X = [40, 120, 200, 280]
const Y = 92

export default function RepSwapOutcomes() {
  const [k, setK] = useState(null)
  const o = k === null ? null : OUT[k]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Bell measurement outcome on qubits 2 and 3">
        {BELL_ORDER.map((b, i) => (
          <button key={b} type="button" aria-pressed={k === i} className={`fig-dm-chip${k === i ? ' is-on' : ''}`} onClick={() => setK(i)}>
            {b}
          </button>
        ))}
        <button type="button" aria-pressed={k === null} className={`fig-dm-chip${k === null ? ' is-on' : ''}`} onClick={() => setK(null)}>
          Before
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={o ? `Outcome ${o.outcome}: qubits 1 and 4 are left in ${o.leftAs}; correction ${o.correction} on qubit 4.` : 'Two Φ+ pairs: qubits 1 and 2, and qubits 3 and 4.'}>
        {o === null ? (
          <>
            <path d={`M${X[0]},${Y} Q${(X[0] + X[1]) / 2},${Y - 50} ${X[1]},${Y}`} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <path d={`M${X[2]},${Y} Q${(X[2] + X[3]) / 2},${Y - 50} ${X[3]},${Y}`} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <text x={(X[0] + X[1]) / 2} y={Y - 32} fontSize="11" textAnchor="middle" fill="var(--text-secondary)">Φ+</text>
            <text x={(X[2] + X[3]) / 2} y={Y - 32} fontSize="11" textAnchor="middle" fill="var(--text-secondary)">Φ+</text>
          </>
        ) : (
          <>
            <path d={`M${X[0]},${Y} Q${(X[0] + X[3]) / 2},${Y - 85} ${X[3]},${Y}`} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <text x={(X[0] + X[3]) / 2} y={Y - 48} fontSize="11" textAnchor="middle" fill="var(--text-secondary)">{o.leftAs} on 1 and 4</text>
            <rect x={X[1] - 14} y={Y - 14} width={X[2] - X[1] + 28} height={28} rx="4" fill="none" stroke="var(--signal)" strokeDasharray="3 2" />
            <text x={(X[1] + X[2]) / 2} y={Y + 30} fontSize="10" textAnchor="middle" fill="var(--signal)">measured: {o.outcome}</text>
            <text x={X[3]} y={Y + 30} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">apply {o.correction}</text>
          </>
        )}
        {X.map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={Y} r="9" fill="var(--surface-soft)" stroke="var(--border-strong)" />
            <text x={x} y={Y + 4} fontSize="10" textAnchor="middle" fill="var(--text-primary)">{i + 1}</text>
          </g>
        ))}
        <text x={X[0]} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">Alice</text>
        <text x={(X[1] + X[2]) / 2} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">middle node</text>
        <text x={X[3]} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">Bob</text>
      </svg>

      <p className="fig-dm-readout">
        {o ? (
          <>
            <span>Probability <b>{o.probability.toFixed(2)}</b></span>
            <span>Left on 1, 4: <b>{o.leftAs}</b></span>
            <span>Correction on 4: <b>{o.correction}</b></span>
            <span>Fidelity after: <b>{o.fidelity.toFixed(3)}</b></span>
          </>
        ) : (
          <span>Pick an outcome of the Bell measurement on qubits 2 and 3.</span>
        )}
      </p>
      <SettledReadout text={o ? `Outcome ${o.outcome}, probability ${o.probability.toFixed(2)}. Qubits 1 and 4 hold ${o.leftAs}. Apply ${o.correction} on qubit 4 to reach Φ+.` : 'Before the measurement.'} />
    </div>
  )
}
