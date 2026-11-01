import { useState } from 'react'
import {
  BACK,
  EAST,
  FRONT,
  NORTH,
  SOUTH,
  WEST,
  angleBetween,
  angles,
  applyGateB,
  gateTurn,
  point,
  pointAlong,
  runProgramB,
  samePoint,
} from '../../../lib/qpathBloch'
import Globe, { GlobeOdds, GlobeSliders } from '../player/Globe'
import { useAngleTween } from '../player/useTween'
import { ProgramStripB } from './TheHiddenAngleWidgets'

// The interactive figures of Q-Path chapter 8, one per step that needs one.
// The steps themselves (copy, order, tasks) are in RotationsNotFlips.jsx.
// Every figure is the globe with a program behind gate buttons; a gate is
// drawn as a turn (the point slides along the arc of the turn, with the
// axis it turns about shown), and the maths is lib/qpathBloch.js.

const X = { kind: 'X' }
const Z = { kind: 'Z' }
const H = { kind: 'H' }
const S = { kind: 'S' }
const AXIS_NAMES = { X: 'X axis', Y: 'side axis', Z: 'pole axis', H: 'H axis', S: 'pole axis', T: 'pole axis', RX: 'front axis', RY: 'side axis', RZ: 'pole axis', PHASE: 'pole axis' }
const STARTS = [
  { key: 'north', glyph: '|0⟩', point: NORTH },
  { key: 'south', glyph: '|1⟩', point: SOUTH },
  { key: 'front', glyph: '|+⟩', point: FRONT },
  { key: 'east', glyph: '|+i⟩', point: EAST },
]

/** The point to draw for a program, slid along its last turn. */
function useTurn(start, gates) {
  const t = useAngleTween(gates.length, { ms: 650 })
  const shown = pointAlong(start, gates, t)
  const last = gates.at(-1) ?? null
  const trail = last ? Array.from({ length: 25 }, (_, k) => pointAlong(start, gates, gates.length - 1 + k / 24)) : null
  return { shown, trail, axis: last ? gateTurn(last).axis : null, axisLabel: last ? AXIS_NAMES[last.kind] : null }
}

/** The globe drawing a program's turns. */
function TurnGlobe({ start, gates, labels, onChange, target = null, label }) {
  const { shown, trail, axis, axisLabel } = useTurn(start, gates)
  return (
    <Globe
      point={shown}
      onChange={onChange}
      labels={labels}
      path={trail}
      axis={axis}
      axisLabel={axisLabel}
      ghost={gates.length ? runProgramB(start, gates.slice(0, -1)).at(-1) : null}
      target={target}
      label={label}
    />
  )
}

