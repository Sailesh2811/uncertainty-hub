import { useState } from 'react'
import { TWO_QUBIT_PRESETS, gammaInvariant, cnotCount } from '../../../lib/quantum/decompose.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - how many CNOTs a two-qubit gate needs, read from one number.
 *
 * Scale U to determinant 1 and form γ(U) = U (Y⊗Y) Uᵀ (Y⊗Y). One-qubit gates
 * before or after U do not change the eigenvalues of γ(U), so its trace is a
 * fingerprint of the two-qubit part. The plane plots Tr γ(U): off the real
 * axis the gate needs three CNOTs; on it, two or fewer (Shende, Bullock and
 * Markov 2004). Zero and one are told apart by γ(U) itself.
 */

const S = 150
const C = S / 2
const k = (S / 2 - 14) / 4.5
const toXY = ([re, im]) => [C + k * re, C - k * im]
const fmt = (v) => (Math.abs(v) < 5e-4 ? '0.00' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`)

const POINTS = TWO_QUBIT_PRESETS.map((p) => ({ ...p, tr: gammaInvariant(p.U).trace, n: cnotCount(p.U) }))

export default function DecCnotCount() {
  const [id, setId] = useState('cnot')
  const cur = POINTS.find((p) => p.id === id)
  const [cx, cy] = toXY(cur.tr)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Two-qubit gate">
        {POINTS.map((p) => (
          <button key={p.id} type="button" aria-pressed={id === p.id} className={`fig-dm-chip${id === p.id ? ' is-on' : ''}`} onClick={() => setId(p.id)}>{p.label}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${S} ${S}`} role="img" style={{ width: '100%', maxWidth: '15rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Trace of gamma for ${cur.label} is ${fmt(cur.tr[0])} plus ${fmt(cur.tr[1])} i: ${cur.n} CNOTs.`}>
        <line x1="8" y1={C} x2={S - 8} y2={C} stroke="var(--ch-accent)" strokeWidth="3" opacity="0.35" />
        <line x1={C} y1="8" x2={C} y2={S - 8} stroke="var(--border)" />
        <text x={S - 8} y={C - 6} fontSize="8" textAnchor="end" fill="var(--text-muted)">real: ≤ 2</text>
        <text x={C + 4} y="14" fontSize="8" fill="var(--text-muted)">imaginary</text>
        {[-4, 4].map((v) => (
          <text key={v} x={toXY([v, 0])[0]} y={C + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v < 0 ? '−4' : '4'}</text>
        ))}
        <text x={C - 4} y={toXY([0, 4])[1] + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">4i</text>
        {POINTS.map((p) => {
          const [x, y] = toXY(p.tr)
          return <circle key={p.id} cx={x} cy={y} r="3" fill="var(--border-strong)" />
        })}
        <circle cx={cx} cy={cy} r="6" fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>
      <p className="fig-dm-readout">
        <span>Tr γ(U) = <b>{fmt(cur.tr[0])} {cur.tr[1] < -5e-4 ? '−' : '+'} {fmt(Math.abs(cur.tr[1]))}i</b></span>
        <span>CNOTs needed: <b>{cur.n}</b></span>
      </p>
      <SettledReadout text={`${cur.label}: ${cur.n} CNOTs needed.`} />
    </div>
  )
}
