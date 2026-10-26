import { useState } from 'react'
import { ketOf } from '../../../lib/quantum/bb84.js'
import { readsBit } from '../../../lib/quantum/qkdAttacks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the four BB84 states and what each basis reads from them.
 *
 * The circle is a slice of the Bloch sphere through z and x: |0⟩ at the top,
 * |1⟩ at the bottom, |+⟩ on the right, |−⟩ on the left. Pick the state Alice
 * sends and the basis Bob measures in. The bars are the probabilities
 * bb84.js computes by the Born rule: the matching basis returns Alice's bit
 * for certain, the other basis gives each outcome half the time.
 */

const STATES = [
  { bit: 0, basis: 'Z', angle: 0 },
  { bit: 1, basis: 'Z', angle: 180 },
  { bit: 0, basis: 'X', angle: 90 },
  { bit: 1, basis: 'X', angle: 270 },
]

const W = 260
const H = 200
const CX = 100
const CY = 100
const R = 70
const pt = (deg, r = R) => [CX + r * Math.sin((deg * Math.PI) / 180), CY - r * Math.cos((deg * Math.PI) / 180)]

export default function QkdStates() {
  const [sent, setSent] = useState(2)
  const [bob, setBob] = useState('Z')
  const s = STATES[sent]
  const right = readsBit(s.bit, s.basis, bob)
  const p0 = s.bit === 0 ? right : 1 - right
  const p1 = 1 - p0
  const axis = bob === 'Z' ? 0 : 90
  const [ax1, ay1] = pt(axis, R + 14)
  const [ax2, ay2] = pt(axis + 180, R + 14)
  const [sx, sy] = pt(s.angle)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="State Alice sends">
        {STATES.map((st, i) => (
          <button key={i} type="button" aria-pressed={sent === i} className={`fig-dm-chip${sent === i ? ' is-on' : ''}`} onClick={() => setSent(i)}>
            {ketOf(st.bit, st.basis)}
          </button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Basis Bob measures in">
        {['Z', 'X'].map((b) => (
          <button key={b} type="button" aria-pressed={bob === b} className={`fig-dm-chip${bob === b ? ' is-on' : ''}`} onClick={() => setBob(b)}>
            Bob measures {b}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" style={{ maxWidth: '20rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Alice sends ${ketOf(s.bit, s.basis)}, Bob measures in ${bob}. Outcome 0 with probability ${p0.toFixed(2)}, outcome 1 with probability ${p1.toFixed(2)}.`}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--border-strong)" />
        <line x1={ax1} y1={ay1} x2={ax2} y2={ay2} stroke="var(--signal)" strokeWidth="2" strokeDasharray="5 3" />
        {STATES.map((st, i) => {
          const [x, y] = pt(st.angle)
          const [lx, ly] = pt(st.angle, R + 22)
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="3" fill="var(--text-muted)" />
              <text x={lx} y={ly + 4} fontSize="11" textAnchor="middle" fill="var(--text-secondary)">{ketOf(st.bit, st.basis)}</text>
            </g>
          )
        })}
        <line x1={CX} y1={CY} x2={sx} y2={sy} stroke="var(--ch-accent)" strokeWidth="3" />
        <circle cx={sx} cy={sy} r="5" fill="var(--ch-accent)" />
        {[['0', p0], ['1', p1]].map(([label, p], i) => (
          <g key={label}>
            <text x={205 + i * 28} y={186} fontSize="11" textAnchor="middle" fill="var(--text-secondary)">{label}</text>
            <rect x={195 + i * 28} y={172 - 130 * p} width="20" height={130 * p} fill="var(--signal)" />
            <text x={205 + i * 28} y={166 - 130 * p} fontSize="10" textAnchor="middle" fill="var(--text-muted)">{p.toFixed(2)}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>P(0) = <b>{p0.toFixed(2)}</b></span>
        <span>P(1) = <b>{p1.toFixed(2)}</b></span>
        <span>{s.basis === bob ? 'Same basis: Alice\'s bit for certain.' : 'Other basis: a fair coin.'}</span>
      </p>
      <SettledReadout text={`Alice sends ${ketOf(s.bit, s.basis)}, Bob measures ${bob}: P(0) ${p0.toFixed(2)}, P(1) ${p1.toFixed(2)}.`} />
    </div>
  )
}
