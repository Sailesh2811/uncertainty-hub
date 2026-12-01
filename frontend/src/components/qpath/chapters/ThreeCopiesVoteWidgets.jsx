import { useState } from 'react'
import { applyGateN, bitOfN, majorityVote, productN, runProgramN, sameStateN } from '../../../lib/qpathMany'
import { copyFromLights, flipWire, majorityErrorRate, parityLights } from '../../../lib/qpathNoise'
import { qubitName } from '../../../lib/qpathGates'
import BarsN from '../player/BarsN'
import { BitSwitch } from '../player/Bits'
import Counts from '../player/Counts'
import GateLabN from '../player/GateLabN'
import Lights from '../player/Lights'

// The interactive figures of Q-Path chapter 20, one per step that needs one.
// The steps themselves (copy, order, tasks) are in ThreeCopiesVote.jsx. The
// classical half is lib/qpathNoise.js (flipWire, majorityErrorRate,
// parityLights, copyFromLights) and majorityVote from lib/qpathMany.js; the
// quantum half spreads one arrow over three qubits with two CNOTs, flips
// one with X, and reads the two check lights without reading the arrow.
// Counts of runs go through Counts and lit lights through Lights, both of
// which take --signal; the bars are computed amplitudes, drawn in ink.

const pct = (x) => Math.round(x * 100)
const pct1 = (x) => (x * 100).toFixed(1)
const ORDINAL = ['first', 'second', 'third']
const LIGHT_LABELS = ['A: first and second differ', 'B: second and third differ']

/** The arrow at `angle` on the first qubit, spread over three by two CNOTs. */
function spread(angle) {
  return runProgramN(productN([angle, 0, 0]), [
    { kind: 'CNOT', control: 0, target: 1 },
    { kind: 'CNOT', control: 0, target: 2 },
  ]).at(-1)
}

/**
 * The two check lights of a three-qubit state. Every pattern the state can
 * show has the same agreements (that is what the spread guarantees, and an
 * X on any qubit keeps it), so the lights read off the largest bar without
 * saying anything about the arrow itself.
 */
function lightsOf(state) {
  let best = 0
  for (let i = 1; i < state.length; i++) if (Math.abs(state[i]) > Math.abs(state[best])) best = i
  return parityLights([0, 1, 2].map((q) => bitOfN(best, q, 3)))
}

/* ── 1. A noisy wire ─────────────────────────────────────── */
export function SendDownWire({ complete, p = 0.1, need = 20, random = Math.random }) {
  const [bit, setBit] = useState(1)
  const [right, setRight] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [hit, setHit] = useState(false)
  function send(k) {
    let r = 0
    for (let i = 0; i < k; i++) if (flipWire([bit], p, random)[0] === bit) r++
    const nextRight = right + r
    const nextWrong = wrong + (k - r)
    setRight(nextRight)
    setWrong(nextWrong)
    if (nextRight + nextWrong >= need && !hit) {
      setHit(true)
      complete()
    }
  }
  const sent = right + wrong
  return (
    <div className="qpc-stack">
      <div className="qpc-center">
        <BitSwitch value={bit} size="md" label="The bit to send" onToggle={() => setBit(1 - bit)} />
      </div>
      <p className="qpc-goal">Sent: <b>{sent}</b> of {need}. The wire flips each bit with a chance of {pct(p)} in 100.</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={() => send(1)}>Send one</button>
        <button type="button" className="btn-secondary" onClick={() => send(10)}>Send ten</button>
      </div>
      <Counts rows={[{ key: 'arrived right', n: right }, { key: 'arrived flipped', n: wrong }]} label="Bits that arrived" />
      <p className="qpc-caption">
        {sent === 0 ? `Pick a bit and send it. Each one arrives as ${bit} or, now and then, as ${1 - bit}.` : `${wrong} of ${sent} arrived flipped.`}
      </p>
    </div>
  )
}

