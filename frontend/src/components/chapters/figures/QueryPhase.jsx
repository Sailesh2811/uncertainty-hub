import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { oracleOnTarget, TARGETS } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - from a bit oracle to a phase oracle.
 *
 * One input |x⟩ and the target qubit. Choose f(x) and the target state. With
 * the target in |0⟩ or |1⟩ the answer is written into the target bit. With
 * the target in |−⟩ the target comes back unchanged and the whole state is
 * multiplied by (−1)^f(x): the answer has moved into a sign on |x⟩.
 */

const OPTIONS = [
  { id: 'zero', label: '|0⟩' },
  { id: 'one', label: '|1⟩' },
  { id: 'minus', label: '|−⟩' },
]

function name(v) {
  const [a, b] = v
  const r = (x) => Math.abs(x) < 1e-9
  if (r(a - 1) && r(b)) return '|0⟩'
  if (r(a) && r(b - 1)) return '|1⟩'
  if (r(a - Math.SQRT1_2) && r(b + Math.SQRT1_2)) return '|−⟩'
  if (r(a + Math.SQRT1_2) && r(b - Math.SQRT1_2)) return '−|−⟩'
  return '?'
}

const W = 300
const H = 120

export default function QueryPhase() {
  const [fx, setFx] = useState(1)
  const [t, setT] = useState('minus')
  const target = TARGETS[t]
  const { out, phase } = oracleOnTarget(fx, target)
  const outName = name(out)
  const where = phase === null
    ? `The answer is in the target bit: it became ${outName}.`
    : phase === -1
      ? 'The target is unchanged. The state picked up a factor −1, which belongs to |x⟩.'
      : 'Nothing changed: f(x) = 0 leaves every state alone.'
  const inputOut = phase === -1 ? '−|x⟩' : '|x⟩'
  const targetOut = phase === -1 ? '|−⟩' : outName

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Value of f(x)">
          {[0, 1].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${fx === v ? ' is-on' : ''}`} aria-pressed={fx === v} onClick={() => setFx(v)}>
              f(x) = {v}
            </button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Target state">
          {OPTIONS.map((o) => (
            <button key={o.id} type="button" className={`fig-dm-chip${t === o.id ? ' is-on' : ''}`} aria-pressed={t === o.id} onClick={() => setT(o.id)}>
              target {o.label}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Oracle call with f(x) ${fx} and target ${OPTIONS.find((o) => o.id === t).label}. ${where}`}>
        <line x1="60" y1="38" x2="240" y2="38" stroke="var(--text-secondary)" />
        <line x1="60" y1="82" x2="240" y2="82" stroke="var(--text-secondary)" />
        <rect x="120" y="22" width="60" height="76" rx="4" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
        <text x="150" y="64" fontSize="13" textAnchor="middle" fill="var(--text-primary)">U<tspan fontSize="9" dy="3">f</tspan></text>
        <text x="54" y="42" fontSize="11" textAnchor="end" fill="var(--text-primary)">|x⟩</text>
        <text x="54" y="86" fontSize="11" textAnchor="end" fill="var(--text-primary)">{OPTIONS.find((o) => o.id === t).label}</text>
        <text x="246" y="42" fontSize="11" fill={phase === -1 ? 'var(--signal)' : 'var(--text-primary)'}>{inputOut}</text>
        <text x="246" y="86" fontSize="11" fill={phase === null ? 'var(--signal)' : 'var(--text-primary)'}>{targetOut}</text>
      </svg>

      <p className="fig-dm-note">{where}</p>
      <SettledReadout text={`f(x) ${fx}, target ${OPTIONS.find((o) => o.id === t).label}. ${where}`} />
    </div>
  )
}
