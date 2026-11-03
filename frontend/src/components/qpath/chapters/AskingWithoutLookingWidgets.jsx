import { useRef, useState } from 'react'
import { applyGateM, measureOneN, probOfN, zerosN } from '../../../lib/qpathMany'
import { runAny } from '../../../lib/qpathGates'
import { locate } from '../../../lib/quantum/bitFlipCode'
import BarsN from '../player/BarsN'
import Lights from '../player/Lights'

// The interactive figures of Q-Path error-correction chapter 2, one per step
// that needs one. The steps are in AskingWithoutLooking.jsx. Three data
// copies (qubits 0 to 2) hold the encoded state of chapter 1 and a fourth
// qubit, the helper (qubit 3), is where a check is read: two CNOTs copy the
// parity of two copies onto it, and only the helper is measured. Everything
// is lib/qpathMany.js at n = 4; the copy a pair of answers names is
// lib/quantum/bitFlipCode.js::locate. A read answer is measured, so the
// lights take --signal; bars are computed, so they are ink.

const HELPER = 3
const ENCODE = [
  { kind: 'RY', on: 0, theta: 30 },
  { kind: 'CNOT', control: 0, target: 1 },
  { kind: 'CNOT', control: 0, target: 2 },
]
const H_DATA = [0, 1, 2].map((on) => ({ kind: 'H', on }))
const COPY = (i) => `copy ${i + 1}`

/** The data copies of a four-qubit state, on the branch where the helper reads `bit`. */
function dataBranch(state, bit) {
  const out = []
  for (let i = 0; i < state.length; i += 2) out.push(state[i + bit])
  const norm = Math.sqrt(out.reduce((s, x) => s + x * x, 0)) || 1
  return out.map((x) => x / norm)
}

/** The data copies, read off the branch the helper is certain of (every check here is certain). */
function dataOf(state) {
  return dataBranch(state, probOfN(state, HELPER, 1) > 0.5 ? 1 : 0)
}

/** One check: CNOTs from two copies to the helper, read it, and reset it to 0. */
function runCheck(state, pair, sideways, random) {
  const wrap = sideways ? pair.map((on) => ({ kind: 'H', on })) : []
  let s = runAny(state, [...wrap, { kind: 'CNOT', control: pair[0], target: HELPER }, { kind: 'CNOT', control: pair[1], target: HELPER }, ...wrap])
  const { outcome, after } = measureOneN(s, HELPER, random)
  s = outcome ? applyGateM(after, { kind: 'X', on: HELPER }) : after
  return { outcome, state: s }
}

/** Both checks of the three copies: copies 1 and 2, then copies 2 and 3. */
function bothChecks(state, sideways, random) {
  const a = runCheck(state, [0, 1], sideways, random)
  const b = runCheck(a.state, [1, 2], sideways, random)
  return [a.outcome, b.outcome]
}

/** Calls `complete` once, however often the predicate holds afterwards. */
function useOnce(complete) {
  const fired = useRef(false)
  return () => {
    if (fired.current) return
    fired.current = true
    complete?.()
  }
}

function Picker({ items, value, onChange, label }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.key} type="button" className={`qpc-gate-btn${value === it.key ? ' is-on' : ''}`} aria-pressed={value === it.key} onClick={() => onChange(it.key)}>
          {it.name}
        </button>
      ))}
    </div>
  )
}

const BIT_FLIPS = [
  { key: 'none', name: 'No flip' },
  { key: '0', name: 'Flip copy 1' },
  { key: '1', name: 'Flip copy 2' },
  { key: '2', name: 'Flip copy 3' },
]
const withFlip = (state, flip) => (flip === 'none' ? state : applyGateM(state, { kind: 'X', on: Number(flip) }))

