import { useState } from 'react'
import { applyGate, applyH, fringe, hPieces, measure, probOne, probZero, runProgram, sample } from '../../../lib/qpathQubit'
import Counts from '../player/Counts'
import QubitDial from '../player/QubitDial'
import SignedBars from '../player/SignedBars'
import { ProgramStrip } from './GatesTurnTheArrowWidgets'

// The interactive figures of Q-Path chapter 3, one per step that needs one.
// The steps themselves (copy, order, tasks) are in Interference.jsx. The
// pieces H sends to each answer come from lib/qpathQubit.js::hPieces, and
// every program runs through runProgram, so the figures do no maths.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const H = { kind: 'H' }
const Z = { kind: 'Z' }

/** The two pieces at each answer, as signed bars, with their sum. */
export function Pieces({ angle }) {
  const p = hPieces(angle)
  const group = (title, g) => (
    <div className="qpc-pieces-group">
      <p className="qpc-pieces-title">{title}</p>
      <SignedBars
        label={title}
        showChance={false}
        items={[
          { key: 'from |0⟩', label: 'from |0⟩', value: g.fromZero, tone: 'zero' },
          { key: 'from |1⟩', label: 'from |1⟩', value: g.fromOne, tone: 'one' },
          { key: 'sum', label: 'sum', value: g.sum },
        ]}
      />
    </div>
  )
  return (
    <div className="qpc-pieces">
      {group('Pieces to |0⟩', p.to0)}
      {group('Pieces to |1⟩', p.to1)}
    </div>
  )
}

/* ── 2. Drag the input, read the pieces ──────────────────── */
export function PathSum({ complete, cancelAt = 1, start = 20 }) {
  const [angle, setAngle] = useState(start)
  function onChange(a) {
    setAngle(a)
    const p = hPieces(a)
    const sum = cancelAt === 1 ? p.to1.sum : p.to0.sum
    if (Math.abs(sum) <= 0.01) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">Before H</p>
          <QubitDial angle={angle} onChange={onChange} shadows mirror label="Input arrow, drag to point it" />
        </div>
        <div>
          <p className="qpc-twin-name">After H</p>
          <QubitDial angle={applyH(angle)} odds label="Arrow after H" />
        </div>
      </div>
      <p className="qpc-goal">
        Goal: find the arrow whose two pieces to {cancelAt === 1 ? ONE : ZERO} <b>cancel</b>
      </p>
      <Pieces angle={angle} />
    </div>
  )
}

/* ── 4. Flip a sign, flip the answer ─────────────────────── */
export function SignFlip({ complete }) {
  const [withZ, setWithZ] = useState(false)
  const [seen, setSeen] = useState({ plain: false, flipped: false })
  const [ran, setRan] = useState(false)
  const input = withZ ? applyGate(45, Z) : 45
  const output = applyH(input)
  function run() {
    setRan(true)
    const next = { plain: seen.plain || !withZ, flipped: seen.flipped || withZ }
    setSeen(next)
    if (next.plain && next.flipped) complete()
  }
  function toggle() {
    setWithZ(!withZ)
    setRan(false)
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">{withZ ? 'After Z' : 'The arrow at 45'}</p>
          <QubitDial angle={input} shadows mirror={{ angle: 0, label: 'Z mirror' }} label="Input arrow" />
        </div>
        <div>
          <p className="qpc-twin-name">After H</p>
          <QubitDial angle={ran ? output : input} ghost={ran ? input : null} odds label="Arrow after H" dim={!ran} />
        </div>
      </div>
      <div className="qpc-actions">
        <button type="button" className={`qpc-gate-btn${withZ ? ' is-on' : ''}`} onClick={toggle} aria-pressed={withZ}>
          Z {withZ ? 'on' : 'off'}
        </button>
        <button type="button" className="btn-primary" onClick={run} disabled={ran}>
          Apply H
        </button>
      </div>
      <ul className="qpc-checklist">
        <li className={seen.plain ? 'is-done' : ''}>
          Without Z, H lands on {ZERO}<span className="sr-only">{seen.plain ? ' (done)' : ''}</span>
        </li>
        <li className={seen.flipped ? 'is-done' : ''}>
          With Z, H lands on {ONE}<span className="sr-only">{seen.flipped ? ' (done)' : ''}</span>
        </li>
      </ul>
      <Pieces angle={input} />
    </div>
  )
}

/* ── 5 and 9. The fringe: H, turn, H ─────────────────────── */
const W = 320
const PLOT_H = 150
const PAD = { l: 34, r: 10, t: 10, b: 24 }
const THETAS = Array.from({ length: 19 }, (_, i) => i * 5)

function FringePlot({ theta, visited }) {
  const x = (t) => PAD.l + (t / 90) * (W - PAD.l - PAD.r)
  const y = (p) => PAD.t + (1 - p) * (PLOT_H - PAD.t - PAD.b)
  const curve = THETAS.map((t, i) => `${i ? 'L' : 'M'} ${x(t)} ${y(fringe(t))}`).join(' ')
  return (
    <div className="qpc-fringe" role="img" aria-label={`Chance of 0 against the turn: ${Math.round(fringe(theta) * 100)} per cent at ${theta} degrees`}>
      <svg viewBox={`0 0 ${W} ${PLOT_H}`}>
        <line className="axis" x1={PAD.l} y1={y(0)} x2={W - PAD.r} y2={y(0)} />
        <line className="axis" x1={PAD.l} y1={y(0)} x2={PAD.l} y2={y(1)} />
        <text x={PAD.l - 6} y={y(1) + 4} textAnchor="end">100%</text>
        <text x={PAD.l - 6} y={y(0.5) + 4} textAnchor="end">50%</text>
        <text x={PAD.l - 6} y={y(0) + 4} textAnchor="end">0%</text>
        <text x={x(0)} y={PLOT_H - 6} textAnchor="middle">0</text>
        <text x={x(45)} y={PLOT_H - 6} textAnchor="middle">45</text>
        <text x={x(90)} y={PLOT_H - 6} textAnchor="middle">90 degrees</text>
        <path className="curve" d={curve} />
        {THETAS.filter((t) => visited.has(t)).map((t) => (
          <circle key={t} className="traced" cx={x(t)} cy={y(fringe(t))} r="4" />
        ))}
        <circle className="here" cx={x(theta)} cy={y(fringe(theta))} r="6" />
      </svg>
    </div>
  )
}

