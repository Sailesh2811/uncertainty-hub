import { useEffect, useRef, useState } from 'react'
import {
  X_MIRROR_ANGLE,
  Z_MIRROR_ANGLE,
  applyGate,
  gateLabel,
  runProgram,
  sameArrow,
  sample,
} from '../../../lib/qpathQubit'
import Choice from '../player/Choice'
import Counts from '../player/Counts'
import QubitDial from '../player/QubitDial'

// The interactive figures of Q-Path chapter 2, one per step that needs one.
// The steps themselves (copy, order, tasks) are in GatesTurnTheArrow.jsx.
// Every figure is the chapter 1 dial with a gate behind a button; the gate
// rules are in lib/qpathQubit.js, so a figure never does its own maths.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

const X_MIRROR = { angle: X_MIRROR_ANGLE, label: 'X mirror' }
const Z_MIRROR = { angle: Z_MIRROR_ANGLE, label: 'Z mirror' }
const GATES = { X: { kind: 'X' }, Z: { kind: 'Z' }, H: { kind: 'H' } }

/** A program as a strip of chips. `cursor` is how many gates have run. */
export function ProgramStrip({ gates, cursor = gates.length, start = '|0⟩', label = 'Program' }) {
  return (
    <ol className="qpc-program" aria-label={label}>
      <li className="qpc-program-start">{start}</li>
      {gates.length === 0 && <li className="qpc-program-empty">no gates yet</li>}
      {gates.map((g, i) => (
        <li key={i} className="qpc-chip-item">
          <span className="qpc-chip-arrow" aria-hidden="true">→</span>{' '}
          <span className={`qpc-chip${i < cursor ? ' is-done' : ''}${i === cursor - 1 ? ' is-current' : ''}`}>
            {gateLabel(g)}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** The three gate buttons. */
function GateButtons({ onGate, disabled = false, gates = ['X', 'Z', 'H'] }) {
  return (
    <div className="qpc-actions" role="group" aria-label="Gates">
      {gates.map((k) => (
        <button key={k} type="button" className="qpc-gate-btn" disabled={disabled} onClick={() => onGate(GATES[k])}>
          {k}
        </button>
      ))}
    </div>
  )
}

/* ── 1. X on |0⟩, twice ──────────────────────────────────── */
export function FlipZero({ complete }) {
  const [angle, setAngle] = useState(0)
  const [ghost, setGhost] = useState(null)
  const [presses, setPresses] = useState(0)
  function flip() {
    setGhost(angle)
    setAngle(applyGate(angle, GATES.X))
    const n = presses + 1
    setPresses(n)
    if (n >= 2) complete()
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} ghost={ghost} marks={[{ angle: 0 }, { angle: 90 }]} label="The qubit" />
      <div className="qpc-panel">
        <GateButtons gates={['X']} onGate={flip} />
        <p className="qpc-caption">
          X applied {presses} {presses === 1 ? 'time' : 'times'}. The dotted arrow is where it was.
        </p>
      </div>
    </div>
  )
}

/* ── 2. X on any arrow: find the one it leaves alone ─────── */
export function XMirror({ complete }) {
  const [angle, setAngle] = useState(20)
  const [ghost, setGhost] = useState(null)
  const [applied, setApplied] = useState(0)
  function apply() {
    const after = applyGate(angle, GATES.X)
    setGhost(angle)
    setAngle(after)
    setApplied(applied + 1)
    if (sameArrow(after, angle)) complete()
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial
        angle={angle}
        ghost={ghost}
        mirror={X_MIRROR}
        onChange={(a) => { setAngle(a); setGhost(null) }}
        label="Qubit arrow, drag to point it"
      />
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: find the arrow that X <b>leaves where it is</b></p>
        <GateButtons gates={['X']} onGate={apply} />
        <p className="qpc-caption">
          {applied === 0
            ? 'Drag the arrow anywhere, then apply X and watch where it goes.'
            : 'The dotted arrow is where it was. Drag to try another start.'}
        </p>
      </div>
    </div>
  )
}

/* ── 4. Z: a move measuring cannot see ───────────────────── */
export function ZInvisible({ complete }) {
  const [angle, setAngle] = useState(45)
  const [ghost, setGhost] = useState(null)
  const [before, setBefore] = useState({ zeros: 0, ones: 0 })
  const [after, setAfter] = useState({ zeros: 0, ones: 0 })
  const [gated, setGated] = useState(false)
  function measureBefore() {
    setBefore(sample(angle, 100))
  }
  function gate() {
    setGhost(angle)
    setAngle(applyGate(angle, GATES.Z))
    setGated(true)
  }
  function measureAfter() {
    const counts = sample(angle, 100)
    setAfter(counts)
    if (before.zeros + before.ones > 0) complete()
  }
  const measuredBefore = before.zeros + before.ones > 0
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} ghost={ghost} mirror={Z_MIRROR} odds label="The qubit" />
      <div className="qpc-panel">
        <div className="qpc-actions">
          <button type="button" className="btn-secondary" onClick={measureBefore} disabled={gated}>
            Measure 100 before
          </button>
          <button type="button" className="qpc-gate-btn" onClick={gate} disabled={gated || !measuredBefore}>
            Z
          </button>
          <button type="button" className="btn-primary" onClick={measureAfter} disabled={!gated}>
            Measure 100 after
          </button>
        </div>
        <div className="qpc-pair">
          <Counts zeros={before.zeros} ones={before.ones} label="Before Z, 100 measurements" />
          <Counts zeros={after.zeros} ones={after.ones} label="After Z, 100 measurements" />
        </div>
      </div>
    </div>
  )
}

/* ── 6. H from |0⟩ and from |1⟩ ──────────────────────────── */
export function HFromPoles({ complete }) {
  const [angle, setAngle] = useState(0)
  const [ghost, setGhost] = useState(null)
  const [hit, setHit] = useState({ plus: false, minus: false })
  function apply() {
    const after = applyGate(angle, GATES.H)
    setGhost(angle)
    setAngle(after)
    const next = { plus: hit.plus || (angle === 0 && after === 45), minus: hit.minus || (angle === 90 && after === -45) }
    setHit(next)
    if (next.plus && next.minus) complete()
  }
  function startAt(a) {
    setAngle(a)
    setGhost(null)
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} ghost={ghost} mirror marks={[{ angle: 45 }, { angle: -45 }]} label="The qubit" />
      <div className="qpc-panel">
        <div className="qpc-actions">
          <button type="button" className="btn-secondary" onClick={() => startAt(0)}>Start at |0⟩</button>
          <button type="button" className="btn-secondary" onClick={() => startAt(90)}>Start at |1⟩</button>
          <GateButtons gates={['H']} onGate={apply} />
        </div>
        <ul className="qpc-checklist">
          <li className={hit.plus ? 'is-done' : ''}>
            Send {ZERO} to 45 degrees<span className="sr-only">{hit.plus ? ' (done)' : ''}</span>
          </li>
          <li className={hit.minus ? 'is-done' : ''}>
            Send {ONE} to minus 45 degrees<span className="sr-only">{hit.minus ? ' (done)' : ''}</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

/* ── 7. Turn by any amount ───────────────────────────────── */
export function TurnDial({ complete, target = 60 }) {
  const [angle, setAngle] = useState(0)
  const [ghost, setGhost] = useState(null)
  const [theta, setTheta] = useState(30)
  function turn() {
    const after = applyGate(angle, { kind: 'RY', theta })
    setGhost(angle)
    setAngle(after)
    if (sameArrow(after, target, 2)) complete()
  }
  function reset() {
    setAngle(0)
    setGhost(null)
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} ghost={ghost} odds marks={[{ angle: target }]} label="The qubit" />
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: land on the mark at <b>{target} degrees</b></p>
        <div className="qpc-range">
          <label htmlFor="qpc-turn">Turn by <output>{theta > 0 ? '+' : ''}{theta} degrees</output></label>
          <input
            id="qpc-turn"
            type="range"
            min={-90}
            max={90}
            step={5}
            value={theta}
            onChange={(e) => setTheta(Number(e.target.value))}
          />
        </div>
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={turn}>Turn</button>
          <button type="button" className="btn-secondary" onClick={reset}>Back to |0⟩</button>
        </div>
      </div>
    </div>
  )
}

/* ── 8 and 12. Build a program that lands on a target ────── */
export function BuildProgram({ complete, start = 0, target = -45, hint }) {
  const [gates, setGates] = useState([])
  const path = runProgram(start, gates)
  const angle = path[path.length - 1]
  const ghost = path.length > 1 ? path[path.length - 2] : null
  function add(g) {
    const next = [...gates, g]
    setGates(next)
    const landed = runProgram(start, next).at(-1)
    if (sameArrow(landed, target)) complete()
  }
  function clear() {
    setGates([])
  }
  const solved = gates.length > 0 && sameArrow(angle, target)
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <QubitDial angle={angle} ghost={ghost} marks={[{ angle: target }]} label="The qubit" />
        <div className="qpc-panel">
          <p className="qpc-goal">
            Goal: from {start === 0 ? ZERO : ONE}, land on the mark at <b>{target} degrees</b>
          </p>
          <GateButtons onGate={add} />
          <div className="qpc-actions">
            <button type="button" className="btn-secondary" onClick={clear} disabled={gates.length === 0}>
              Clear
            </button>
          </div>
          {solved && (
            <p className="qpc-feedback is-right">
              <b>Landed.</b> {gates.length} {gates.length === 1 ? 'gate' : 'gates'} took the arrow there.
            </p>
          )}
          {!solved && gates.length >= 4 && hint && (
            <p className="qpc-feedback is-wrong"><b>Try Clear.</b> {hint}</p>
          )}
        </div>
      </div>
      <ProgramStrip gates={gates} start={start === 0 ? '|0⟩' : '|1⟩'} />
    </div>
  )
}

/* ── 9. Two programs, run step by step ───────────────────── */
function ProgramPlayer({ name, gates, start = 0, onDone }) {
  const path = runProgram(start, gates)
  const [cursor, setCursor] = useState(0)
  const [running, setRunning] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  // One gate every 650 ms, driven by a timer chain started here rather than
  // by an effect, so the step count is set only from the timer's callback.
  function run() {
    clearTimeout(timer.current)
    setCursor(0)
    setRunning(true)
    let i = 0
    const tick = () => {
      i += 1
      setCursor(i)
      if (i >= gates.length) {
        setRunning(false)
        onDone?.()
      } else {
        timer.current = setTimeout(tick, 650)
      }
    }
    timer.current = setTimeout(tick, 650)
  }
  return (
    <div className="qpc-twin">
      <p className="qpc-twin-name">{name}</p>
      <QubitDial angle={path[cursor]} ghost={cursor > 0 ? path[cursor - 1] : null} label={`Program ${name}`} />
      <ProgramStrip gates={gates} cursor={cursor} label={`Program ${name}`} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run} disabled={running}>
          {cursor === gates.length && !running ? 'Run again' : 'Run'}
        </button>
      </div>
    </div>
  )
}

