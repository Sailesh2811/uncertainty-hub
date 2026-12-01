import { useState } from 'react'
import { BELL, PATTERNS, measureOne, probs, product } from '../../../lib/qpathTwoQubits'
import QubitDial from '../player/QubitDial'
import { Outcome } from '../player/Counts'
import { AmpBars } from './TwoQubitsWidgets'

// The interactive figures of Q-Path chapter 5 that chapter 4 does not
// already have. The steps themselves are in Entanglement.jsx. The numbers
// come from lib/qpathTwoQubits.js; the one fact this chapter rests on,
// that a product state with 00 and 11 both possible must give 01 a chance,
// is isProduct there and is held by its test.

const near = (x, v, tol) => Math.abs(x - v) <= tol

/* ── 3. Try to build the agreeing pair from two arrows ───── */
export function ImpossibleBuild({ complete, done }) {
  const [angles, setAngles] = useState([45, 45])
  const [checks, setChecks] = useState(0)
  const [shown, setShown] = useState(done)
  const state = product(angles[0], angles[1])
  const p = probs(state)
  function check() {
    setChecks(checks + 1)
  }
  const hit = near(p[0], 0.5, 0.05) && near(p[3], 0.5, 0.05) && p[1] <= 0.02 && p[2] <= 0.02
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">First qubit</p>
          <QubitDial angle={angles[0]} onChange={(a) => setAngles([a, angles[1]])} odds label="First arrow, drag to point it" />
        </div>
        <div>
          <p className="qpc-twin-name">Second qubit</p>
          <QubitDial angle={angles[1]} onChange={(a) => setAngles([angles[0], a])} odds label="Second arrow, drag to point it" />
        </div>
      </div>
      <p className="qpc-goal">Goal: 00 and 11 at <b>50% each</b>, 01 and 10 at <b>0</b></p>
      <AmpBars state={state} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={check} disabled={shown}>Check</button>
        {checks >= 2 && !shown && (
          <button type="button" className="btn-secondary" onClick={() => { setShown(true); complete() }}>
            Show me why it cannot be done
          </button>
        )}
      </div>
      {checks > 0 && !shown && (
        <p className="qpc-feedback is-wrong">
          <b>{hit ? 'Impossible to be sure.' : 'Not it.'}</b>{' '}
          {checks < 2
            ? 'Keep trying. Whenever 00 and 11 both have a bar, look at 01 and 10.'
            : 'Try once more, or ask why.'}
        </p>
      )}
      {shown && (
        <p className="qpc-feedback is-right">
          <b>It cannot be done.</b> For 00 to have a chance, the first arrow needs a shadow along |0⟩. For 11 to
          have a chance, the second arrow needs a shadow along |1⟩. Multiply those two shadows and you get the bar
          for 01, which is then not zero. Two separate arrows can never agree every time.
        </p>
      )}
    </div>
  )
}

/* ── 6. Measure one, then the other ──────────────────────── */
export function OneThenOther({ complete, need = 3 }) {
  const [state, setState] = useState(BELL)
  const [first, setFirst] = useState(null)
  const [second, setSecond] = useState(null)
  const [pairs, setPairs] = useState([])
  const [n, setN] = useState(0)
  function measureFirst() {
    const { outcome, after } = measureOne(state, 0)
    setState(after)
    setFirst(outcome)
    setN(n + 1)
  }
  function measureSecond() {
    const { outcome, after } = measureOne(state, 1)
    setState(after)
    setSecond(outcome)
    const next = [...pairs, `${first}${outcome}`]
    setPairs(next)
    if (next.length >= need) complete()
  }
  function newPair() {
    setState(BELL)
    setFirst(null)
    setSecond(null)
  }
  const measuredIndex = first !== null && second !== null ? PATTERNS.indexOf(`${first}${second}`) : null
  return (
    <div className="qpc-stack">
      <AmpBars state={state} measured={measuredIndex} />
      <div className="qpc-two-dials">
        <div className="qpc-center">
          <p className="qpc-twin-name">First qubit</p>
          <Outcome value={first} n={n} />
          <button type="button" className="btn-primary" onClick={measureFirst} disabled={first !== null}>
            Measure first
          </button>
        </div>
        <div className="qpc-center">
          <p className="qpc-twin-name">Second qubit</p>
          <Outcome value={second} n={n} />
          <button type="button" className="btn-primary" onClick={measureSecond} disabled={first === null || second !== null}>
            Measure second
          </button>
        </div>
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={newPair} disabled={second === null}>New pair</button>
      </div>
      <p className="qpc-caption">
        {first !== null && second === null && 'Look at the bars: the second qubit is already decided.'}
        {' '}Pairs so far: <span className="qpc-tally">{pairs.join(' ') || 'none'}</span>
      </p>
    </div>
  )
}