export function FringeTrace({ complete, need = 10 }) {
  const [theta, setTheta] = useState(0)
  const [visited, setVisited] = useState(() => new Set([0]))
  const out = runProgram(0, [H, { kind: 'RY', theta }, H]).at(-1)
  function onChange(e) {
    const t = Number(e.target.value)
    setTheta(t)
    const next = new Set(visited).add(t)
    setVisited(next)
    if (next.size >= need) complete()
  }
  return (
    <div className="qpc-stack">
      <ProgramStrip gates={[H, { kind: 'RY', theta }, H]} />
      <div className="qpc-dial-layout">
        <QubitDial angle={out} odds label="Arrow at the end of the program" />
        <div className="qpc-panel">
          <div className="qpc-range">
            <label htmlFor="qpc-fringe-turn">Turn between the two H gates: <output>{theta} degrees</output></label>
            <input id="qpc-fringe-turn" type="range" min={0} max={90} step={5} value={theta} onChange={onChange} />
          </div>
          <FringePlot theta={theta} visited={visited} />
          <p className="qpc-caption">
            {visited.size < need ? `Sweep the turn to trace the curve: ${visited.size} of ${need} points.` : 'The whole curve is traced.'}
          </p>
        </div>
      </div>
    </div>
  )
}

export function AimCertain({ complete, want = 1 }) {
  const [theta, setTheta] = useState(30)
  const [tried, setTried] = useState(null)
  const out = runProgram(0, [H, { kind: 'RY', theta }, H]).at(-1)
  function run() {
    const counts = sample(out, 50)
    const p = want === 1 ? probOne(out) : probZero(out)
    const solved = p >= 0.995
    setTried({ counts, solved })
    if (solved) complete()
  }
  return (
    <div className="qpc-stack">
      <ProgramStrip gates={[H, { kind: 'RY', theta }, H]} />
      <div className="qpc-dial-layout">
        <QubitDial angle={out} odds label="Arrow at the end of the program" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: the program gives <b>{want}</b> every time</p>
          <div className="qpc-range">
            <label htmlFor="qpc-aim-turn">Turn between the two H gates: <output>{theta} degrees</output></label>
            <input
              id="qpc-aim-turn"
              type="range"
              min={0}
              max={90}
              step={5}
              value={theta}
              onChange={(e) => { setTheta(Number(e.target.value)); setTried(null) }}
            />
          </div>
          <button type="button" className="btn-primary" onClick={run}>Run and measure 50</button>
          {tried && <Counts zeros={tried.counts.zeros} ones={tried.counts.ones} label="50 measurements" />}
          {tried && (
            tried.solved ? (
              <p className="qpc-feedback is-right"><b>Every one.</b> The pieces to {want === 1 ? ZERO : ONE} cancel exactly.</p>
            ) : (
              <p className="qpc-feedback is-wrong"><b>Not every time.</b> Which turn makes the two pieces to {want === 1 ? ZERO : ONE} equal and opposite?</p>
            )
          )}
        </div>
      </div>
    </div>
  )
}

/* ── 7. Peeking in the middle ────────────────────────────── */
function peekRun(shots, random = Math.random) {
  let zeros = 0
  for (let i = 0; i < shots; i++) {
    const { after } = measure(applyH(0), random) // measured between the two H gates
    const { outcome } = measure(applyH(after), random)
    if (outcome === 0) zeros++
  }
  return { zeros, ones: shots - zeros }
}

export function PeekRun({ complete }) {
  const [a, setA] = useState({ zeros: 0, ones: 0 })
  const [b, setB] = useState({ zeros: 0, ones: 0 })
  function runA() {
    const next = sample(runProgram(0, [H, H]).at(-1), 100)
    setA(next)
    if (b.zeros + b.ones > 0) complete()
  }
  function runB() {
    const next = peekRun(100)
    setB(next)
    if (a.zeros + a.ones > 0) complete()
  }
  return (
    <div className="qpc-twins">
      <div className="qpc-twin">
        <p className="qpc-twin-name">A: left alone</p>
        <ProgramStrip gates={[H, H]} label="Program A" />
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={runA}>Run 100</button>
        </div>
        <Counts zeros={a.zeros} ones={a.ones} label="Program A, 100 measurements" />
      </div>
      <div className="qpc-twin">
        <p className="qpc-twin-name">B: measured in the middle</p>
        <ol className="qpc-program" aria-label="Program B">
          <li className="qpc-program-start">|0⟩</li>
          <li><span className="qpc-chip-arrow" aria-hidden="true">→</span> <span className="qpc-chip is-done">H</span></li>
          <li><span className="qpc-chip-arrow" aria-hidden="true">→</span> <span className="qpc-chip is-done">Measure</span></li>
          <li><span className="qpc-chip-arrow" aria-hidden="true">→</span> <span className="qpc-chip is-done">H</span></li>
        </ol>
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={runB}>Run 100</button>
        </div>
        <Counts zeros={b.zeros} ones={b.ones} label="Program B, 100 measurements" />
      </div>
    </div>
  )
}
