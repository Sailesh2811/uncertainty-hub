import { useState } from 'react'
import { basisN, patternsN, probsN, runProgramN, zerosN } from '../../../lib/qpathMany'
import { sampleWithReadout, smear, unsmearOne } from '../../../lib/qpathNoise'
import Counts from '../player/Counts'

// The interactive figures of Q-Path chapter 19, one per step that needs one.
// The steps themselves (copy, order, tasks) are in ReadErrors.jsx. The state
// is always right; the reading is not: lib/qpathNoise.js::sampleWithReadout
// misreads a true 0 as 1 with chance e0 and a true 1 as 0 with chance e1,
// and unsmearOne undoes that on the average. Counts of readings go through
// Counts, which takes --signal; every other number is printed in ink.

const pct = (x) => Math.round(x * 100)
const pct1 = (x) => (x * 100).toFixed(1)

/** A one-qubit state whose chance of 1 is `p1`, with real amplitudes. */
function stateWithChance(p1) {
  return [Math.sqrt(1 - p1), Math.sqrt(p1)]
}

/* ── 1. Read a qubit that is |0> for certain ─────────────── */
export function ReadZeros({ complete, e0 = 0.05, e1 = 0.1, shots = 100, random = Math.random }) {
  const [counts, setCounts] = useState(null)
  const [runs, setRuns] = useState(0)
  function read() {
    setCounts(sampleWithReadout(basisN(1, '0'), shots, e0, e1, random))
    if (runs === 0) complete()
    setRuns(runs + 1)
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">The qubit is prepared as <b>|0⟩</b> every time. Its chance of 1 is exactly 0.</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={read}>Measure {shots}</button>
      </div>
      <Counts zeros={counts?.['0'] ?? 0} ones={counts?.['1'] ?? 0} label={`${shots} readings of |0⟩`} />
      <p className="qpc-caption">
        {counts === null
          ? 'Each press prepares a fresh |0⟩ and reads it, a hundred times.'
          : `${counts['1']} of the ${shots} readings said 1, from a qubit that could only be 0.`}
      </p>
    </div>
  )
}

/* ── 3. Measure the spill both ways ──────────────────────── */
function SpillSide({ prepared, counts, shots, onRun }) {
  const wrong = counts === null ? null : prepared === '0' ? counts['1'] : counts['0']
  return (
    <div className="qpc-twin">
      <p className="qpc-twin-name">Prepared |{prepared}⟩</p>
      <button type="button" className="btn-primary" onClick={onRun}>Read {shots} of |{prepared}⟩</button>
      <Counts zeros={counts?.['0'] ?? 0} ones={counts?.['1'] ?? 0} label={`${shots} readings of |${prepared}⟩`} />
      <p className="qpc-readout">
        <span>Read wrong: <b>{wrong === null ? '·' : `${pct1(wrong / shots)}%`}</b></span>
      </p>
    </div>
  )
}

