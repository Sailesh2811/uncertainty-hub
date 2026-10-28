import { useState } from 'react'
import { cnotTable, BELL_ORDER } from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what a bilateral CNOT does to two Bell pairs.
 *
 * Pick the Bell state of pair 1 (the control) and of pair 2 (the target).
 * Each end applies a CNOT from its pair 1 qubit to its pair 2 qubit, and both
 * measure pair 2 in Z. The table is filled by running that circuit on the
 * 16 by 16 density matrix (repeaterMath.js::purifySimulate) for all sixteen
 * input combinations: a cell is kept when the two results always agree, and
 * shows the Bell state pair 1 is left in.
 */

const TABLE = cnotTable().map((row) => row.map((c) => ({ kept: c.kept, out: c.kept ? BELL_ORDER[c.out] : null })))

export default function RepCnotTable() {
  const [sel, setSel] = useState([0, 2])
  const [i, j] = sel
  const cell = TABLE[i][j]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pair 1, the control">
        <span className="fig-dm-readout" style={{ minWidth: '4.5rem' }}>Pair 1</span>
        {BELL_ORDER.map((b, k) => (
          <button key={b} type="button" aria-pressed={i === k} className={`fig-dm-chip${i === k ? ' is-on' : ''}`} onClick={() => setSel([k, j])}>{b}</button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Pair 2, the target">
        <span className="fig-dm-readout" style={{ minWidth: '4.5rem' }}>Pair 2</span>
        {BELL_ORDER.map((b, k) => (
          <button key={b} type="button" aria-pressed={j === k} className={`fig-dm-chip${j === k ? ' is-on' : ''}`} onClick={() => setSel([i, k])}>{b}</button>
        ))}
      </div>

      <svg viewBox="0 0 300 170" role="img" style={{ maxWidth: '20rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Pair 1 ${BELL_ORDER[i]}, pair 2 ${BELL_ORDER[j]}: ${cell.kept ? `kept, pair 1 becomes ${cell.out}` : 'results disagree, discarded'}.`}>
        <text x={170} y={14} fontSize="9" textAnchor="middle" fill="var(--text-muted)">pair 2 (target)</text>
        <text x={14} y={95} fontSize="9" textAnchor="middle" fill="var(--text-muted)" transform="rotate(-90 14 95)">pair 1 (control)</text>
        {BELL_ORDER.map((b, k) => (
          <g key={b}>
            <text x={80 + k * 56 + 26} y={30} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{b}</text>
            <text x={50} y={40 + k * 32 + 20} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{b}</text>
          </g>
        ))}
        {TABLE.map((rowv, a) => rowv.map((c, b) => {
          const on = a === i && b === j
          return (
            <g key={`${a}${b}`}>
              <rect x={80 + b * 56} y={40 + a * 32} width={52} height={28} rx="3"
                fill={c.kept ? 'var(--surface-soft)' : 'var(--meter-track)'}
                stroke={on ? 'var(--ch-accent)' : 'var(--border)'} strokeWidth={on ? 2 : 1} />
              <text x={80 + b * 56 + 26} y={40 + a * 32 + 18} fontSize="10" textAnchor="middle"
                fill={c.kept ? 'var(--text-primary)' : 'var(--text-muted)'}>{c.kept ? c.out : 'drop'}</text>
            </g>
          )
        }))}
      </svg>

      <p className="fig-dm-readout">
        <span>Results at the two ends: <b>{cell.kept ? 'agree' : 'disagree'}</b></span>
        <span>{cell.kept ? <>Pair 1 is left in <b>{cell.out}</b></> : 'Pair 1 is thrown away'}</span>
      </p>
      <SettledReadout text={`Pair 1 ${BELL_ORDER[i]}, pair 2 ${BELL_ORDER[j]}. ${cell.kept ? `Kept; pair 1 is left in ${cell.out}.` : 'The results disagree and the pair is discarded.'}`} />
    </div>
  )
}
