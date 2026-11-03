import { useState } from 'react'
import { Link } from 'react-router-dom'
import { runProgramN, zerosN } from '../../../lib/qpathMany'
import BarsN from '../player/BarsN'
import Checklist from '../player/Checklist'
import CircuitDiagram from '../player/CircuitDiagram'
import GateLabN from '../player/GateLabN'

// The interactive figures of Q-Path chapter 22, one per step that needs one.
// The steps themselves (copy, order, tasks) are in YourFirstCircuit.jsx.
// The drawing is player/CircuitDiagram.jsx, the way the Sandbox and every
// textbook draw a circuit; the state behind it is lib/qpathMany.js. Nothing
// here records a visit to the Sandbox: the checklist is the reader's word.

const PAIR = [
  { kind: 'H', on: 0 },
  { kind: 'CNOT', control: 0, target: 1 },
]

const WRONG_ORDER = [
  { kind: 'CNOT', control: 0, target: 1 },
  { kind: 'H', on: 0 },
]

const PART_KINDS = ['wire', 'gate', 'cnot', 'meter']

const PART_WORDS = {
  wire: {
    name: 'A wire',
    says: 'One qubit. Time runs left to right along it, and it starts at |0⟩ on the left.',
  },
  gate: {
    name: 'A box',
    says: 'A one-qubit gate on that wire. This one is H, the turn to the front from chapter 2.',
  },
  cnot: {
    name: 'The dot and the plus',
    says: 'A CNOT. The dot is the control, the plus is the target: the target flips only where the control reads 1.',
  },
  meter: {
    name: 'A meter',
    says: 'A measurement. It asks that qubit up or down and writes the answer down as a bit.',
  },
}

const STAGE_WORDS = [
  'Both qubits at |0⟩: the pattern 00 and nothing else.',
  'After H on the first wire: 00 and 10 half each. The second qubit is still 0.',
  'After the CNOT: 00 and 11 half each. The target flipped only in the half where the control reads 1.',
]

/* ── 1. Tap each part to name it ─────────────────────────── */
export function NameParts({ complete }) {
  const [selected, setSelected] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  function onSelect(part) {
    setSelected(part)
    const next = new Set(seen).add(part.kind)
    setSeen(next)
    if (next.size === PART_KINDS.length && seen.size === PART_KINDS.length - 1) complete()
  }
  const words = selected ? PART_WORDS[selected.kind] : null
  return (
    <div className="qpc-stack">
      <CircuitDiagram n={2} gates={PAIR} measure onSelect={onSelect} selected={selected} label="The circuit to name" />
      <p className="qpc-readout">
        {words ? (
          <>
            <b>{words.name}</b>
            <span>{words.says}</span>
          </>
        ) : (
          <span>Tap a wire, a box, the dot and plus, or a meter.</span>
        )}
      </p>
      <p className="qpc-caption">
        Named so far: <span className="qpc-tally">{seen.size} of {PART_KINDS.length}</span>
      </p>
    </div>
  )
}

/* ── 2. Step through the circuit in time ─────────────────── */
export function StepThrough({ complete }) {
  const [at, setAt] = useState(0)
  const path = runProgramN(zerosN(2), PAIR)
  const last = PAIR.length
  function onChange(e) {
    const next = Number(e.target.value)
    setAt(next)
    if (next === last && at !== last) complete()
  }
  return (
    <div className="qpc-stack">
      <CircuitDiagram n={2} gates={PAIR} measure cursor={at} label="The circuit, read left to right" />
      <div className="qpc-range">
        <label htmlFor="qpc-step-through">
          How far along the wires: <output htmlFor="qpc-step-through">{at === 0 ? 'start' : `after gate ${at}`}</output>
        </label>
        <input id="qpc-step-through" type="range" min={0} max={last} step={1} value={at} onChange={onChange} />
      </div>
      <BarsN state={path[at]} label="The two qubits at this point" />
      <p className="qpc-caption">{STAGE_WORDS[at]}</p>
    </div>
  )
}

/* ── 3. Read a diagram ───────────────────────────────────── */
export function TwoDiagrams() {
  return (
    <div className="qpc-twins">
      <div className="qpc-twin">
        <p className="qpc-twin-name">Circuit A</p>
        <CircuitDiagram n={2} gates={WRONG_ORDER} measure label="Circuit A" />
      </div>
      <div className="qpc-twin">
        <p className="qpc-twin-name">Circuit B</p>
        <CircuitDiagram n={2} gates={PAIR} measure label="Circuit B" />
      </div>
    </div>
  )
}

/* ── 4 and 7. Build it, with the drawing following ───────── */
function closeTo(p, pattern, want, tolerance = 0.02) {
  return Math.abs(p[parseInt(pattern, 2)] - want) <= tolerance
}

export function BuildWithDiagram({ complete, n = 2, goal, goalText, hint, maxGates = 4 }) {
  const [gates, setGates] = useState([])
  return (
    <div className="qpc-stack">
      <CircuitDiagram n={n} gates={gates} measure label="The circuit you are building" />
      <GateLabN
        complete={complete}
        goal={goal}
        goalText={goalText}
        n={n}
        maxGates={maxGates}
        hint={hint}
        onChange={(next) => setGates(next)}
      />
    </div>
  )
}

export function BuildPair({ complete }) {
  return (
    <BuildWithDiagram
      complete={complete}
      n={2}
      goal={(p) => closeTo(p, '00', 0.5) && closeTo(p, '11', 0.5)}
      goalText={<><b>00</b> and <b>11</b> half each, nothing on 01 or 10</>}
      hint="H on the first qubit first, then a CNOT with the first as control."
    />
  )
}

export function BuildThree({ complete }) {
  return (
    <BuildWithDiagram
      complete={complete}
      n={3}
      goal={(p) => closeTo(p, '000', 0.5) && closeTo(p, '111', 0.5)}
      goalText={<><b>000</b> and <b>111</b> half each, nothing else</>}
      hint="Make the pair as before, then let the second qubit steer the third with one more CNOT."
    />
  )
}

/* ── 5. Open the Sandbox ─────────────────────────────────── */
export function OpenSandbox({ complete }) {
  return (
    <div className="qpc-stack">
      <CircuitDiagram n={2} gates={PAIR} measure label="The circuit to build in the Sandbox" />
      <div className="qpc-actions">
        <Link to="/sandbox" className="btn-primary">Open the Sandbox</Link>
      </div>
      <Checklist
        label="What to do in the Sandbox"
        complete={complete}
        items={[
          'Put an H on the first wire, q0',
          'Add a CNOT: the dot on q0, the plus on q1',
          'Measure both wires and run 1,024 shots',
          'The histogram shows 00 and 11 near half each, with 01 and 10 near zero',
        ]}
      />
    </div>
  )
}
