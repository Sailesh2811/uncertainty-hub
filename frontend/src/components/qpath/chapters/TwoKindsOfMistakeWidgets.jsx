import { useRef, useState } from 'react'
import { NORTH, QUESTIONS, applyGateB, sampleAlong } from '../../../lib/qpathBloch'
import { applyGateM, majorityVote, sampleN, zerosN } from '../../../lib/qpathMany'
import { runAny } from '../../../lib/qpathGates'
import BarsN from '../player/BarsN'
import Counts from '../player/Counts'
import Globe, { GlobeOdds } from '../player/Globe'
import { ProgramStripN } from '../player/GateLabN'

// The interactive figures of Q-Path error-correction chapter 1, one per step
// that needs one. The steps themselves are in TwoKindsOfMistake.jsx. A
// qubit has two kinds of mistake: a bit flip (X, a half turn about the front
// axis, lib/qpathBloch.js) and a sign flip (Z, a half turn about the pole
// axis). Three copies (lib/qpathMany.js, n = 3) catch the first and miss the
// second, until they are stored sideways. Counts are measured answers, so
// they go through Counts and take --signal; bars are computed, so they are ink.

const byKey = (k) => QUESTIONS.find((q) => q.key === k)

/** The encoded state of three copies: the arrow at 30 degrees spread by two CNOTs. */
const ENCODE = [
  { kind: 'RY', on: 0, theta: 30 },
  { kind: 'CNOT', control: 0, target: 1 },
  { kind: 'CNOT', control: 0, target: 2 },
]
const encoded = () => runAny(zerosN(3), ENCODE)
const HALL = [0, 1, 2].map((on) => ({ kind: 'H', on }))

/** Calls `complete` once, however often the predicate holds afterwards. */
function useOnce(complete) {
  const fired = useRef(false)
  return () => {
    if (fired.current) return
    fired.current = true
    complete?.()
  }
}

const ERRORS = [
  { key: 'none', name: 'No error' },
  { key: 'X', name: 'Bit flip (X)' },
  { key: 'Z', name: 'Sign flip (Z)' },
]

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

