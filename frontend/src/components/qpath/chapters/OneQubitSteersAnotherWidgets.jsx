import { useMemo, useState } from 'react'
import { basisN, cnotN, measureOneN, patternsN, runProgramN, sampleN, zerosN } from '../../../lib/qpathMany'
import BarsN from '../player/BarsN'
import { BitSwitch } from '../player/Bits'
import CircuitDiagram from '../player/CircuitDiagram'
import Counts, { Outcome } from '../player/Counts'
import { ProgramStripN } from '../player/GateLabN'

// The interactive figures of Q-Path chapter 11, one per step that needs one.
// The steps themselves (copy, order, tasks) are in OneQubitSteersAnother.jsx.
// CNOT is cnotN from lib/qpathMany.js, with any qubit as the control and any
// other as the target; counts of measured patterns go through Counts, which
// takes --signal.

const WIRES = ['first', 'second', 'third']
const PATTERNS_2 = patternsN(2)

/** The counts of two qubits over the four patterns. */
function PatternCounts2({ counts, label }) {
  return <Counts rows={PATTERNS_2.map((p) => ({ key: p, n: counts?.[p] ?? 0 }))} label={label} />
}

/* ── 1. CNOT with the second qubit as the control ────────── */
export function CnotBackwards({ complete, control = 1, target = 0 }) {
  const [bits, setBits] = useState([0, 0])
  const [result, setResult] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const pattern = bits.join('')
  const state = basisN(2, pattern)
  const outOf = (p) => patternsN(2)[cnotN(basisN(2, p), control, target).findIndex((x) => x === 1)]
  function flip(i) {
    setBits(bits.map((b, j) => (j === i ? 1 - b : b)))
    setResult(null)
  }
  function apply() {
    const out = cnotN(state, control, target).findIndex((x) => x === 1)
    setResult(out)
    const next = new Set(seen).add(pattern)
    setSeen(next)
    if (next.size === PATTERNS_2.length) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div className="qpc-center">
          <p className="qpc-twin-name">Before</p>
          <div className="qpc-switch-row">
            <BitSwitch value={bits[0]} size="md" label="First qubit" onToggle={() => flip(0)} />
            <BitSwitch value={bits[1]} size="md" label="Second qubit" onToggle={() => flip(1)} />
          </div>
          <p className="qpc-caption">Pattern {pattern}</p>
        </div>
        <div className="qpc-center">
          <p className="qpc-twin-name">After CNOT, control second</p>
          <BarsN state={result === null ? state : basisN(2, patternsN(2)[result])} measured={result} label="After CNOT" />
        </div>
      </div>
      <CircuitDiagram n={2} gates={[{ kind: 'CNOT', control, target }]} labels={WIRES.slice(0, 2)} label="CNOT with the dot on the second wire" />
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={apply}>CNOT</button>
      </div>
      <ul className="qpc-checklist">
        {PATTERNS_2.map((p) => (
          <li key={p} className={seen.has(p) ? 'is-done' : ''}>
            {p} goes to {seen.has(p) ? outOf(p) : '?'}
            <span className="sr-only">{seen.has(p) ? ' (done)' : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── 3. Put the dot and the plus on the right wires ──────── */
export function PlaceCnot({ complete, want = { control: 2, target: 0 }, n = 3 }) {
  const [dot, setDot] = useState(null)
  const [plus, setPlus] = useState(null)
  const both = dot !== null && plus !== null
  const right = both && dot === want.control && plus === want.target
  function select(part) {
    if (part.kind !== 'wire' || right) return
    if (dot === null) setDot(part.index)
    else if (plus === null && part.index !== dot) {
      setPlus(part.index)
      if (dot === want.control && part.index === want.target) complete()
    }
  }
  function again() {
    setDot(null)
    setPlus(null)
  }
  const gates = both ? [{ kind: 'CNOT', control: dot, target: plus }] : []
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">
        Wanted: a CNOT whose <b>control is the {WIRES[want.control]}</b> qubit and whose <b>target is the {WIRES[want.target]}</b>
      </p>
      <CircuitDiagram n={n} gates={gates} labels={WIRES.slice(0, n)} onSelect={select} label="Three wires, tap one" />
      <p className="qpc-caption">
        {dot === null && 'Tap the wire that gets the dot.'}
        {dot !== null && plus === null && `Dot on the ${WIRES[dot]} wire. Now tap the wire that gets the plus.`}
        {right && `Dot on the ${WIRES[dot]} wire, plus on the ${WIRES[plus]}.`}
      </p>
      {both && !right && (
        <p className="qpc-feedback is-wrong">
          <b>Not that way round.</b> The dot sits on the control, the qubit that decides. The plus sits on the target, the qubit that gets flipped.
        </p>
      )}
      {right && <p className="qpc-feedback is-right"><b>Done.</b> The {WIRES[dot]} qubit decides, the {WIRES[plus]} qubit is flipped.</p>}
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={again} disabled={dot === null || right}>Start again</button>
      </div>
    </div>
  )
}

/* ── 6. The order matters: two programs side by side ─────── */
const H0 = { kind: 'H', on: 0 }
const CNOT_01 = { kind: 'CNOT', control: 0, target: 1 }
export function OrderTwins({ complete, shots = 100 }) {
  const programs = useMemo(
    () => [
      { name: 'A: H on the first, then CNOT', gates: [H0, CNOT_01] },
      { name: 'B: CNOT, then H on the first', gates: [CNOT_01, H0] },
    ],
    [],
  )
  const states = useMemo(() => programs.map((p) => runProgramN(zerosN(2), p.gates).at(-1)), [programs])
  const [counts, setCounts] = useState([null, null])
  function run(i) {
    const next = counts.map((c, j) => (j === i ? sampleN(states[i], shots) : c))
    setCounts(next)
    if (next.every((c) => c !== null)) complete()
  }
  return (
    <div className="qpc-twins">
      {programs.map((p, i) => (
        <div key={p.name} className="qpc-twin">
          <p className="qpc-twin-name">{p.name}</p>
          <ProgramStripN gates={p.gates} label={`Program ${i === 0 ? 'A' : 'B'}`} start="|00⟩" />
          <BarsN state={states[i]} label={`Program ${i === 0 ? 'A' : 'B'}, the two qubits`} />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={() => run(i)}>Measure {shots} pairs</button>
          </div>
          <PatternCounts2 counts={counts[i]} label={`Program ${i === 0 ? 'A' : 'B'}, ${shots} pairs`} />
        </div>
      ))}
    </div>
  )
}

/* ── 9. Measure one of the three, then the rest ──────────── */
const GHZ_GATES = [H0, CNOT_01, { kind: 'CNOT', control: 1, target: 2 }]
export function OneThenRest({ complete, need = 3 }) {
  const start = useMemo(() => runProgramN(zerosN(3), GHZ_GATES).at(-1), [])
  const [state, setState] = useState(start)
  const [bits, setBits] = useState([null, null, null])
  const [rounds, setRounds] = useState([])
  const [n, setN] = useState(0)
  function measureFirst() {
    const { outcome, after } = measureOneN(state, 0)
    setState(after)
    setBits([outcome, null, null])
    setN(n + 1)
  }
  function measureRest() {
    const second = measureOneN(state, 1)
    const third = measureOneN(second.after, 2)
    setState(third.after)
    const all = [bits[0], second.outcome, third.outcome]
    setBits(all)
    const next = [...rounds, all.join('')]
    setRounds(next)
    if (next.length >= need) complete()
  }
  function newTriple() {
    setState(start)
    setBits([null, null, null])
  }
  const finished = bits[2] !== null
  return (
    <div className="qpc-stack">
      <BarsN state={state} measured={finished ? bits.join('') : null} label="The three qubits" />
      <div className="qpc-switch-row" style={{ justifyContent: 'center' }}>
        {bits.map((b, i) => (
          <div key={i} className="qpc-center">
            <p className="qpc-twin-name">{WIRES[i][0].toUpperCase() + WIRES[i].slice(1)}</p>
            <Outcome value={b} n={n} />
          </div>
        ))}
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measureFirst} disabled={bits[0] !== null}>Measure the first</button>
        <button type="button" className="btn-primary" onClick={measureRest} disabled={bits[0] === null || finished}>Measure the other two</button>
        <button type="button" className="btn-secondary" onClick={newTriple} disabled={!finished}>New triple</button>
      </div>
      <p className="qpc-caption">
        {bits[0] !== null && !finished && 'Look at the bars: the other two are already decided.'}
        {' '}Triples so far: <span className="qpc-tally">{rounds.join(' ') || 'none'}</span>
      </p>
    </div>
  )
}