/* ── 3. Vote by hand ─────────────────────────────────────── */
function newRound(random) {
  const message = random() < 0.5 ? 0 : 1
  const flipped = Math.min(2, Math.floor(random() * 3))
  return { message, copies: [0, 1, 2].map((q) => (q === flipped ? 1 - message : message)) }
}

export function VoteByHand({ complete, need = 5, random = Math.random }) {
  const [round, setRound] = useState(() => newRound(random))
  const [right, setRight] = useState(0)
  const [last, setLast] = useState(null)
  const [hit, setHit] = useState(false)
  function pick(b) {
    const ok = b === round.message
    const nextRight = right + (ok ? 1 : 0)
    setRight(nextRight)
    setLast({ ok, message: round.message, copies: round.copies })
    setRound(newRound(random))
    if (nextRight >= need && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Rounds right: <b>{right}</b> of {need}</p>
      <ul className="qpc-patterns" aria-label={`The three copies that arrived: ${round.copies.join(', ')}`}>
        {round.copies.map((b, i) => (
          <li key={i} className="qpc-pattern is-found">
            {b}
            <span className="sr-only"> copy {i + 1}</span>
          </li>
        ))}
      </ul>
      <div className="qpc-actions">
        <button type="button" className="qpc-gate-btn" onClick={() => pick(0)}>The message was 0</button>
        <button type="button" className="qpc-gate-btn" onClick={() => pick(1)}>The message was 1</button>
      </div>
      <div aria-live="polite">
        {last?.ok && <p className="qpc-feedback is-right"><b>Right.</b> The message was {last.message}; the odd copy out was the flip.</p>}
        {last && !last.ok && (
          <p className="qpc-feedback is-wrong"><b>Not this time.</b> The copies read {last.copies.join(', ')}: two of them agreed on {last.message}.</p>
        )}
      </div>
    </div>
  )
}

/* ── 4. Spread, do not copy ──────────────────────────────── */
export function SpreadArrow({ complete, angle = 30 }) {
  const goal = (p) => p[0] + p[7] > 0.999 && p[0] > 0.01 && p[7] > 0.01
  return (
    <GateLabN
      complete={complete}
      n={3}
      start={productN([angle, 0, 0])}
      startLabel={`arrow at ${angle}°, 0, 0`}
      single={['X', 'H']}
      maxGates={6}
      goal={goal}
      goalText="bars only on 000 and 111, both still there"
      hint="The first qubit holds the arrow. Use it as the control, once for each of the other two."
      barsLabel="The three qubits"
    />
  )
}

/* ── 5. Flip one ─────────────────────────────────────────── */
export function FlipOne({ complete, angle = 30 }) {
  const encoded = spread(angle)
  const [which, setWhich] = useState(null)
  const [tried, setTried] = useState(() => new Set())
  const [hit, setHit] = useState(false)
  const state = which === null ? encoded : applyGateN(encoded, { kind: 'X', on: which })
  function flip(q) {
    setWhich(q)
    const next = new Set(tried).add(q)
    setTried(next)
    if (next.size === 3 && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} label={which === null ? 'The spread arrow' : `The spread arrow with the ${ORDINAL[which]} qubit flipped`} />
      <div className="qpc-picker" role="group" aria-label="Flip one qubit">
        {[0, 1, 2].map((q) => (
          <button key={q} type="button" className={`qpc-gate-btn${which === q ? ' is-on' : ''}`} onClick={() => flip(q)}>
            Flip the {ORDINAL[q]}
          </button>
        ))}
      </div>
      <ul className="qpc-checklist">
        {[0, 1, 2].map((q) => (
          <li key={q} className={tried.has(q) ? 'is-done' : ''}>
            {qubitName(q)} flipped
            <span className="sr-only">{tried.has(q) ? ' (done)' : ''}</span>
          </li>
        ))}
      </ul>
      <p className="qpc-caption">
        {which === null
          ? 'The arrow sits on 000 and 111. Flip one qubit and see where the bars go.'
          : `The bars moved to the two patterns where the ${ORDINAL[which]} qubit disagrees with the others. Their heights, the arrow, did not change.`}
      </p>
    </div>
  )
}

/* ── 6. Ask without looking ──────────────────────────────── */
export function FixByLights({ complete, angle = 30, random = Math.random }) {
  const encoded = spread(angle)
  const [state, setState] = useState(() => applyGateN(encoded, { kind: 'X', on: Math.min(2, Math.floor(random() * 3)) }))
  const [presses, setPresses] = useState(0)
  const [hit, setHit] = useState(false)
  const lights = lightsOf(state)
  const fixed = sameStateN(state, encoded)
  const named = copyFromLights(lights)
  function press(q) {
    const next = applyGateN(state, { kind: 'X', on: q })
    setState(next)
    setPresses(presses + 1)
    if (sameStateN(next, encoded) && !hit) {
      setHit(true)
      complete()
    }
  }
  function again() {
    setState(applyGateN(encoded, { kind: 'X', on: Math.min(2, Math.floor(random() * 3)) }))
    setPresses(0)
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">One of the three qubits has been flipped. Goal: put it back using only the lights</p>
      <Lights lights={lights} labels={LIGHT_LABELS} label="The two checks" />
      <div className="qpc-picker" role="group" aria-label="X on one qubit">
        {[0, 1, 2].map((q) => (
          <button key={q} type="button" className="qpc-gate-btn" onClick={() => press(q)} disabled={fixed}>
            X on the {ORDINAL[q]}
          </button>
        ))}
      </div>
      {fixed ? (
        <>
          <BarsN state={state} label="The three qubits, repaired" />
          <p className="qpc-feedback is-right"><b>Both lights off.</b> The bars are back on 000 and 111 at their old heights: the arrow survived.</p>
          <div className="qpc-actions">
            <button type="button" className="btn-secondary" onClick={again}>Flip another</button>
          </div>
        </>
      ) : (
        <p className="qpc-caption">
          {presses === 0
            ? 'The bars are hidden: reading them would read the arrow and end it. The lights only say which qubits disagree.'
            : named === null
              ? 'Both lights are off.'
              : `Not yet. The lights now point at the ${ORDINAL[named]} qubit.`}
        </p>
      )}
    </div>
  )
}

/* ── 8. A hundred rounds, with and without the vote ──────── */
function RoundsSide({ title, result, rounds, onRun, button }) {
  return (
    <div className="qpc-twin">
      <p className="qpc-twin-name">{title}</p>
      <button type="button" className="btn-primary" onClick={onRun}>{button}</button>
      <Counts rows={[{ key: 'right', n: result?.right ?? 0 }, { key: 'wrong', n: result ? rounds - result.right : 0 }]} label={title} />
    </div>
  )
}

export function HundredRounds({ complete, p = 0.1, rounds = 100, random = Math.random }) {
  const [plain, setPlain] = useState(null)
  const [voted, setVoted] = useState(null)
  const [hit, setHit] = useState(false)
  function run(withVote) {
    let right = 0
    for (let i = 0; i < rounds; i++) {
      const b = random() < 0.5 ? 0 : 1
      const got = withVote ? majorityVote(flipWire([b, b, b], p, random)) : flipWire([b], p, random)[0]
      if (got === b) right++
    }
    const nextPlain = withVote ? plain : { right }
    const nextVoted = withVote ? { right } : voted
    setPlain(nextPlain)
    setVoted(nextVoted)
    if (nextPlain && nextVoted && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        <RoundsSide title="One copy" result={plain} rounds={rounds} onRun={() => run(false)} button={`Run ${rounds} without the vote`} />
        <RoundsSide title="Three copies and a vote" result={voted} rounds={rounds} onRun={() => run(true)} button={`Run ${rounds} with the vote`} />
      </div>
      <p className="qpc-caption">
        Each qubit flips with a chance of {pct(p)} in 100. Expected right: {pct1(1 - p)} in 100 alone, {pct1(1 - majorityErrorRate(p))} in 100 with the vote.
      </p>
    </div>
  )
}
