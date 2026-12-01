import { useMemo, useState } from 'react'
import { PATTERNS, cnot, product } from '../../../lib/qpathTwoQubits'
import { productN, sameStateN } from '../../../lib/qpathMany'
import { runAny } from '../../../lib/qpathGates'
import BarsN from '../player/BarsN'
import { BitSwitch } from '../player/Bits'
import GateLabN from '../player/GateLabN'
import QubitDial from '../player/QubitDial'

// The interactive figures of Q-Path chapter 12, one per step that needs one.
// The steps themselves (copy, order, tasks) are in WhyItCannotBeCopied.jsx.
// A copy of the arrow at phi onto a fresh 0 would be two separate arrows,
// product(phi, phi); what CNOT makes is cnot(product(phi, 0)). Both come
// from lib/qpathTwoQubits.js; the gate lab of step 4 runs on
// lib/qpathMany.js and checks one program against three arrows at once.

const basis2 = (pattern) => PATTERNS.map((p) => (p === pattern ? 1 : 0))

/** What CNOT makes from the arrow at phi and a fresh 0. */
const cnotCopy = (phi) => cnot(product(phi, 0), 0)

/** What two copies of the arrow at phi would be. */
const twoCopies = (phi) => product(phi, phi)

/** The largest difference between the bars of two states. */
const gapOf = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])))

