import { useState } from 'react'
import { applyGateN, probsN, sampleN, signFlip, diffusion, zerosN, uniformN, patternsN } from '../../../lib/qpathMany'
import { DECISIONS, N_PILES, PILE_ANSWER, PILE_COSTS, pileScores, pileSum, scoreOf } from '../../../lib/qpathOptimise'
import { BitSwitch } from '../player/Bits'
import BarsN from '../player/BarsN'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'

// The interactive figures of Optimisation and finance, chapter 2, one per
// step that needs one. The steps (copy, order, tasks) are in
// AChoiceInQubits.jsx. The piles game of chapter 1 now sits on three
// qubits, one per decision (1 means the number moves to pile B), and every
// score comes from lib/quantum/adiabatic.js::partitionCosts through the
// pattern-order bridge in lib/qpathOptimise.js. The states are real
// amplitudes from lib/qpathMany.js; counts are measured answers, so they
// go through Counts.

const toRows = (counts) => patternsN(N_PILES).map((p) => ({ key: p, n: counts?.[p] ?? 0 }))
const pct = (p) => `${Math.round(p * 1000) / 10} per cent`

/* ── 1. One switch per decision ──────────────────────────── */
export function DecisionSwitches({ complete }) {
  const [bits, setBits] = useState([0, 0, 0])
  const pattern = bits.join('')
  const score = scoreOf(pattern)
  function flip(i) {
    const next = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(next)
    if (next.join('') === PILE_ANSWER) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-switch-row" role="group" aria-label="One switch per decision: 1 moves the number to pile B">
        {DECISIONS.map((a, i) => (
          <BitSwitch key={a} value={bits[i]} onToggle={() => flip(i)} label={`The ${a}`} />
        ))}
      </div>
      <p className="qpc-caption">Switches for the 2, the 3 and the 4, in that order. The 5 has no switch: it stays in pile A.</p>
      <p className="qpc-readout" aria-live="polite">
        Pattern <b>{pattern}</b>. Pile A {pileSum(pattern, 'A')}, pile B {pileSum(pattern, 'B')}, score <b>{score}</b>.
      </p>
    </div>
  )
}

/* ── 2. Tap the lowest bar ───────────────────────────────── */
export function LowestBar({ complete, done = false }) {
  const [picked, setPicked] = useState(done ? PILE_ANSWER : null)
  const right = picked === PILE_ANSWER
  const items = pileScores().map((it) => ({ ...it, state: right && it.key === PILE_ANSWER ? 'best' : undefined }))
  function pick(key) {
    if (right) return
    setPicked(key)
    if (key === PILE_ANSWER) complete()
  }
  return (
    <div className="qpc-stack">
      <LevelBars items={items} label="The score of every pattern" max={Math.max(...PILE_COSTS)} onSelect={pick} />
      <div aria-live="polite">
        {right && <p className="qpc-feedback is-right">011 scores 0: the 3 and the 4 move, 5 and 2 against 3 and 4.</p>}
        {picked !== null && !right && (
          <p className="qpc-feedback is-wrong">{picked} scores {scoreOf(picked)}. There is a lower bar.</p>
        )}
      </div>
    </div>
  )
}

/* ── 3. The even spread, measured ────────────────────────── */
export function SpreadAndMeasure({ complete, shots = 40, random = Math.random }) {
  const [state, setState] = useState(() => zerosN(N_PILES))
  const [counts, setCounts] = useState(null)
  const spread = probsN(state).every((p) => Math.abs(p - 1 / 8) < 1e-9)
  function hadamards() {
    let s = zerosN(N_PILES)
    for (let q = 0; q < N_PILES; q++) s = applyGateN(s, { kind: 'H', on: q })
    setState(s)
    setCounts(null)
  }
  function measure() {
    setCounts(sampleN(state, shots, random))
    if (spread) complete()
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} label="The three qubits" />
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={hadamards} disabled={spread}>H on all three</button>
        <button type="button" className="btn-primary" onClick={measure}>Measure {shots} copies</button>
      </div>
      <Counts rows={toRows(counts)} label={`${shots} measurements`} />
      {counts && (
        <p className="qpc-readout" aria-live="polite">
          011 came up <b>{counts[PILE_ANSWER]}</b> times out of {shots}.
        </p>
      )}
    </div>
  )
}

/* ── 5. A sign the measurement cannot see ────────────────── */
export function SignFlipMeasure({ complete, shots = 40, random = Math.random }) {
  const [flipped, setFlipped] = useState(false)
  const [counts, setCounts] = useState(null)
  const state = flipped ? signFlip(uniformN(N_PILES), [PILE_ANSWER]) : uniformN(N_PILES)
  function flip() {
    setFlipped(true)
    setCounts(null)
  }
  function measure() {
    setCounts(sampleN(state, shots, random))
    if (flipped) complete()
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} marked={flipped ? [PILE_ANSWER] : []} label="The three qubits" />
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={flip} disabled={flipped}>Flip the sign of 011</button>
        <button type="button" className="btn-primary" onClick={measure}>Measure {shots} copies</button>
      </div>
      <Counts rows={toRows(counts)} label={`${shots} measurements`} />
      <p className="qpc-readout" aria-live="polite">
        Chance of 011: <b>{pct(probsN(state)[parseInt(PILE_ANSWER, 2)])}</b>
        {flipped ? ', with its bar pointing down.' : '.'}
      </p>
    </div>
  )
}

/* ── 7. Mark, then reflect ───────────────────────────────── */
const TARGET_CHANCE = 0.9

export function MarkAndReflect({ complete }) {
  const [state, setState] = useState(() => uniformN(N_PILES))
  const [moves, setMoves] = useState([])
  const p = probsN(state)[parseInt(PILE_ANSWER, 2)]
  function apply(kind) {
    const next = kind === 'mark' ? signFlip(state, [PILE_ANSWER]) : diffusion(state)
    setState(next)
    setMoves((m) => [...m, kind])
    if (probsN(next)[parseInt(PILE_ANSWER, 2)] >= TARGET_CHANCE) complete()
  }
  function reset() {
    setState(uniformN(N_PILES))
    setMoves([])
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} marked={[PILE_ANSWER]} mean label="The three qubits" />
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => apply('mark')}>Mark 011</button>
        <button type="button" className="btn-secondary" onClick={() => apply('reflect')}>Reflect about the average</button>
        <button type="button" className="btn-quiet" onClick={reset} disabled={moves.length === 0}>Start again</button>
      </div>
      <p className="qpc-goal">Goal: the chance of 011 at {Math.round(TARGET_CHANCE * 100)} per cent or more</p>
      <p className="qpc-readout" aria-live="polite">
        Chance of 011: <b>{pct(p)}</b>. Moves so far: {moves.length === 0 ? 'none' : moves.map((m) => (m === 'mark' ? 'mark' : 'reflect')).join(', ')}.
      </p>
    </div>
  )
}
