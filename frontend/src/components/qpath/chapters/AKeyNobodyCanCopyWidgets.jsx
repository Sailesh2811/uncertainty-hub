import { useState } from 'react'
import { checkKey, ketOf, measure, prepare, probZero, runBB84 } from '../../../lib/quantum/bb84'
import { stringOf, xorBits } from '../../../lib/quantum/qkdAttacks'
import { BACK, FRONT, NORTH, SOUTH } from '../../../lib/qpathBloch'
import { BitSwitch } from '../player/Bits'
import Counts from '../player/Counts'
import Globe, { GlobeOdds } from '../player/Globe'

// The interactive figures of the cryptography track, chapter 1 (a key
// nobody can copy). The steps are in AKeyNobodyCanCopy.jsx. Every qubit is
// prepared, sent and measured by lib/quantum/bb84.js (the BB84 project's own
// module, two real amplitudes and the Born rule), and the one-time pad is
// lib/quantum/qkdAttacks.js::xorBits. Bob's measured bits are measured
// answers, so they take --signal; everything else is ink.

/** The two questions, named the way unit 2 named them. */
const BASIS_NAME = { Z: 'Up or down', X: 'Front or back' }
const BASIS_SHORT = { Z: 'up/down', X: 'front/back' }

/** Where each of the four states sits on the globe. */
const POINT = { Z0: NORTH, Z1: SOUTH, X0: FRONT, X1: BACK }
const pointOf = (bit, basis) => POINT[`${basis}${bit}`]

export function BasisPicker({ value, onChange, label = 'The question' }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {['Z', 'X'].map((b) => (
        <button key={b} type="button" className={`qpc-gate-btn${value === b ? ' is-on' : ''}`} aria-pressed={value === b} onClick={() => onChange(b)}>
          {BASIS_NAME[b]}
        </button>
      ))}
    </div>
  )
}

/* ── 1. Four states, two questions ───────────────────────── */
const FOUR = [
  { bit: 0, basis: 'Z' },
  { bit: 1, basis: 'Z' },
  { bit: 0, basis: 'X' },
  { bit: 1, basis: 'X' },
]

