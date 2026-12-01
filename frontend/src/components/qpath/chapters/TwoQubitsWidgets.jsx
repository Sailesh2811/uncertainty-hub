import { useState } from 'react'
import { bitPatterns } from '../../../lib/qpathQubit'
import {
  PATTERNS,
  ZERO_ZERO,
  measureAll,
  probs,
  product,
  runProgram2,
  sampleAll,
} from '../../../lib/qpathTwoQubits'
import { BitSwitch, PatternGrid } from '../player/Bits'
import Counts from '../player/Counts'
import QubitDial from '../player/QubitDial'
import SignedBars from '../player/SignedBars'

// The interactive figures of Q-Path chapter 4 (and the ones chapter 5
// borrows). The steps themselves are in TwoQubits.jsx. Every number comes
// from lib/qpathTwoQubits.js: a state is four signed bars, one per pattern.

/** Four signed amplitude bars, one per pattern; `measured` lights one. */
export function AmpBars({ state, measured = null, label = 'The two qubits' }) {
  return (
    <SignedBars
      label={label}
      items={PATTERNS.map((p, i) => ({ key: p, value: state[i], measured: measured === i }))}
    />
  )
}

/** Counts over the four patterns. */
export function PatternCounts({ counts, label }) {
  return <Counts rows={PATTERNS.map((p) => ({ key: p, n: counts[p] }))} label={label} />
}

function gateLabel2(g) {
  if (g.kind === 'CNOT') return 'CNOT'
  return `${g.kind} on ${g.on === 0 ? 'first' : 'second'}`
}

/** A two-qubit program as chips. */
export function ProgramStrip2({ gates, label = 'Program', start = '|00⟩' }) {
  return (
    <ol className="qpc-program" aria-label={label}>
      <li className="qpc-program-start">{start}</li>
      {gates.length === 0 && <li className="qpc-program-empty">no gates yet</li>}
      {gates.map((g, i) => (
        <li key={i}>
          <span className="qpc-chip-arrow" aria-hidden="true">→</span>{' '}
          <span className="qpc-chip is-done">{gateLabel2(g)}</span>
        </li>
      ))}
    </ol>
  )
}

/* ── 1. Two switches, four patterns ──────────────────────── */
const PATTERNS_2 = bitPatterns(2)
export function TwoSwitches({ complete }) {
  const [bits, setBits] = useState([0, 0])
  const [found, setFound] = useState(() => new Set(['00']))
  const current = bits.join('')
  function flip(i) {
    const nextBits = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(nextBits)
    const nextFound = new Set(found).add(nextBits.join(''))
    setFound(nextFound)
    if (nextFound.size === PATTERNS_2.length) complete()
  }
  return (
    <div className="qpc-center">
      <div className="qpc-switch-row">
        {bits.map((b, i) => (
          <BitSwitch key={i} value={b} size="md" label={i === 0 ? 'First switch' : 'Second switch'} onToggle={() => flip(i)} />
        ))}
      </div>
      <PatternGrid patterns={PATTERNS_2} found={found} current={current} />
      <p className="qpc-caption">{found.size} of 4 patterns found</p>
    </div>
  )
}

/* ── 2 and 4. Two arrows make four bars ──────────────────── */
export function TwoDials({ complete, goal, goalText, start = [30, 10] }) {
  const [angles, setAngles] = useState(start)
  const state = product(angles[0], angles[1])
  function set(i, a) {
    const next = angles.map((x, j) => (j === i ? a : x))
    setAngles(next)
    if (goal(probs(product(next[0], next[1])))) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">First qubit</p>
          <QubitDial angle={angles[0]} onChange={(a) => set(0, a)} odds label="First arrow, drag to point it" />
        </div>
        <div>
          <p className="qpc-twin-name">Second qubit</p>
          <QubitDial angle={angles[1]} onChange={(a) => set(1, a)} odds label="Second arrow, drag to point it" />
        </div>
      </div>
      <p className="qpc-goal">Goal: {goalText}</p>
      <AmpBars state={state} />
    </div>
  )
}

/* ── 5. Measuring two qubits ─────────────────────────────── */
export function MeasureTwo({ complete, need = 3, start = product(45, 45) }) {
  const [state, setState] = useState(start)
  const [measured, setMeasured] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const [n, setN] = useState(0)
  function doMeasure() {
    const { index, pattern, after } = measureAll(state)
    setState(after)
    setMeasured(index)
    setN(n + 1)
    const next = new Set(seen).add(pattern)
    setSeen(next)
    if (next.size >= need) complete()
  }
  function reset() {
    setState(start)
    setMeasured(null)
  }
  return (
    <div className="qpc-stack">
      <AmpBars state={state} measured={measured} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={doMeasure} disabled={measured !== null}>
          Measure both
        </button>
        <button type="button" className="btn-secondary" onClick={reset} disabled={measured === null}>
          Reset
        </button>
      </div>
      <p className="qpc-caption">
        {measured === null ? 'Each measurement answers with one pattern.' : `Pattern ${PATTERNS[measured]}. `}
        Patterns seen so far: <span className="qpc-tally">{[...seen].join(' ') || 'none'}</span>
      </p>
    </div>
  )
}