/* ── 1. Measuring a copy collapses the bars ──────────────── */
export function CollapseDirect({ complete, need = 3, random = Math.random }) {
  const once = useOnce(complete)
  const [state, setState] = useState(() => runAny(zerosN(3), ENCODE))
  const [answers, setAnswers] = useState([])
  function measure() {
    const { outcome, after } = measureOneN(state, 0, random)
    const next = [...answers, outcome]
    setState(after)
    setAnswers(next)
    if (next.length >= need) once()
  }
  function again() {
    setState(runAny(zerosN(3), ENCODE))
    setAnswers([])
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} label="The three copies" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measure}>Measure copy 1</button>
        <button type="button" className="btn-secondary" onClick={again} disabled={answers.length === 0}>Encode again</button>
      </div>
      <p className="qpc-readout" aria-label={answers.length ? `Copy 1 read ${answers.join(', ')}` : 'Copy 1 not read yet'}>
        <span>Copy 1 read: <b className="qpc-tally">{answers.length ? answers.join(' ') : 'nothing yet'}</b></span>
      </p>
      <p className="qpc-caption">
        {answers.length === 0 ? 'Two bars: 0.87 on 000 and 0.50 on 111.' : 'One bar left at full height. The other is gone, and every later reading repeats the first.'}
      </p>
    </div>
  )
}

/* ── 2, 4. Ask the helper instead ────────────────────────── */
export function HelperCheck({ complete, flips = false, want = 'quiet', random = Math.random }) {
  const once = useOnce(complete)
  const [flip, setFlip] = useState('none')
  const [done, setDone] = useState([false, false])
  const [read, setRead] = useState(null)
  const start = withFlip(runAny(zerosN(4), ENCODE), flip)
  const gates = [{ kind: 'CNOT', control: 0, target: HELPER }, { kind: 'CNOT', control: 1, target: HELPER }].filter((_, i) => done[i])
  const state = read ? read.after : runAny(start, gates)
  function pick(k) {
    setFlip(k)
    setDone([false, false])
    setRead(null)
  }
  function cnot(i) {
    if (done[i] || read) return
    const next = done.slice()
    next[i] = true
    setDone(next)
  }
  function readHelper() {
    const { outcome, after } = measureOneN(state, HELPER, random)
    setRead({ outcome, after })
    if ((want === 'quiet' && outcome === 0) || (want === 'lit' && outcome === 1 && flip !== 'none')) once()
  }
  function again() {
    setDone([false, false])
    setRead(null)
  }
  return (
    <div className="qpc-stack">
      {flips && <Picker items={BIT_FLIPS} value={flip} onChange={pick} label="A bit flip before the check" />}
      <BarsN state={dataOf(state)} label="The three copies" />
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => cnot(0)} disabled={done[0] || !!read}>CNOT copy 1 to helper</button>
        <button type="button" className="btn-secondary" onClick={() => cnot(1)} disabled={done[1] || !!read}>CNOT copy 2 to helper</button>
        <button type="button" className="btn-primary" onClick={readHelper} disabled={!done[0] || !done[1] || !!read}>Read the helper</button>
        <button type="button" className="btn-secondary" onClick={again} disabled={!read && !done[0] && !done[1]}>Start again</button>
      </div>
      <Lights lights={[read ? read.outcome : 0]} labels={['Helper: copies 1 and 2']} label={read ? 'The helper, read' : 'The helper, not read yet'} />
      <p className="qpc-caption">
        {!read
          ? 'Run both CNOTs, then read the helper. The copies are never read.'
          : read.outcome === 0
            ? 'The helper read 0: copies 1 and 2 agree. The bars of the copies are exactly as they were.'
            : 'The helper read 1: copies 1 and 2 disagree. Both bars are still there.'}
      </p>
    </div>
  )
}

/* ── 5. Two checks name the copy ─────────────────────────── */
const ROW_NAME = { none: 'No flip', 0: 'Copy 1 flipped', 1: 'Copy 2 flipped', 2: 'Copy 3 flipped' }
const word = (b) => (b ? 'on' : 'off')

