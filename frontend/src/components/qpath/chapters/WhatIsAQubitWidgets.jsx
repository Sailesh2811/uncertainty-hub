import { useState } from 'react'
import { applyH, bitPatterns, measure, probOne, sample } from '../../../lib/qpathQubit'
import { BitSwitch, PatternGrid } from '../player/Bits'
import Choice from '../player/Choice'
import Counts, { Outcome } from '../player/Counts'
import QubitDial from '../player/QubitDial'

// The interactive figures of Q-Path chapter 1, one per step that needs one.
// The steps themselves (copy, order, tasks) are in WhatIsAQubit.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

/* ── 1. One switch ───────────────────────────────────────── */
export function OneSwitch({ complete }) {
  const [value, setValue] = useState(0)
  const [flips, setFlips] = useState(0)
  return (
    <div className="qpc-center">
      <BitSwitch
        value={value}
        onToggle={() => {
          setValue(1 - value)
          const n = flips + 1
          setFlips(n)
          if (n >= 2) complete()
        }}
      />
      <p className="qpc-caption">Flipped {flips} {flips === 1 ? 'time' : 'times'}</p>
    </div>
  )
}

/* ── 3. Three switches, every pattern ────────────────────── */
const PATTERNS_3 = bitPatterns(3)
export function ThreeSwitches({ complete }) {
  const [bits, setBits] = useState([0, 0, 0])
  const [found, setFound] = useState(() => new Set(['000']))
  const current = bits.join('')
  function flip(i) {
    const nextBits = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(nextBits)
    const key = nextBits.join('')
    const nextFound = new Set(found).add(key)
    setFound(nextFound)
    if (nextFound.size === PATTERNS_3.length) complete()
  }
  return (
    <div className="qpc-center">
      <div className="qpc-switch-row">
        {bits.map((b, i) => (
          <BitSwitch key={i} value={b} size="md" label={`Switch ${i + 1}`} onToggle={() => flip(i)} />
        ))}
      </div>
      <PatternGrid patterns={PATTERNS_3} found={found} current={current} />
      <p className="qpc-caption">{found.size} of 8 patterns found</p>
    </div>
  )
}

/* ── 5. Point the arrow ──────────────────────────────────── */
export function PointTheArrow({ complete }) {
  const [angle, setAngle] = useState(30)
  const [hit, setHit] = useState({ zero: false, one: false })
  function onChange(a) {
    setAngle(a)
    const next = { zero: hit.zero || a === 0, one: hit.one || a === 90 }
    if (next.zero !== hit.zero || next.one !== hit.one) setHit(next)
    if (next.zero && next.one) complete()
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} onChange={onChange} marks={[{ angle: 0 }, { angle: 90 }]} label="Qubit arrow, drag to point it" />
      <ul className="qpc-checklist">
        <li className={hit.zero ? 'is-done' : ''}>Point it at {ZERO}<span className="sr-only">{hit.zero ? ' (done)' : ''}</span></li>
        <li className={hit.one ? 'is-done' : ''}>Point it at {ONE}<span className="sr-only">{hit.one ? ' (done)' : ''}</span></li>
      </ul>
    </div>
  )
}

/* ── 6 and 10. Measure one qubit ─────────────────────────── */
export function MeasureOne({ complete, start, needBoth, needInARow }) {
  const [angle, setAngle] = useState(start)
  const [measured, setMeasured] = useState(false)
  const [last, setLast] = useState(null)
  const [count, setCount] = useState(0)
  const [history, setHistory] = useState([])
  const [run, setRun] = useState([])

  function doMeasure() {
    const { outcome, after } = measure(angle)
    setAngle(after)
    setMeasured(true)
    setLast(outcome)
    setCount(count + 1)
    const nextHistory = [...history, outcome]
    const nextRun = [...run, outcome]
    setHistory(nextHistory)
    setRun(nextRun)
    if (needBoth && nextHistory.length >= 4 && nextHistory.includes(0) && nextHistory.includes(1)) complete()
    if (needInARow && nextRun.length >= needInARow) complete()
  }
  function reset() {
    setAngle(start)
    setMeasured(false)
    setLast(null)
    setRun([])
  }

  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} label="The qubit" />
      <div className="qpc-panel">
        <Outcome value={last} n={count} />
        <div className="qpc-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={doMeasure}
            disabled={needBoth && measured}
          >
            Measure
          </button>
          <button type="button" className="btn-secondary" onClick={reset} disabled={!measured}>
            Reset
          </button>
        </div>
        <p className="qpc-caption">
          {needInARow ? 'Since the last reset: ' : 'Answers so far: '}
          <span className="qpc-tally">{(needInARow ? run : history).join(' ') || 'none'}</span>
        </p>
      </div>
    </div>
  )
}

/* ── 7. Shadows set the odds ─────────────────────────────── */
export function ShadowOdds({ complete }) {
  const [angle, setAngle] = useState(20)
  function onChange(a) {
    setAngle(a)
    if (Math.abs(probOne(a) - 0.75) <= 0.02) complete()
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} onChange={onChange} shadows squares odds label="Qubit arrow with its shadows" />
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: a <b>75%</b> chance of 1</p>
        <p className="qpc-caption">
          The <span className="qpc-key-zero">blue</span> square sits on the shadow along {ZERO}. The{' '}
          <span className="qpc-key-one">amber</span> square sits on the shadow along {ONE}.
        </p>
      </div>
    </div>
  )
}