export function MeasureSpill({ complete, e0 = 0.05, e1 = 0.1, shots = 1000, random = Math.random }) {
  const [zero, setZero] = useState(null)
  const [one, setOne] = useState(null)
  const [hit, setHit] = useState(false)
  function run(which) {
    const c = sampleWithReadout(basisN(1, which), shots, e0, e1, random)
    const nextZero = which === '0' ? c : zero
    const nextOne = which === '1' ? c : one
    if (which === '0') setZero(c)
    else setOne(c)
    if (nextZero && nextOne && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        <SpillSide prepared="0" counts={zero} shots={shots} onRun={() => run('0')} />
        <SpillSide prepared="1" counts={one} shots={shots} onRun={() => run('1')} />
      </div>
      <p className="qpc-caption">
        {zero && one
          ? `Estimated: a true 0 is read as 1 about ${pct1(zero['1'] / shots)} per cent of the time, and a true 1 is read as 0 about ${pct1(one['0'] / shots)} per cent. The two spills are not the same size.`
          : 'Read both. A state you prepared yourself is the one case where you know what every reading should have said.'}
      </p>
    </div>
  )
}

/* ── 5. Undo the spill ───────────────────────────────────── */
export function Unsmear({ complete, e0 = 0.05, e1 = 0.1, truth = 0.3, shots = 1000, tolerance = 0.03, random = Math.random }) {
  const [ones, setOnes] = useState(0)
  const [total, setTotal] = useState(0)
  const [undone, setUndone] = useState(false)
  const [hit, setHit] = useState(false)
  const read = total > 0 ? ones / total : null
  const fixed = read === null ? null : unsmearOne(read, e0, e1)
  const close = fixed !== null && Math.abs(fixed - truth) <= tolerance
  function check(nextOnes, nextTotal, isUndone) {
    if (!isUndone || nextTotal === 0) return
    const f = unsmearOne(nextOnes / nextTotal, e0, e1)
    if (Math.abs(f - truth) <= tolerance && !hit) {
      setHit(true)
      complete()
    }
  }
  function readMore() {
    const c = sampleWithReadout(stateWithChance(truth), shots, e0, e1, random)
    const nextOnes = ones + c['1']
    const nextTotal = total + shots
    setOnes(nextOnes)
    setTotal(nextTotal)
    check(nextOnes, nextTotal, undone)
  }
  function undo() {
    setUndone(true)
    check(ones, total, true)
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">A hidden state. Goal: an estimate of its chance of 1 within <b>{pct(tolerance)}</b> points of the truth</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={readMore}>Read {shots} more</button>
        <button type="button" className="btn-secondary" onClick={undo} disabled={total === 0 || undone}>Undo the spill</button>
      </div>
      <Counts zeros={total - ones} ones={ones} label={`${total} readings of the hidden state`} />
      <p
        className="qpc-readout"
        aria-label={read === null ? 'Nothing read yet' : `Read chance of 1: ${pct1(read)} per cent${undone ? `, after undoing the spill: ${pct1(fixed)} per cent` : ''}`}
      >
        <span>Read chance of 1: <b>{read === null ? '·' : `${pct1(read)}%`}</b></span>
        <span>After undoing the spill: <b>{undone && fixed !== null ? `${pct1(fixed)}%` : '·'}</b></span>
      </p>
      <p className="qpc-caption">
        The undo: subtract the 0s that spilled up ({pct1(e0)}%), then divide by what a true 1 keeps (1 minus both spills, {pct1(1 - e0 - e1)}%).
      </p>
      {undone && close && (
        <p className="qpc-feedback is-right"><b>Within {pct(tolerance)} points.</b> The hidden chance of 1 was {pct(truth)} per cent.</p>
      )}
      {undone && !close && (
        <p className="qpc-feedback is-wrong"><b>Not yet within {pct(tolerance)} points.</b> Read more: the more readings, the steadier the estimate.</p>
      )}
    </div>
  )
}

/* ── 6. The agreeing pair, read with errors ──────────────── */
const PAIR = runProgramN(zerosN(2), [{ kind: 'H', on: 0 }, { kind: 'CNOT', control: 0, target: 1 }]).at(-1)
const PAIR_PATTERNS = patternsN(2)

export function PairReadout({ complete, e = 0.05, shots = 1000, random = Math.random }) {
  const [counts, setCounts] = useState(null)
  const [runs, setRuns] = useState(0)
  const expected = smear(probsN(PAIR), e, e)
  function read() {
    setCounts(sampleWithReadout(PAIR, shots, e, e, random))
    if (runs === 0) complete()
    setRuns(runs + 1)
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">The agreeing pair: 00 or 11, half each, never 01 or 10. Each reading is wrong <b>{pct(e)}</b> times in 100.</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={read}>Read {shots} pairs</button>
      </div>
      <Counts rows={PAIR_PATTERNS.map((p) => ({ key: p, n: counts?.[p] ?? 0 }))} label={`${shots} readings of the agreeing pair`} />
      <p className="qpc-caption">
        {counts === null
          ? 'Press to prepare and read the pair a thousand times.'
          : `${counts['01'] + counts['10']} of ${shots} readings disagree, from a pair that always agrees. The model expects ${pct1(expected[1])} per cent on 01 and ${pct1(expected[2])} per cent on 10.`}
      </p>
    </div>
  )
}