export function SyndromeTable({ complete, random = Math.random }) {
  const once = useOnce(complete)
  const [flip, setFlip] = useState('none')
  const [rows, setRows] = useState({})
  const last = rows[flip]
  function run() {
    const [a, b] = bothChecks(withFlip(runAny(zerosN(4), ENCODE), flip), false, random)
    const named = locate(a, b)
    const next = { ...rows, [flip]: { a, b, named } }
    setRows(next)
    if (BIT_FLIPS.every((f) => next[f.key])) once()
  }
  return (
    <div className="qpc-stack">
      <Picker items={BIT_FLIPS} value={flip} onChange={setFlip} label="A bit flip before the checks" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run both checks</button>
      </div>
      <Lights lights={last ? [last.a, last.b] : [0, 0]} labels={['Check A: copies 1 and 2', 'Check B: copies 2 and 3']} label={last ? 'The two checks' : 'The two checks, not run yet'} />
      <table className="qpc-table" aria-label="What the two checks say">
        <thead>
          <tr><th scope="col">Flip</th><th scope="col">Check A</th><th scope="col">Check B</th><th scope="col">The checks name</th></tr>
        </thead>
        <tbody>
          {BIT_FLIPS.map((f) => {
            const r = rows[f.key]
            return (
              <tr key={f.key}>
                <th scope="row">{ROW_NAME[f.key]}</th>
                <td className={r ? 'is-measured' : ''}>{r ? word(r.a) : '·'}</td>
                <td className={r ? 'is-measured' : ''}>{r ? word(r.b) : '·'}</td>
                <td>{r ? (r.named === null ? 'no flip' : COPY(r.named)) : '·'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/* ── 7. The same checks, sideways ────────────────────────── */
const MODES = [
  { key: 'straight', name: 'Straight copies, straight checks' },
  { key: 'sideways', name: 'Sideways copies, sideways checks' },
]
const MISTAKES = [
  { key: 'none', name: 'No error' },
  { key: 'X', name: 'Bit flip on copy 2' },
  { key: 'Z', name: 'Sign flip on copy 2' },
]

export function SidewaysChecks({ complete, random = Math.random }) {
  const once = useOnce(complete)
  const [mode, setMode] = useState('straight')
  const [mistake, setMistake] = useState('Z')
  const [runs, setRuns] = useState({})
  const last = runs[`${mode}-${mistake}`]
  function run() {
    const sideways = mode === 'sideways'
    let s = runAny(zerosN(4), [...ENCODE, ...(sideways ? H_DATA : [])])
    if (mistake !== 'none') s = applyGateM(s, { kind: mistake, on: 1 })
    const lights = bothChecks(s, sideways, random)
    const next = { ...runs, [`${mode}-${mistake}`]: lights }
    setRuns(next)
    const straightZ = next['straight-Z']
    const sidewaysZ = next['sideways-Z']
    if (straightZ && sidewaysZ && straightZ.join('') === '00' && sidewaysZ.join('') === '11') once()
  }
  return (
    <div className="qpc-stack">
      <Picker items={MODES} value={mode} onChange={setMode} label="How the copies are stored and checked" />
      <Picker items={MISTAKES} value={mistake} onChange={setMistake} label="The mistake" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run both checks</button>
      </div>
      <Lights lights={last ?? [0, 0]} labels={['Check A: copies 1 and 2', 'Check B: copies 2 and 3']} label={last ? 'The two checks' : 'The two checks, not run yet'} />
      <table className="qpc-table" aria-label="Every run so far">
        <thead>
          <tr><th scope="col">Checks</th>{MISTAKES.map((m) => <th key={m.key} scope="col">{m.name}</th>)}</tr>
        </thead>
        <tbody>
          {MODES.map((md) => (
            <tr key={md.key}>
              <th scope="row">{md.key === 'straight' ? 'Straight' : 'Sideways'}</th>
              {MISTAKES.map((m) => {
                const r = runs[`${md.key}-${m.key}`]
                return <td key={m.key} className={r ? 'is-measured' : ''}>{r ? r.map(word).join(' ') : '·'}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