/* ── 9. Predict, then run ────────────────────────────────── */
export function PredictRun({ complete }) {
  const [predicted, setPredicted] = useState(false)
  const [counts, setCounts] = useState({ zeros: 0, ones: 0 })
  function run() {
    setCounts(sample(45, 100))
    if (predicted) complete()
  }
  return (
    <div className="qpc-stack">
      <Choice
        question="This arrow points halfway, at 45 degrees. You measure 100 fresh copies of it. How many answers will be 0?"
        options={['About 25', 'About 50', 'Exactly 50', 'About 75']}
        answer={1}
        hint="The chance of 0 at 45 degrees is a half. And each answer is random, so think about whether it can be exact."
        why="Half the answers on average, but each one is random, so the count wobbles around 50. Run it and see."
        onCorrect={() => setPredicted(true)}
      />
      {predicted && (
        <div className="qpc-dial-layout">
          <QubitDial angle={45} odds label="Arrow at 45 degrees" />
          <div className="qpc-panel">
            <Counts zeros={counts.zeros} ones={counts.ones} label="100 measurements" />
            <button type="button" className="btn-primary" onClick={run}>
              {counts.zeros + counts.ones ? 'Run 100 again' : 'Measure 100 copies'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── 12 and 14. Two arrows ───────────────────────────────── */
function TwinArrow({ start, name, withGate, onProgress }) {
  const [angle, setAngle] = useState(start)
  const [gated, setGated] = useState(false)
  const [counts, setCounts] = useState({ zeros: 0, ones: 0 })
  function gate() {
    setAngle(applyH(angle))
    setGated(true)
    setCounts({ zeros: 0, ones: 0 })
    onProgress({ gated: true, ran: false })
  }
  function run() {
    setCounts(sample(angle, 100))
    onProgress({ gated, ran: true })
  }
  return (
    <div className="qpc-twin">
      <p className="qpc-twin-name">{name}</p>
      <QubitDial angle={angle} mirror={withGate} odds label={`Arrow ${name}`} />
      <div className="qpc-actions">
        {withGate && (
          <button type="button" className="btn-secondary" onClick={gate} disabled={gated}>
            {gated ? 'H applied' : 'Apply H'}
          </button>
        )}
        <button
          type="button"
          className="btn-primary"
          onClick={run}
          disabled={withGate && !gated}
        >
          Measure 100
        </button>
      </div>
      <Counts zeros={counts.zeros} ones={counts.ones} label={`Arrow ${name}, 100 measurements`} />
    </div>
  )
}

export function TwoArrows({ complete, withGate }) {
  const [state, setState] = useState({ A: {}, B: {} })
  function progress(key, p) {
    const next = { ...state, [key]: p }
    setState(next)
    const ok = (s) => s.ran && (!withGate || s.gated)
    if (ok(next.A) && ok(next.B)) complete()
  }
  return (
    <div className="qpc-twins">
      <TwinArrow start={45} name="A" withGate={withGate} onProgress={(p) => progress('A', p)} />
      <TwinArrow start={-45} name="B" withGate={withGate} onProgress={(p) => progress('B', p)} />
    </div>
  )
}

/* ── 15. Puzzle: make H give 1 ───────────────────────────── */
export function MirrorPuzzle({ complete, done }) {
  const [angle, setAngle] = useState(30)
  const [shown, setShown] = useState(30)
  const [tried, setTried] = useState(null)
  const [tries, setTries] = useState(0)

  function tryIt() {
    const after = applyH(angle)
    setShown(after)
    const counts = sample(after, 20)
    const solved = Math.abs(after - 90) <= 3 || Math.abs(after + 90) <= 3
    setTried({ counts, solved })
    setTries(tries + 1)
    if (solved) complete()
  }
  function again() {
    setShown(angle)
    setTried(null)
  }
  const locked = tried !== null

  return (
    <div className="qpc-dial-layout">
      <QubitDial
        angle={locked ? shown : angle}
        onChange={locked ? undefined : (a) => { setAngle(a); setShown(a) }}
        mirror
        label="Set the starting arrow"
      />
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: after H, measuring gives <b>1</b> every time</p>
        {!locked && (
          <button type="button" className="btn-primary" onClick={tryIt}>Apply H and measure 20</button>
        )}
        {locked && (
          <>
            <Counts zeros={tried.counts.zeros} ones={tried.counts.ones} label="20 measurements after H" />
            {tried.solved ? (
              <p className="qpc-feedback is-right"><b>Solved.</b> The mirror sent your arrow straight up to {ONE}.</p>
            ) : (
              <p className="qpc-feedback is-wrong">
                <b>Not yet.</b>{' '}
                {tries >= 2
                  ? 'Work backwards: which arrow lands on |1⟩ when you reflect it in the dashed line?'
                  : 'Watch where the mirror sent the arrow, then adjust the start.'}
              </p>
            )}
            {!done && !tried.solved && (
              <button type="button" className="btn-secondary" onClick={again}>Try again</button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
