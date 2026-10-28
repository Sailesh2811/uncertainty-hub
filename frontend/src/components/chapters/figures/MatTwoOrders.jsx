import { useState } from 'react'
import { X, Y, Z, H, S, matMul, matScale, maxDiff } from '../../../lib/toolkit/matricesAndOperators.js'
import MatGrid from './MatGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one product in two orders.
 *
 * Choose A and B. The circuit applies B first and then A, which is the
 * matrix AB: the rightmost factor acts first. The two grids are AB and BA,
 * and the verdict says whether they agree, or whether one is minus the
 * other, as for X and Z.
 */

const MATS = { X, Y, Z, H, S }
const W = 260
const HH = 60

function Pick({ label, value, onChange }) {
  return (
    <div className="fig-dm-row" role="group" aria-label={label}>
      <span className="fig-dm-note" style={{ minWidth: 20, alignSelf: 'center' }}>{label}</span>
      {Object.keys(MATS).map((k) => (
        <button key={k} type="button" className={`fig-dm-chip${value === k ? ' is-on' : ''}`} aria-pressed={value === k} onClick={() => onChange(k)}>{k}</button>
      ))}
    </div>
  )
}

export default function MatTwoOrders() {
  const [a, setA] = useState('X')
  const [b, setB] = useState('Z')
  const AB = matMul(MATS[a], MATS[b])
  const BA = matMul(MATS[b], MATS[a])
  const same = maxDiff(AB, BA) < 1e-9
  const minus = !same && maxDiff(AB, matScale(BA, -1)) < 1e-9
  const verdict = same ? `${a}${b} = ${b}${a}: the order does not matter for this pair.` : minus ? `${b}${a} = −${a}${b}: the same entries with every sign flipped.` : `${a}${b} and ${b}${a} differ.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Pick label="A" value={a} onChange={setA} />
        <Pick label="B" value={b} onChange={setB} />
      </div>

      <svg viewBox={`0 0 ${W} ${HH}`} role="img" style={{ maxWidth: '16rem', display: 'block', margin: '0 auto' }}
        aria-label={`A circuit: ${b} first, then ${a}. Its matrix is ${a}${b}.`}>
        <text x="8" y="34" fontSize="12" fill="var(--text-muted)">|ψ⟩</text>
        <line x1="34" y1="30" x2={W - 10} y2="30" stroke="var(--border-strong)" />
        {[[b, 90], [a, 170]].map(([g, x]) => (
          <g key={x}>
            <rect x={x - 18} y="12" width="36" height="36" rx="4" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
            <text x={x} y="35" fontSize="14" textAnchor="middle" fill="var(--text-primary)">{g}</text>
          </g>
        ))}
        <text x={W / 2} y="58" fontSize="11" textAnchor="middle" fill="var(--text-muted)">time runs left to right: matrix {a}{b}</text>
      </svg>

      <div className="fig-dm-outer">
        <MatGrid matrix={AB} title={`AB = ${a}${b}`} compact />
        <MatGrid matrix={BA} title={`BA = ${b}${a}`} compact />
      </div>
      <p className="fig-dm-note">{verdict}</p>
      <SettledReadout text={verdict} />
    </div>
  )
}