/* ── 1. The points X leaves alone ────────────────────────── */
export function FixedPoints({ complete, gate = X, tolerance = 3 }) {
  const [start, setStart] = useState(() => point(40, 30))
  const [gates, setGates] = useState([])
  const [presses, setPresses] = useState(0)
  const [fixed, setFixed] = useState(false)
  function move(q) {
    setStart(q)
    setGates([])
  }
  function apply() {
    const before = runProgramB(start, gates).at(-1)
    const after = applyGateB(before, gate)
    setGates([...gates, gate])
    setPresses(presses + 1)
    if (angleBetween(before, after) <= tolerance) {
      setFixed(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <TurnGlobe start={start} gates={gates} onChange={move} labels={['north', 'south', 'front', 'back']} label="The qubit on the globe, drag it, then press X" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: find a point that <b>X leaves where it is</b></p>
          <GlobeSliders point={start} onChange={move} />
          <div className="qpc-actions">
            <button type="button" className="qpc-gate-btn" onClick={apply}>{gate.kind}</button>
          </div>
          <p className="qpc-caption">
            {fixed
              ? `${gate.kind} turned the globe and the point stayed put: it sits on the axis of the turn.`
              : presses >= 3
                ? 'Watch the arc each press draws. The axis of the turn runs through the two points the arc never reaches. Chapter 2 found one of them at 45 degrees.'
                : `${gate.kind} applied ${presses} ${presses === 1 ? 'time' : 'times'}. The arc is the path the point took.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 2 and 4. A half turn from several starting points ───── */
export function HalfTurns({ complete, gate = Z, wanted = null, labels = ['north', 'south', 'front', 'back', 'east', 'west'], startAt = 'east' }) {
  const [start, setStart] = useState(() => STARTS.find((s) => s.key === startAt).point)
  const [gates, setGates] = useState([])
  const [seen, setSeen] = useState(() => new Set())
  const from = STARTS.find((s) => samePoint(s.point, start, 2))?.key ?? null
  function begin(s) {
    setStart(s.point)
    setGates([])
  }
  function move(q) {
    setStart(q)
    setGates([])
  }
  function apply() {
    const next = [...gates, gate]
    setGates(next)
    const key = from ?? `${Math.round(angles(start).lean / 10)}:${Math.round(angles(start).dial / 10)}`
    const nextSeen = new Set(seen).add(key)
    setSeen(nextSeen)
    const ok = wanted ? wanted.every((w) => nextSeen.has(w)) : nextSeen.size >= 2
    if (ok) complete()
  }
  const done = wanted ? wanted.every((w) => seen.has(w)) : seen.size >= 2
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <TurnGlobe start={start} gates={gates} onChange={move} labels={labels} label={`The qubit on the globe, then ${gate.kind}`} />
        <div className="qpc-panel">
          <div className="qpc-picker" role="group" aria-label="Start the point at">
            {STARTS.map((s) => (
              <button key={s.key} type="button" className={`qpc-gate-btn${from === s.key ? ' is-on' : ''}`} onClick={() => begin(s)} aria-pressed={from === s.key} aria-label={`Start at ${s.glyph}`}>
                {s.glyph}
              </button>
            ))}
          </div>
          <div className="qpc-actions">
            <button type="button" className="qpc-gate-btn" onClick={apply}>{gate.kind}</button>
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
          <GlobeOdds point={runProgramB(start, gates).at(-1)} label="Odds" />
          {wanted ? (
            <ul className="qpc-checklist">
              {wanted.map((w) => {
                const s = STARTS.find((x) => x.key === w)
                return (
                  <li key={w} className={seen.has(w) ? 'is-done' : ''}>
                    {gate.kind} from {s.glyph}<span className="sr-only">{seen.has(w) ? ' (done)' : ''}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="qpc-caption">
              {done ? `${gate.kind} applied from ${seen.size} different starting points.` : `Apply ${gate.kind} from two different starting points: ${seen.size} so far.`}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── 5. A turn by any amount about any of the three axes ─── */
const FAMILIES = [
  { kind: 'RZ', name: 'Pole axis', note: 'the dial of chapter 6' },
  { kind: 'RY', name: 'Side axis', note: 'the turn of chapter 2' },
  { kind: 'RX', name: 'Front axis', note: 'new' },
]

export function AnyTurn({ complete, target = EAST, tolerance = 3, start = NORTH }) {
  const [family, setFamily] = useState('RY')
  const [amount, setAmount] = useState(90)
  const [gates, setGates] = useState([])
  const final = runProgramB(start, gates).at(-1)
  const gap = angleBetween(final, target)
  function apply() {
    const next = [...gates, { kind: family, theta: amount }]
    setGates(next)
    if (angleBetween(runProgramB(start, next).at(-1), target) <= tolerance) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <TurnGlobe start={start} gates={gates} target={target} labels={['north', 'south', 'front', 'east']} label="The qubit on the globe" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: land the point on <b>|+i⟩</b>, the east point</p>
          <div className="qpc-picker" role="group" aria-label="Axis of the turn">
            {FAMILIES.map((f) => (
              <button key={f.kind} type="button" className={`qpc-gate-btn${family === f.kind ? ' is-on' : ''}`} aria-pressed={family === f.kind} onClick={() => setFamily(f.kind)}>
                {f.name}
              </button>
            ))}
          </div>
          <div className="qpc-range">
            <label htmlFor="qpc-anyturn-amount">Amount of turn: <output>{amount} degrees</output></label>
            <input id="qpc-anyturn-amount" type="range" min={-180} max={180} step={15} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </div>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={apply}>Apply the turn</button>
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
          <ProgramStripB gates={gates} start="|0⟩" />
          <p className="qpc-caption">
            {gap <= tolerance ? `On the east point in ${gates.length} ${gates.length === 1 ? 'turn' : 'turns'}.` : `${Math.round(gap)} degrees from the target.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 7. Make Z out of H and X ────────────────────────────── */
const TESTS = [
  { key: 'north', glyph: '|0⟩', point: NORTH },
  { key: 'front', glyph: '|+⟩', point: FRONT },
  { key: 'east', glyph: '|+i⟩', point: EAST },
]

export function MakeGate({ complete, want = Z, allowed = ['H', 'X'], maxGates = 5 }) {
  const [gates, setGates] = useState([])
  const [test, setTest] = useState('front')
  const start = TESTS.find((t) => t.key === test).point
  const passes = TESTS.map((t) => samePoint(runProgramB(t.point, gates).at(-1), applyGateB(t.point, want), 2))
  const solved = gates.length > 0 && passes.every(Boolean)
  function add(kind) {
    const next = [...gates, { kind }]
    setGates(next)
    if (TESTS.every((t) => samePoint(runProgramB(t.point, next).at(-1), applyGateB(t.point, want), 2))) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <TurnGlobe start={start} gates={gates} target={applyGateB(start, want)} labels={['north', 'south', 'front', 'back', 'east', 'west']} label="The test point through your program" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: a program from {allowed.join(' and ')} only that does what <b>{want.kind}</b> does</p>
          <div className="qpc-picker" role="group" aria-label="Test point">
            {TESTS.map((t) => (
              <button key={t.key} type="button" className={`qpc-gate-btn${test === t.key ? ' is-on' : ''}`} aria-pressed={test === t.key} onClick={() => setTest(t.key)} aria-label={`Test on ${t.glyph}`}>
                {t.glyph}
              </button>
            ))}
          </div>
          <div className="qpc-actions" role="group" aria-label="Gates">
            {allowed.map((k) => (
              <button key={k} type="button" className="qpc-gate-btn" onClick={() => add(k)} disabled={gates.length >= maxGates}>{k}</button>
            ))}
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
          <ProgramStripB gates={gates} start="test point" />
          <ul className="qpc-checklist" aria-label="Where the program agrees with the target gate">
            {TESTS.map((t, i) => (
              <li key={t.key} className={gates.length && passes[i] ? 'is-done' : ''}>
                {t.glyph} lands where {want.kind} sends it<span className="sr-only">{gates.length && passes[i] ? ' (yes)' : ' (not yet)'}</span>
              </li>
            ))}
          </ul>
          {solved && <p className="qpc-feedback is-right"><b>That is {want.kind}.</b> Three points fix a turn, so a program that agrees on all three agrees everywhere.</p>}
        </div>
      </div>
    </div>
  )
}

/* ── 8. Puzzle: the fewest turns ─────────────────────────── */
export function FewestTurns({ complete, target = WEST, targetGlyph = '|−i⟩', within = 3, allowed = ['X', 'Z', 'H', 'S'] }) {
  const [gates, setGates] = useState([])
  const final = runProgramB(NORTH, gates).at(-1)
  const reached = samePoint(final, target, 2)
  const solved = reached && gates.length <= within
  function add(kind) {
    const next = [...gates, { kind }]
    setGates(next)
    if (samePoint(runProgramB(NORTH, next).at(-1), target, 2) && next.length <= within) complete()
  }
  const GATE = { X, Z, H, S }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <TurnGlobe start={NORTH} gates={gates} target={target} labels={['north', 'south', 'front', 'back', 'east', 'west']} label="The qubit on the globe" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: from {'|0⟩'} to <b>{targetGlyph}</b> in {within} gates or fewer</p>
          <div className="qpc-actions" role="group" aria-label="Gates">
            {allowed.map((k) => (
              <button key={k} type="button" className="qpc-gate-btn" onClick={() => add(k)} aria-label={k === 'S' ? 'S, a quarter turn about the pole axis' : k}>{GATE[k].kind}</button>
            ))}
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
          <ProgramStripB gates={gates} start="|0⟩" />
          {solved && <p className="qpc-feedback is-right"><b>Reached in {gates.length}.</b> Three turns, each about a different axis.</p>}
          {reached && !solved && <p className="qpc-feedback is-wrong"><b>Reached, in {gates.length}.</b> It can be done in {within}. Clear and think about which axis each gate turns about.</p>}
          {!reached && gates.length >= 5 && <p className="qpc-feedback is-wrong"><b>Try Clear.</b> H puts the point on the equator, S walks it a quarter turn round, and Z a half turn.</p>}
        </div>
      </div>
    </div>
  )
}

export { BACK }
