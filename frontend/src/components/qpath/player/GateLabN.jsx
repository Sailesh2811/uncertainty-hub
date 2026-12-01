import { useState } from 'react'
import { probsN, qubitsOf, zerosN } from '../../../lib/qpathMany'
import { allPairs, gateLabelN, qubitName, runAny } from '../../../lib/qpathGates'
import BarsN from './BarsN'

// The gate lab for n qubits (the chapter 4 GateLab, generalised): one row
// of one-qubit gate buttons per qubit, a row of CNOT buttons for the pairs
// that are allowed, and any `extras` the chapter adds (an oracle, the
// reflection, a turn), each an entry { kind, label, apply(state) } that is
// drawn as a chip like any gate. The reader builds a program; the bars show
// the state it reaches; `goal(probs, gates, state)` says when the step is
// done. Nothing here is scored.

/** A program as chips, for any number of qubits. */
export function ProgramStripN({ gates, labels, label = 'Program', start = 'start' }) {
  return (
    <ol className="qpc-program" aria-label={label}>
      <li className="qpc-program-start">{start}</li>
      {gates.length === 0 && <li className="qpc-program-empty">no gates yet</li>}
      {gates.map((g, i) => (
        <li key={i}>
          <span className="qpc-chip-arrow" aria-hidden="true">→</span>{' '}
          <span className="qpc-chip is-done">{gateLabelN(g, labels)}</span>
        </li>
      ))}
    </ol>
  )
}

export default function GateLabN({
  complete,
  goal,
  goalText,
  n = 2,
  start = null,
  single = ['X', 'Z', 'H'],
  turns = [],
  cnot = true,
  pairs = null,
  extras = [],
  maxGates = null,
  hint,
  hintAfter = 4,
  labels = null,
  onChange = null,
  showBars = true,
  marked = [],
  mean = false,
  startLabel = null,
  barsLabel = 'The qubits',
}) {
  const first = start ?? zerosN(n)
  const count = qubitsOf(first)
  const [gates, setGates] = useState([])
  const state = runAny(first, gates)
  const full = maxGates !== null && gates.length >= maxGates
  function add(g) {
    if (full) return
    const next = [...gates, g]
    setGates(next)
    const after = runAny(first, next)
    onChange?.(next, after)
    if (goal?.(probsN(after), next, after)) complete?.()
  }
  function clear() {
    setGates([])
    onChange?.([], first)
  }
  const solved = gates.length > 0 && goal?.(probsN(state), gates, state)
  const cnotPairs = pairs ?? (count <= 3 ? allPairs(count) : allPairs(count).filter(([c, t]) => Math.abs(c - t) === 1))
  return (
    <div className="qpc-stack">
      {showBars && <BarsN state={state} marked={marked} mean={mean} label={barsLabel} />}
      {goalText && <p className="qpc-goal">Goal: {goalText}</p>}
      <div className="qpc-gate-rows">
        {Array.from({ length: count }, (_, q) => (
          <div key={q} className="qpc-gate-row" role="group" aria-label={`Gates on the ${qubitName(q, labels).toLowerCase()} qubit`}>
            <span className="qpc-gate-row-label">{qubitName(q, labels)}</span>
            {single.map((k) => (
              <button key={k} type="button" className="qpc-gate-btn" disabled={full} onClick={() => add({ kind: k, on: q })} aria-label={`${k} on the ${qubitName(q, labels).toLowerCase()} qubit`}>
                {k}
              </button>
            ))}
            {turns.map((theta) => (
              <button key={theta} type="button" className="qpc-gate-btn" disabled={full} onClick={() => add({ kind: 'RY', on: q, theta })} aria-label={`Turn ${theta} degrees on the ${qubitName(q, labels).toLowerCase()} qubit`}>
                Turn {theta > 0 ? '+' : ''}{theta}°
              </button>
            ))}
          </div>
        ))}
        {cnot && (
          <div className="qpc-gate-row" role="group" aria-label="Gates on two qubits">
            <span className="qpc-gate-row-label">Pairs</span>
            {cnotPairs.map(([c, t]) => (
              <button key={`${c}-${t}`} type="button" className="qpc-gate-btn" disabled={full} onClick={() => add({ kind: 'CNOT', control: c, target: t })} aria-label={`CNOT from the ${qubitName(c, labels).toLowerCase()} qubit to the ${qubitName(t, labels).toLowerCase()}`}>
                CNOT {count === 2 ? (c === 0 ? '→' : '←') : `${c + 1}→${t + 1}`}
              </button>
            ))}
          </div>
        )}
        {extras.length > 0 && (
          <div className="qpc-gate-row" role="group" aria-label="Other steps">
            <span className="qpc-gate-row-label">{extras.some((e) => e.rowLabel) ? extras.find((e) => e.rowLabel).rowLabel : 'Also'}</span>
            {extras.map((e) => (
              <button key={e.label} type="button" className="qpc-gate-btn" disabled={full} onClick={() => add(e)}>
                {e.label}
              </button>
            ))}
          </div>
        )}
        <div className="qpc-gate-row">
          <span className="qpc-gate-row-label" />
          <button type="button" className="btn-secondary" onClick={clear} disabled={gates.length === 0}>Clear</button>
        </div>
      </div>
      <ProgramStripN gates={gates} labels={labels} start={startLabel ?? `|${'0'.repeat(count)}⟩`} />
      {solved && <p className="qpc-feedback is-right"><b>Done.</b> {gates.length} {gates.length === 1 ? 'gate' : 'gates'}.</p>}
      {!solved && full && <p className="qpc-feedback is-wrong"><b>That is the limit.</b> Press Clear and try a shorter program.</p>}
      {!solved && !full && gates.length >= hintAfter && hint && <p className="qpc-feedback is-wrong"><b>Try Clear.</b> {hint}</p>}
    </div>
  )
}