/* ── 1. CNOT copies a bit onto a fresh 0 ─────────────────── */
export function CopyBit({ complete }) {
  const [bit, setBit] = useState(0)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(() => new Set())
  const before = basis2(`${bit}0`)
  function flip() {
    setBit(1 - bit)
    setResult(null)
  }
  function apply() {
    const out = cnot(before, 0)
    const pattern = PATTERNS[out.findIndex((x) => x === 1)]
    setResult(pattern)
    const next = new Set(copied).add(bit)
    setCopied(next)
    if (next.size === 2) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div className="qpc-center">
          <p className="qpc-twin-name">The bit to copy</p>
          <div className="qpc-switch-row">
            <BitSwitch value={bit} size="md" label="First qubit, the bit to copy" onToggle={flip} />
          </div>
          <p className="qpc-caption">Second qubit: a fresh 0</p>
        </div>
        <div className="qpc-center">
          <p className="qpc-twin-name">After CNOT</p>
          <BarsN state={result === null ? before : basis2(result)} measured={result} label="The two qubits" />
        </div>
      </div>
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={apply}>CNOT</button>
      </div>
      <ul className="qpc-checklist">
        {[0, 1].map((b) => (
          <li key={b} className={copied.has(b) ? 'is-done' : ''}>
            {b} and a fresh 0 give {copied.has(b) ? `${b}${b}` : '?'}
            <span className="sr-only">{copied.has(b) ? ' (done)' : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── 3. Copy the arrow at 45 and compare ─────────────────── */
export function CopyArrow({ complete, done, phi = 45 }) {
  const [ran, setRan] = useState(done)
  const [compared, setCompared] = useState(done)
  const made = cnotCopy(phi)
  const wanted = twoCopies(phi)
  function compare() {
    setCompared(true)
    complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-center">
        <p className="qpc-twin-name">The arrow to copy, at {phi}°</p>
        <QubitDial angle={phi} odds label={`The arrow at ${phi} degrees`} />
      </div>
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={() => setRan(true)} disabled={ran}>CNOT onto a fresh 0</button>
        <button type="button" className="btn-primary" onClick={compare} disabled={!ran || compared}>Compare with two copies</button>
      </div>
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">What CNOT made</p>
          {ran ? <BarsN state={made} label="What CNOT made" /> : <p className="qpc-caption">Press CNOT.</p>}
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">Two copies of the arrow</p>
          {compared ? <BarsN state={wanted} label="Two copies of the arrow" /> : <p className="qpc-caption">Press Compare.</p>}
        </div>
      </div>
      {compared && (
        <p className="qpc-feedback is-wrong">
          <b>Not a copy.</b> CNOT gave 00 and 11 and nothing else. Two copies would give every pattern
          {' '}{Math.round(wanted[1] * wanted[1] * 100)}%, 01 and 10 included.
        </p>
      )}
    </div>
  )
}

/* ── 4. Any gates you like, checked on three arrows ──────── */
const TEST_ARROWS = [0, 90, 45]

/** Does the program copy the arrow at phi onto a fresh 0? */
function copiesArrow(gates, phi) {
  return sameStateN(runAny(productN([phi, 0]), gates), productN([phi, phi]))
}

export function TryAnything({ complete, done, turn = 45, revealAfter = 3 }) {
  const [gates, setGates] = useState([])
  const [view, setView] = useState(2)
  const [checked, setChecked] = useState(null)
  const [fails, setFails] = useState(0)
  const [shown, setShown] = useState(done)
  const phi = TEST_ARROWS[view]
  const result = useMemo(() => runAny(productN([phi, 0]), gates), [phi, gates])
  function check() {
    const verdicts = TEST_ARROWS.map((a) => copiesArrow(gates, a))
    setChecked(verdicts)
    if (verdicts.every(Boolean)) complete()
    else setFails(fails + 1)
  }
  function reveal() {
    setShown(true)
    complete()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: one program that turns <b>every</b> arrow and a fresh 0 into two copies of that arrow</p>
      <div className="qpc-picker" role="group" aria-label="Which test arrow to show">
        {TEST_ARROWS.map((a, i) => (
          <button key={a} type="button" className={`qpc-gate-btn${view === i ? ' is-on' : ''}`} aria-pressed={view === i} onClick={() => setView(i)}>
            Arrow at {a}°
          </button>
        ))}
      </div>
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">Your program on the arrow at {phi}°</p>
          <BarsN state={result} label={`Your program on the arrow at ${phi} degrees`} />
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">Two copies of it</p>
          <BarsN state={productN([phi, phi])} label={`Two copies of the arrow at ${phi} degrees`} />
        </div>
      </div>
      <GateLabN
        n={2}
        single={['X', 'Z', 'H']}
        turns={[turn]}
        goal={() => false}
        showBars={false}
        startLabel="|arrow, 0⟩"
        onChange={(next) => {
          setGates(next)
          setChecked(null)
        }}
      />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={check} disabled={shown}>Check on all three arrows</button>
        {fails >= revealAfter && !shown && (
          <button type="button" className="btn-secondary" onClick={reveal}>Show me why</button>
        )}
      </div>
      {checked && (
        <ul className="qpc-checklist" aria-label="The three test arrows">
          {TEST_ARROWS.map((a, i) => (
            <li key={a} className={checked[i] ? 'is-done' : ''}>
              Arrow at {a}°: {checked[i] ? 'copied' : 'not copied'}
            </li>
          ))}
        </ul>
      )}
      {checked && !shown && !checked.every(Boolean) && (
        <p className="qpc-feedback is-wrong">
          <b>Not every arrow.</b> {fails < revealAfter ? 'Change the program and check again.' : 'Try once more, or ask why.'}
        </p>
      )}
      {shown && (
        <p className="qpc-feedback is-right">
          <b>No program can do it.</b> Any program that copies 0 and 1 sends 00 to 00 and 10 to 11. The arrow at 45°
          is a piece along 0 plus a piece along 1, and gates act on each piece separately, so it lands on 00 plus 11:
          the agreeing pair, not two copies.
        </p>
      )}
    </div>
  )
}

/* ── 6. The gap between the copied pieces and two copies ─── */
export function CopyGap({ complete, done, start = 45 }) {
  const [phi, setPhi] = useState(done ? 0 : start)
  const [closed, setClosed] = useState(done)
  const made = cnotCopy(phi)
  const wanted = twoCopies(phi)
  const gap = gapOf(made, wanted)
  function onChange(e) {
    const v = Number(e.target.value)
    setPhi(v)
    if (!closed && gapOf(cnotCopy(v), twoCopies(v)) < 0.005) {
      setClosed(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor="qpc-copy-gap">Angle of the arrow</label>
        <input id="qpc-copy-gap" type="range" min={0} max={90} step={1} value={phi} onChange={onChange} />
        <output htmlFor="qpc-copy-gap">{phi}°: largest difference between the bars {gap.toFixed(2)}</output>
      </div>
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">The pieces copied by CNOT</p>
          <BarsN state={made} label="The pieces copied by CNOT" />
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">Two copies of the arrow</p>
          <BarsN state={wanted} label="Two copies of the arrow" />
        </div>
      </div>
    </div>
  )
}
