import { useState } from 'react'
import { sameArrow } from '../../../lib/qpathQubit'
import { applyGateN, arrowOf, measureOneN } from '../../../lib/qpathMany'
import { beforeMeasure, cnotN, makePair, startState, teleportOnce } from '../../../lib/qpathTeleport'
import BarsN from '../player/BarsN'
import CircuitDiagram from '../player/CircuitDiagram'
import { Outcome } from '../player/Counts'
import QubitDial from '../player/QubitDial'

// The interactive figures of Q-Path chapter 13, one per step that needs one.
// The steps themselves (copy, order, tasks) are in Teleportation.jsx. Three
// qubits: the message (qubit 0, Alice's arrow to send), Alice's half of the
// pair (qubit 1) and Bob's half (qubit 2). Every number comes from
// lib/qpathTeleport.js, which runs on lib/qpathMany.js.

const WIRES = ['Message', 'Alice', 'Bob']
const H1 = { kind: 'H', on: 1 }
const CNOT_12 = { kind: 'CNOT', control: 1, target: 2 }
const CNOT_01 = { kind: 'CNOT', control: 0, target: 1 }
const H0 = { kind: 'H', on: 0 }
const fmt = (a) => `${Math.round(a)}°`

/** Measure Alice's two qubits: her two bits and the state of all three afterwards. */
function aliceMeasures(state, random) {
  const m0 = measureOneN(state, 0, random)
  const m1 = measureOneN(m0.after, 1, random)
  return { bits: [m0.outcome, m1.outcome], after: m1.after }
}

function Order() {
  return <p className="qpc-caption">Each pattern reads message, Alice, Bob, left to right.</p>
}

/* ── 2. Make the pair between Alice and Bob ──────────────── */
export function MakePair({ complete, done, phi = 30 }) {
  const [made, setMade] = useState(done)
  const state = made ? makePair(startState(phi)) : startState(phi)
  function make() {
    setMade(true)
    complete()
  }
  return (
    <div className="qpc-stack">
      <CircuitDiagram n={3} gates={[H1, CNOT_12]} cursor={made ? null : 0} labels={WIRES} label="H on Alice's qubit, then CNOT from Alice to Bob" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={make} disabled={made}>Make the pair</button>
      </div>
      <BarsN state={state} label="The three qubits" />
      <Order />
    </div>
  )
}

/* ── 3. Alice ties the message to her half ───────────────── */
export function EntangleMessage({ complete, done, phi = 30 }) {
  const [step, setStep] = useState(done ? 2 : 0)
  let state = makePair(startState(phi))
  if (step >= 1) state = cnotN(state, 0, 1)
  if (step >= 2) state = applyGateN(state, H0)
  function press(next) {
    setStep(next)
    if (next === 2) complete()
  }
  return (
    <div className="qpc-stack">
      <CircuitDiagram n={3} gates={[H1, CNOT_12, CNOT_01, H0]} cursor={2 + step} labels={WIRES} label="The pair, then CNOT from the message to Alice, then H on the message" />
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={() => press(1)} disabled={step !== 0}>CNOT message to Alice</button>
        <button type="button" className="qpc-gate-btn" onClick={() => press(2)} disabled={step !== 1}>H on the message</button>
      </div>
      <BarsN state={state} label="The three qubits" />
      <Order />
    </div>
  )
}

/* ── 4. Alice measures her two qubits ────────────────────── */
export function AliceMeasures({ complete, phi = 30, random = Math.random }) {
  const [result, setResult] = useState(null)
  const [n, setN] = useState(0)
  const state = result ? result.after : beforeMeasure(phi)
  const bob = result ? arrowOf(result.after, 2) : null
  function measure() {
    setResult(aliceMeasures(beforeMeasure(phi), random))
    setN(n + 1)
    complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-switch-row" style={{ justifyContent: 'center' }}>
        {[0, 1].map((i) => (
          <div key={i} className="qpc-center">
            <p className="qpc-twin-name">{i === 0 ? 'Message' : 'Alice'}</p>
            <Outcome value={result ? result.bits[i] : null} n={n} />
          </div>
        ))}
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measure} disabled={result !== null}>Measure Alice's two qubits</button>
        <button type="button" className="btn-secondary" onClick={() => setResult(null)} disabled={result === null}>Start again</button>
      </div>
      <div className="qpc-two-dials">
        <div className="qpc-center">
          <p className="qpc-twin-name">The message Alice had</p>
          <QubitDial angle={phi} odds label={`The message, an arrow at ${phi} degrees`} />
        </div>
        <div className="qpc-center">
          <p className="qpc-twin-name">Bob's qubit</p>
          {bob === null ? (
            <p className="qpc-caption">No arrow of its own yet: it is tied to the other two.</p>
          ) : (
            <QubitDial angle={bob} odds label={`Bob's qubit, an arrow at ${Math.round(bob)} degrees`} />
          )}
        </div>
      </div>
      <BarsN state={state} label="The three qubits" />
      {result && (
        <p className="qpc-caption">
          Bits {result.bits.join('')}. Bob's arrow is at {fmt(bob)}
          {sameArrow(bob, phi) ? ', the message itself.' : `, a twisted version of the ${fmt(phi)} message.`}
        </p>
      )}
    </div>
  )
}