export function TwoPrograms({ complete, done }) {
  const [ran, setRan] = useState({ A: false, B: false })
  const both = ran.A && ran.B
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        <ProgramPlayer name="A: H then X" gates={[GATES.H, GATES.X]} onDone={() => setRan((r) => ({ ...r, A: true }))} />
        <ProgramPlayer name="B: X then H" gates={[GATES.X, GATES.H]} onDone={() => setRan((r) => ({ ...r, B: true }))} />
      </div>
      {(both || done) && (
        <Choice
          done={done}
          question="Starting from |0⟩, do H then X and X then H land on the same arrow?"
          options={[
            'Yes, the order of gates never matters',
            'No, H then X lands at 45 degrees and X then H at minus 45',
            'No, X then H lands on |1⟩',
          ]}
          answer={1}
          hint="Look at where each program's arrow finished."
          why="Order matters. Each gate acts on wherever the arrow is now, so swapping two gates usually changes where it ends up."
          onCorrect={complete}
        />
      )}
      {!both && !done && <p className="qpc-caption">Run both programs, then answer.</p>}
    </div>
  )
}

/* ── 10. Every gate undoes itself ────────────────────────── */
export function UndoLab({ complete, start = 20 }) {
  const [angle, setAngle] = useState(start)
  const [ghost, setGhost] = useState(null)
  const [last, setLast] = useState(null) // { kind, before }
  const [undone, setUndone] = useState({ X: false, Z: false, H: false })
  function press(g) {
    const after = applyGate(angle, g)
    setGhost(angle)
    setAngle(after)
    if (last && last.kind === g.kind && sameArrow(after, last.before)) {
      const next = { ...undone, [g.kind]: true }
      setUndone(next)
      setLast(null)
      if (next.X && next.Z && next.H) complete()
    } else {
      setLast({ kind: g.kind, before: angle })
    }
  }
  return (
    <div className="qpc-dial-layout">
      <QubitDial angle={angle} ghost={ghost} marks={[{ angle: start }]} label="The qubit" />
      <div className="qpc-panel">
        <GateButtons onGate={press} />
        <ul className="qpc-checklist">
          {['X', 'Z', 'H'].map((k) => (
            <li key={k} className={undone[k] ? 'is-done' : ''}>
              {k} twice brings the arrow back<span className="sr-only">{undone[k] ? ' (done)' : ''}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/* ── 13. Predict a program, then run and measure it ──────── */
export function PredictProgram({ complete, done }) {
  const gates = [GATES.H, GATES.Z, GATES.H]
  const [predicted, setPredicted] = useState(done)
  const [ran, setRan] = useState(false)
  const [counts, setCounts] = useState({ zeros: 0, ones: 0 })
  const final = runProgram(0, gates).at(-1)
  function measure() {
    setCounts(sample(final, 100))
    if (predicted) complete()
  }
  return (
    <div className="qpc-stack">
      <Choice
        done={done}
        question="The program is H, then Z, then H, starting from |0⟩. What will 100 measurements give?"
        options={['About 50 of each', '0 every time', '1 every time']}
        answer={2}
        hint="Follow the arrow one gate at a time: H sends |0⟩ to 45, Z reflects in the |0⟩ axis, then H again."
        why="45, then minus 45, then straight up to |1⟩. Z alone changed nothing you could measure, but between two H gates it became a full flip."
        onCorrect={() => setPredicted(true)}
      />
      {(predicted || done) && (
        <div className="qpc-stack">
          <ProgramPlayer name="H, Z, H" gates={gates} onDone={() => setRan(true)} />
          <div className="qpc-dial-layout">
            <Counts zeros={counts.zeros} ones={counts.ones} label="100 measurements after the program" />
            <button type="button" className="btn-primary" onClick={measure} disabled={!ran}>
              {counts.zeros + counts.ones ? 'Measure 100 again' : 'Measure 100 copies'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