/* ── 6, 10 and chapter 5. Gates on two qubits ────────────── */
export function GateLab({
  complete,
  goal,
  goalText,
  start = ZERO_ZERO,
  single = ['X', 'Z', 'H'],
  cnot = true,
  hint,
}) {
  const [gates, setGates] = useState([])
  const state = runProgram2(start, gates).at(-1)
  function add(g) {
    const next = [...gates, g]
    setGates(next)
    if (goal(probs(runProgram2(start, next).at(-1)))) complete()
  }
  const solved = gates.length > 0 && goal(probs(state))
  return (
    <div className="qpc-stack">
      <AmpBars state={state} />
      <p className="qpc-goal">Goal: {goalText}</p>
      <div className="qpc-gate-rows">
        {[0, 1].map((q) => (
          <div key={q} className="qpc-gate-row" role="group" aria-label={`Gates on the ${q === 0 ? 'first' : 'second'} qubit`}>
            <span className="qpc-gate-row-label">{q === 0 ? 'First' : 'Second'}</span>
            {single.map((k) => (
              <button key={k} type="button" className="qpc-gate-btn" onClick={() => add({ kind: k, on: q })} aria-label={`${k} on the ${q === 0 ? 'first' : 'second'} qubit`}>
                {k}
              </button>
            ))}
          </div>
        ))}
        {cnot && (
          <div className="qpc-gate-row" role="group" aria-label="Gates on both qubits">
            <span className="qpc-gate-row-label">Both</span>
            <button type="button" className="qpc-gate-btn" onClick={() => add({ kind: 'CNOT' })}>CNOT</button>
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
        )}
        {!cnot && (
          <div className="qpc-gate-row">
            <span className="qpc-gate-row-label" />
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
        )}
      </div>
      <ProgramStrip2 gates={gates} />
      {solved && <p className="qpc-feedback is-right"><b>Done.</b> {gates.length} {gates.length === 1 ? 'gate' : 'gates'}.</p>}
      {!solved && gates.length >= 4 && hint && <p className="qpc-feedback is-wrong"><b>Try Clear.</b> {hint}</p>}
    </div>
  )
}

/* ── 8. CNOT on every pattern ────────────────────────────── */
export function CnotTable({ complete }) {
  const [bits, setBits] = useState([0, 0])
  const [result, setResult] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const index = bits[0] * 2 + bits[1]
  const state = PATTERNS.map((_, i) => (i === index ? 1 : 0))
  function flip(i) {
    setBits(bits.map((b, j) => (j === i ? 1 - b : b)))
    setResult(null)
  }
  function apply() {
    const after = runProgram2(state, [{ kind: 'CNOT' }]).at(-1)
    const out = after.findIndex((x) => x === 1)
    setResult(out)
    const next = new Set(seen).add(PATTERNS[index])
    setSeen(next)
    if (next.size === 4) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div className="qpc-center">
          <p className="qpc-twin-name">Before CNOT</p>
          <div className="qpc-switch-row">
            <BitSwitch value={bits[0]} size="md" label="First qubit" onToggle={() => flip(0)} />
            <BitSwitch value={bits[1]} size="md" label="Second qubit" onToggle={() => flip(1)} />
          </div>
          <p className="qpc-caption">Pattern {PATTERNS[index]}</p>
        </div>
        <div className="qpc-center">
          <p className="qpc-twin-name">After CNOT</p>
          <AmpBars state={result === null ? state : PATTERNS.map((_, i) => (i === result ? 1 : 0))} measured={result} label="After CNOT" />
        </div>
      </div>
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={apply}>CNOT</button>
      </div>
      <ul className="qpc-checklist">
        {PATTERNS.map((p) => (
          <li key={p} className={seen.has(p) ? 'is-done' : ''}>
            {p} goes to {seen.has(p) ? PATTERNS[runProgram2(PATTERNS.map((_, i) => (PATTERNS[i] === p ? 1 : 0)), [{ kind: 'CNOT' }]).at(-1).findIndex((x) => x === 1)] : '?'}
            <span className="sr-only">{seen.has(p) ? ' (done)' : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── Chapter 5. Measure 100 pairs ────────────────────────── */
export function PairCounts({ complete, state, gates = [], label = '100 pairs' }) {
  const final = runProgram2(state, gates).at(-1)
  const [counts, setCounts] = useState({ '00': 0, '01': 0, '10': 0, '11': 0 })
  function run() {
    setCounts(sampleAll(final, 100))
    complete()
  }
  const total = Object.values(counts).reduce((s, n) => s + n, 0)
  return (
    <div className="qpc-stack">
      {gates.length > 0 && <ProgramStrip2 gates={gates} label="Before measuring" start="the pair" />}
      <div className="qpc-dial-layout">
        <PatternCounts counts={counts} label={label} />
        <button type="button" className="btn-primary" onClick={run}>
          {total ? 'Measure 100 pairs again' : 'Measure 100 pairs'}
        </button>
      </div>
    </div>
  )
}