/* ── 6. Bob fixes his arrow ──────────────────────────────── */
export function FixIt({ complete, phi = 30, random = Math.random }) {
  const [round, setRound] = useState(() => ({ ...aliceMeasures(beforeMeasure(phi), random), gates: [] }))
  const state = round.gates.reduce((s, g) => applyGateN(s, { kind: g, on: 2 }), round.after)
  const bob = arrowOf(state, 2)
  const matches = bob !== null && sameArrow(bob, phi)
  function apply(g) {
    const gates = [...round.gates, g]
    setRound({ ...round, gates })
    const next = gates.reduce((s, k) => applyGateN(s, { kind: k, on: 2 }), round.after)
    const a = arrowOf(next, 2)
    if (a !== null && sameArrow(a, phi)) complete()
  }
  function retry() {
    setRound({ ...aliceMeasures(beforeMeasure(phi), random), gates: [] })
  }
  const needsNothing = round.gates.length === 0 && matches
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Alice's two bits: <b>{round.bits.join('')}</b>. Goal: Bob's arrow at {fmt(phi)}, the message</p>
      <div className="qpc-two-dials">
        <div className="qpc-center">
          <p className="qpc-twin-name">The message Alice had</p>
          <QubitDial angle={phi} label={`The message, an arrow at ${phi} degrees`} />
        </div>
        <div className="qpc-center">
          <p className="qpc-twin-name">Bob's qubit</p>
          <QubitDial angle={bob} label={`Bob's qubit, an arrow at ${Math.round(bob)} degrees`} />
        </div>
      </div>
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={() => apply('X')} disabled={matches} aria-label="X on Bob's qubit">X</button>
        <button type="button" className="qpc-gate-btn" onClick={() => apply('Z')} disabled={matches} aria-label="Z on Bob's qubit">Z</button>
        <button type="button" className="btn-secondary" onClick={retry}>Retry</button>
      </div>
      <p className="qpc-caption">
        Bob's gates so far: <span className="qpc-tally">{round.gates.join(' ') || 'none'}</span>
      </p>
      {needsNothing && (
        <p className="qpc-feedback is-wrong">
          <b>Already there.</b> With bits 00 Bob's arrow is the message with no fix at all. Press Retry for bits that
          need one.
        </p>
      )}
      {matches && round.gates.length > 0 && (
        <p className="qpc-feedback is-right">
          <b>Done.</b> Bits {round.bits.join('')}, fixed with {round.gates.join(' then ')}.
        </p>
      )}
    </div>
  )
}

/* ── 7. Ten teleports with the fix rule ──────────────────── */
export function TenTeleports({ complete, runs = 10, random = Math.random }) {
  const [rows, setRows] = useState([])
  function run() {
    const next = Array.from({ length: runs }, () => {
      const phi = Math.round(random() * 178) - 89
      const r = teleportOnce(phi, random)
      return { phi, ...r, message: arrowOf(r.afterFix, 0) }
    })
    setRows(next)
    if (next.length >= runs && next.every((r) => r.matches)) complete()
  }
  const matched = rows.filter((r) => r.matches).length
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Teleport {runs} arrows</button>
      </div>
      {rows.length > 0 && (
        <>
          <table className="qpc-table">
            <thead>
              <tr>
                <th scope="col">Sent</th>
                <th scope="col">Bits</th>
                <th scope="col">Bob before</th>
                <th scope="col">Bob after the fix</th>
                <th scope="col">Message qubit now</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={r.matches ? 'is-kept' : 'is-error'}>
                  <td>{fmt(r.phi)}</td>
                  <td>{r.bits.join('')}</td>
                  <td>{fmt(r.bobRaw)}</td>
                  <td>{fmt(r.bobFixed)}</td>
                  <td>{sameArrow(r.message, 0) ? '|0⟩' : '|1⟩'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="qpc-caption">
            <span className="qpc-tally">{matched} of {rows.length}</span> arrived as sent.
          </p>
        </>
      )}
    </div>
  )
}