export function FourStates({ complete, shots = 20, random = Math.random }) {
  const [state, setState] = useState(FOUR[0])
  const [q, setQ] = useState('Z')
  const [counts, setCounts] = useState(null)
  const [seen, setSeen] = useState({ match: false, cross: false })
  const p0 = probZero(prepare(state.bit, state.basis), q)
  function pickState(s) {
    setState(s)
    setCounts(null)
  }
  function pickQ(b) {
    setQ(b)
    setCounts(null)
  }
  function ask() {
    const s = prepare(state.bit, state.basis)
    let zeros = 0
    for (let i = 0; i < shots; i++) if (measure(s, q, random) === 0) zeros++
    setCounts({ zeros, ones: shots - zeros })
    const next = { ...seen, [state.basis === q ? 'match' : 'cross']: true }
    setSeen(next)
    if (next.match && next.cross && !(seen.match && seen.cross)) complete()
  }
  const axis = q === 'Z' ? NORTH : FRONT
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={pointOf(state.bit, state.basis)} axis={axis} axisLabel={BASIS_NAME[q]} labels={['north', 'south', 'front', 'back']} label={`The qubit at ${ketOf(state.bit, state.basis)}`} />
        <div className="qpc-panel">
          <div className="qpc-picker" role="group" aria-label="The state Alice sends">
            {FOUR.map((s) => {
              const on = s.bit === state.bit && s.basis === state.basis
              return (
                <button key={`${s.basis}${s.bit}`} type="button" className={`qpc-gate-btn${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => pickState(s)}>
                  {ketOf(s.bit, s.basis)}
                </button>
              )
            })}
          </div>
          <BasisPicker value={q} onChange={pickQ} />
          <GlobeOdds point={pointOf(state.bit, state.basis)} axis={axis} plus="0" minus="1" label={BASIS_NAME[q]} />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={ask}>Ask {shots} copies</button>
          </div>
          <Counts zeros={counts?.zeros ?? 0} ones={counts?.ones ?? 0} label={`${BASIS_NAME[q]}, ${shots} answers`} />
          <p className="qpc-caption">
            {counts === null
              ? 'Try a state with its own question, then with the other one.'
              : p0 === 1 || p0 === 0
                ? 'The state matches the question: the answer is certain, and it is the bit.'
                : 'The state belongs to the other question: the answer is a fair coin.'}
          </p>
          <p className="qpc-fineprint">
            Matching pair asked: {seen.match ? 'yes' : 'not yet'}. Mismatched pair asked: {seen.cross ? 'yes' : 'not yet'}.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. Send one qubit at a time ─────────────────────────── */
export function KeyTable({ rows, showBases = true, sifted = false, label = 'The key table' }) {
  return (
    <table className="qpc-table" aria-label={label}>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Alice's bit</th>
          {showBases && <th scope="col">Alice asks</th>}
          {showBases && <th scope="col">Bob asks</th>}
          <th scope="col">Bob reads</th>
          {sifted && <th scope="col">Kept</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const match = r.aBasis === r.bBasis
          const cls = sifted ? (match ? (r.aBit !== r.bBit ? 'is-error' : 'is-kept') : 'is-dropped') : (showBases && match ? 'is-kept' : '')
          return (
            <tr key={i} className={cls}>
              <td>{i + 1}</td>
              <td>{r.aBit}</td>
              {showBases && <td>{BASIS_SHORT[r.aBasis]}</td>}
              {showBases && <td>{BASIS_SHORT[r.bBasis]}</td>}
              <td className="is-measured">{r.bBit}</td>
              {sifted && <td>{match ? 'yes' : 'no'}</td>}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function SendOne({ complete, need = 2, random = Math.random }) {
  const [aBit, setABit] = useState(0)
  const [aBasis, setABasis] = useState('Z')
  const [bBasis, setBBasis] = useState('Z')
  const [rows, setRows] = useState([])
  const matched = rows.filter((r) => r.aBasis === r.bBasis).length
  const crossed = rows.length - matched
  const ok = (m, c) => m >= need && c >= need
  function send() {
    const bBit = measure(prepare(aBit, aBasis), bBasis, random)
    const next = [...rows, { aBit, aBasis, bBasis, bBit }]
    setRows(next)
    const m = next.filter((r) => r.aBasis === r.bBasis).length
    if (ok(m, next.length - m) && !ok(matched, crossed)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div className="qpc-panel">
          <p className="qpc-twin-name">Alice</p>
          <BitSwitch value={aBit} onToggle={() => setABit(aBit ^ 1)} label="Alice's bit" size="md" />
          <BasisPicker value={aBasis} onChange={setABasis} label="Alice's question" />
          <p className="qpc-caption">She sends {ketOf(aBit, aBasis)}.</p>
        </div>
        <div className="qpc-panel">
          <p className="qpc-twin-name">Bob</p>
          <BasisPicker value={bBasis} onChange={setBBasis} label="Bob's question" />
        </div>
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={send}>Send the qubit</button>
      </div>
      <p className="qpc-goal">
        Goal: <b>{need}</b> rows with the same question and <b>{need}</b> with different ones. So far {matched} and {crossed}.
      </p>
      {rows.length > 0 && <KeyTable rows={rows} />}
    </div>
  )
}

/* ── 4. Sift: send, announce, keep ───────────────────────── */
export function Sift({ complete, n = 20, random = Math.random }) {
  const [rows, setRows] = useState(null)
  const [stage, setStage] = useState(0) // 0 nothing, 1 sent, 2 announced, 3 kept
  function send() {
    setRows(runBB84(n, {}, random))
    setStage(1)
  }
  function announce() {
    setStage(2)
  }
  function keep() {
    setStage(3)
    complete()
  }
  const kept = rows ? rows.filter((r) => r.kept) : []
  const agree = kept.filter((r) => r.aBit === r.bBit).length
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={send} disabled={stage !== 0}>Send {n}</button>
        <button type="button" className="btn-secondary" onClick={announce} disabled={stage !== 1}>Announce bases</button>
        <button type="button" className="btn-secondary" onClick={keep} disabled={stage !== 2}>Keep matches</button>
      </div>
      {rows && <KeyTable rows={rows} showBases={stage >= 2} sifted={stage >= 3} label={`${n} qubits sent`} />}
      {stage === 1 && <p className="qpc-caption">Each kept their own question to themselves while the qubits flew. Now they say the questions out loud.</p>}
      {stage === 2 && <p className="qpc-caption">The shaded rows are the ones where both asked the same question.</p>}
      {stage === 3 && (
        <p className="qpc-readout" aria-live="polite">
          <span>Sent <b>{n}</b></span>
          <span>Kept <b>{kept.length}</b></span>
          <span>Kept bits that agree <b>{agree} of {kept.length}</b></span>
        </p>
      )}
    </div>
  )
}

/* ── 6. Spend a third to check ───────────────────────────── */
export function SpotCheck({ complete, n = 60, fraction = 1 / 3, random = Math.random }) {
  const [rows, setRows] = useState(null)
  const [result, setResult] = useState(null)
  function send() {
    setRows(runBB84(n, {}, random))
    setResult(null)
  }
  function compare() {
    const r = checkKey(rows, fraction)
    setResult(r)
    if (r.sampled > 0 && r.sampleErrors === 0) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={send}>{rows ? `Send ${n} again` : `Send ${n}`}</button>
        <button type="button" className="btn-secondary" onClick={compare} disabled={!rows || result !== null}>Compare a third out loud</button>
      </div>
      {rows && !result && <p className="qpc-caption">{rows.filter((r) => r.kept).length} bits survived sifting. Now compare a third of them in public.</p>}
      {result && (
        <>
          <p className="qpc-readout" aria-live="polite">
            <span>Kept after sifting <b>{result.sifted}</b></span>
            <span>Compared and thrown away <b>{result.sampled}</b></span>
            <span>Disagreements <b>{result.sampleErrors}</b></span>
            <span>Left for the key <b>{result.kept}</b></span>
          </p>
          <p className="qpc-caption">
            {result.sampled === 0
              ? 'None of the kept bits fell in the sample this time. Send again.'
              : result.sampleErrors === 0
                ? 'Every compared bit agrees. Nobody disturbed the qubits on the way.'
                : 'Some compared bits disagree.'}
          </p>
        </>
      )}
    </div>
  )
}

/* ── 7. The one-time pad ─────────────────────────────────── */
const MESSAGE = [0, 1, 0, 0, 1, 0, 0, 0] // the letter H in ASCII
const PAD_KEY = [1, 0, 1, 1, 0, 1, 1, 0]

function BitStrip({ bits, label }) {
  return (
    <div className="qpc-stack">
      <p className="qpc-twin-name">{label}</p>
      <div className="qpc-strip" role="img" aria-label={`${label}: ${stringOf(bits)}`}>
        {bits.map((b, i) => <span key={i} className="qpc-strip-cell">{b}</span>)}
      </div>
    </div>
  )
}

export function OneTimePad({ complete, message = MESSAGE, padKey = PAD_KEY }) {
  const [locked, setLocked] = useState(null)
  const [opened, setOpened] = useState(null)
  function lock() {
    setLocked(xorBits(message, padKey))
    setOpened(null)
  }
  function unlock() {
    const back = xorBits(locked, padKey)
    setOpened(back)
    if (stringOf(back) === stringOf(message)) complete()
  }
  return (
    <div className="qpc-stack">
      <BitStrip bits={message} label="Alice's message (the letter H)" />
      <BitStrip bits={padKey} label="The shared key" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={lock}>Lock</button>
        <button type="button" className="btn-secondary" onClick={unlock} disabled={!locked}>Unlock</button>
      </div>
      {locked && <BitStrip bits={locked} label="What travels in public" />}
      {opened && <BitStrip bits={opened} label="What Bob gets back" />}
      <p className="qpc-caption">
        {opened
          ? 'Flipping the same bits twice puts them back. Without the key, the public line is any 8 bits at all.'
          : 'Lock flips each message bit where the key has a 1. Unlock does it again.'}
      </p>
    </div>
  )
}