/* ── 1, 2, 4. Put a mistake on the point and ask a question ── */
export function ErrorAsk({ complete, start = NORTH, startName = 'north pole', want = { error: 'X', key: 'z' }, allowed = ['z'], shots = 20 }) {
  const once = useOnce(complete)
  const [error, setError] = useState('none')
  const [key, setKey] = useState(allowed[0])
  const [counts, setCounts] = useState(null)
  const q = byKey(key)
  const p = error === 'none' ? start : applyGateB(start, { kind: error })
  function pickError(e) {
    setError(e)
    setCounts(null)
  }
  function pickQuestion(k) {
    setKey(k)
    setCounts(null)
  }
  function ask() {
    setCounts(sampleAlong(p, q.axis, shots))
    if (error === want.error && key === want.key) once()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe
          point={p}
          ghost={error === 'none' ? null : start}
          axis={q.axis}
          axisLabel={q.name}
          labels={['north', 'south', 'front', 'back']}
          label={`The qubit, which started at the ${startName}${error === 'none' ? '' : `, after a ${error === 'X' ? 'bit' : 'sign'} flip`}`}
        />
        <div className="qpc-panel">
          <Picker items={ERRORS} value={error} onChange={pickError} label="The mistake" />
          {allowed.length > 1 && (
            <Picker items={QUESTIONS.filter((x) => allowed.includes(x.key)).map((x) => ({ key: x.key, name: x.name }))} value={key} onChange={pickQuestion} label="The question to ask" />
          )}
          <GlobeOdds point={p} axis={q.axis} plus={q.plus} minus={q.minus} label={q.name} />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={ask}>Ask {shots} copies</button>
          </div>
          <Counts rows={[{ key: q.plus, n: counts?.plus ?? 0 }, { key: q.minus, n: counts?.minus ?? 0 }]} label={`${q.name}, ${shots} answers`} />
          <p className="qpc-caption">
            {error === 'none' ? 'The faint point will mark where the qubit was before the mistake.' : 'The faint point is where the qubit was before the mistake.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 5. Three copies do not see a sign flip ──────────────── */
const COPY_FLIPS = [
  { key: 'none', name: 'No error' },
  { key: '0', name: 'Sign flip on copy 1' },
  { key: '1', name: 'Sign flip on copy 2' },
  { key: '2', name: 'Sign flip on copy 3' },
]
const twoRows = (c) => [{ key: '000', n: c?.['000'] ?? 0 }, { key: '111', n: c?.['111'] ?? 0 }]

export function VoteBars({ complete, shots = 100, random = Math.random }) {
  const once = useOnce(complete)
  const [flip, setFlip] = useState('none')
  const [clean, setClean] = useState(null)
  const [hit, setHit] = useState(null)
  const state = flip === 'none' ? encoded() : applyGateM(encoded(), { kind: 'Z', on: Number(flip) })
  function measure() {
    const counts = sampleN(state, shots, random)
    if (flip === 'none') {
      setClean(counts)
      if (hit) once()
    } else {
      setHit(counts)
      if (clean) once()
    }
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} label={flip === 'none' ? 'The three copies' : `The three copies after a sign flip on copy ${Number(flip) + 1}`} />
      <Picker items={COPY_FLIPS} value={flip} onChange={setFlip} label="The mistake" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measure}>Measure {shots} copies</button>
      </div>
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">No error</p>
          <Counts rows={twoRows(clean)} label={`No error, ${shots} readings`} />
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">With a sign flip</p>
          <Counts rows={twoRows(hit)} label={`With a sign flip, ${shots} readings`} />
        </div>
      </div>
    </div>
  )
}

/* ── 7. Store the copies sideways and vote ───────────────── */
export function SidewaysVote({ complete, random = Math.random }) {
  const once = useOnce(complete)
  const [flip, setFlip] = useState('none')
  const [read, setRead] = useState(null)
  const error = flip === 'none' ? [] : [{ kind: 'Z', on: Number(flip), label: `Sign flip on copy ${Number(flip) + 1}` }]
  const gates = [...HALL.map((g) => ({ ...g, label: `H on copy ${g.on + 1}` })), ...error, ...HALL.map((g) => ({ ...g, label: `H on copy ${g.on + 1}` }))]
  const state = runAny(encoded(), gates)
  function pick(k) {
    setFlip(k)
    setRead(null)
  }
  function readAll() {
    const counts = sampleN(state, 1, random)
    const pattern = Object.keys(counts).find((k) => counts[k] === 1)
    const bits = pattern.split('').map(Number)
    const vote = majorityVote(bits)
    const odd = bits.findIndex((b) => b !== vote)
    setRead({ pattern, vote, odd, flip })
    if (flip !== 'none' && odd === Number(flip)) once()
  }
  return (
    <div className="qpc-stack">
      <Picker items={COPY_FLIPS} value={flip} onChange={pick} label="The mistake, while the copies are sideways" />
      <ProgramStripN gates={gates} start="three copies" label="The program" />
      <BarsN state={state} label="The three copies after turning back" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={readAll}>Read the three copies</button>
      </div>
      {read && (
        <p className="qpc-readout" aria-label={`Read ${read.pattern}, the vote says ${read.vote}${read.odd >= 0 ? `, the odd copy out is copy ${read.odd + 1}` : ', no copy disagrees'}`}>
          <span>Read: <b className="qpc-tally">{read.pattern}</b></span>
          <span>Vote: <b>{read.vote}</b></span>
          <span>Odd copy out: <b>{read.odd >= 0 ? `copy ${read.odd + 1}` : 'none'}</b></span>
        </p>
      )}
    </div>
  )
}

