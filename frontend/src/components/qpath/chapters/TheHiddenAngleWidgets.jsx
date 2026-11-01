import { useState } from 'react'
import { sample } from '../../../lib/qpathQubit'
import {
  FRONT,
  amplitudesB,
  angles,
  applyGateB,
  gateLabelB,
  point,
  probAlong,
  probZeroB,
  runProgramB,
  sampleAlong,
} from '../../../lib/qpathBloch'
import Counts from '../player/Counts'
import { GlobeOdds } from '../player/Globe'
import PhaseDial from '../player/PhaseDial'
import QubitDial from '../player/QubitDial'
import SignedBars from '../player/SignedBars'

// The interactive figures of Q-Path chapter 6, one per step that needs one.
// The steps themselves (copy, order, tasks) are in TheHiddenAngle.jsx. The
// state is a point on the globe (lib/qpathBloch.js) even though the globe
// itself is not drawn until chapter 7: this chapter shows only the dial,
// the two shadows and the odds, and every number comes from that module.

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>
const H = { kind: 'H' }
const S = { kind: 'S' }
const T = { kind: 'T' }
const NORTH_AXIS = [0, 0, 1]
const MARKS = [0, 45, 90, 135, 180, 225, 270, 315]

/** A program as a strip of chips, with unit 2's gate names. */
export function ProgramStripB({ gates, cursor = gates.length, start = '|+⟩', label = 'Program' }) {
  return (
    <ol className="qpc-program" aria-label={label}>
      <li className="qpc-program-start">{start}</li>
      {gates.length === 0 && <li className="qpc-program-empty">no gates yet</li>}
      {gates.map((g, i) => (
        <li key={i} className="qpc-chip-item">
          <span className="qpc-chip-arrow" aria-hidden="true">→</span>{' '}
          <span className={`qpc-chip${i < cursor ? ' is-done' : ''}${i === cursor - 1 ? ' is-current' : ''}`}>
            {gateLabelB(g)}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** The two shadows of a point, as bars, with the dial's reading under the |1> bar. */
function Shadows({ p }) {
  const { a, b } = amplitudesB(p)
  return (
    <SignedBars
      label="The two shadows"
      showChance
      items={[
        { key: 'shadow on |0⟩', label: 'on |0⟩', value: a, tone: 'zero' },
        { key: 'shadow on |1⟩', label: 'on |1⟩', value: b, tone: 'one' },
      ]}
    />
  )
}

/* ── 1. Same shadows, two arrows ─────────────────────────── */
export function SameShadows({ complete, shots = 50 }) {
  const [counts, setCounts] = useState({ a: null, b: null })
  function run(which) {
    const next = { ...counts, [which]: sample(which === 'a' ? 45 : -45, shots) }
    setCounts(next)
    if (next.a && next.b) complete()
  }
  return (
    <div className="qpc-twins">
      {['a', 'b'].map((which) => (
        <div key={which} className="qpc-twin">
          <p className="qpc-twin-name">{which === 'a' ? 'Arrow A, at 45' : 'Arrow B, at minus 45'}</p>
          <QubitDial angle={which === 'a' ? 45 : -45} shadows odds label={`Arrow ${which.toUpperCase()}`} />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={() => run(which)}>Measure {shots}</button>
          </div>
          <Counts zeros={counts[which]?.zeros ?? 0} ones={counts[which]?.ones ?? 0} label={`Arrow ${which.toUpperCase()}, ${shots} measurements`} />
        </div>
      ))}
    </div>
  )
}

/* ── 2. Turn the dial, watch nothing move ────────────────── */
export function DialTurn({ complete, need = 6 }) {
  const [dial, setDial] = useState(0)
  const [seen, setSeen] = useState(() => new Set([0]))
  const p = point(90, dial)
  function onChange(d) {
    setDial(d)
    if (MARKS.includes(d)) {
      const next = new Set(seen).add(d)
      setSeen(next)
      if (next.size >= need) complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <PhaseDial angle={dial} onChange={onChange} marks={MARKS} label="The hidden dial, drag to turn it" />
        <div className="qpc-panel">
          <Shadows p={p} />
          <GlobeOdds point={p} label="Odds" />
          <p className="qpc-caption">
            {seen.size < need
              ? `Dial at ${dial} degrees. Stop at the marks: ${seen.size} of ${need} visited.`
              : 'All the way round, and the shadows and the odds never moved.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 4. The gates that turn the dial ─────────────────────── */
export function DialGates({ complete, goal = 180 }) {
  const [gates, setGates] = useState([])
  const path = runProgramB(FRONT, gates)
  const p = path.at(-1)
  const dial = Math.round(angles(p).dial)
  const solved = gates.length > 0 && Math.abs(dial - goal) < 0.5
  function add(g) {
    const next = [...gates, g]
    setGates(next)
    if (Math.abs(Math.round(angles(runProgramB(FRONT, next).at(-1)).dial) - goal) < 0.5) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <PhaseDial angle={dial} ghost={gates.length ? angles(path.at(-2)).dial : null} marks={[goal]} label="The hidden dial" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: land the dial on <b>{goal}</b>, the minus mark</p>
          <div className="qpc-actions" role="group" aria-label="Gates">
            <button type="button" className="qpc-gate-btn" onClick={() => add(S)} aria-label="S, a quarter turn of the dial">S</button>
            <button type="button" className="qpc-gate-btn" onClick={() => add(T)} aria-label="T, an eighth of a turn of the dial">T</button>
            <button type="button" className="btn-secondary" onClick={() => setGates([])} disabled={gates.length === 0}>Clear</button>
          </div>
          <p className="qpc-caption">S turns the dial a quarter turn (90 degrees). T turns it an eighth (45 degrees).</p>
          <GlobeOdds point={p} label="Odds" />
          <ProgramStripB gates={gates} />
          {solved && (
            <p className="qpc-feedback is-right">
              <b>There.</b> {gates.length} {gates.length === 1 ? 'gate' : 'gates'} to a half turn, which is exactly what Z does.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── 5. H turns the dial into odds ───────────────────────── */
const W = 320
const PLOT_H = 150
const PAD = { l: 34, r: 10, t: 10, b: 24 }
const DIALS = Array.from({ length: 25 }, (_, i) => i * 15)

function afterH(dial) {
  return probZeroB(applyGateB(point(90, dial), H))
}

function LensPlot({ dial, visited }) {
  const x = (d) => PAD.l + (d / 360) * (W - PAD.l - PAD.r)
  const y = (p) => PAD.t + (1 - p) * (PLOT_H - PAD.t - PAD.b)
  const curve = DIALS.map((d, i) => `${i ? 'L' : 'M'} ${x(d)} ${y(afterH(d))}`).join(' ')
  return (
    <div className="qpc-fringe" role="img" aria-label={`Chance of 0 after H against the dial: ${Math.round(afterH(dial) * 100)} per cent at ${dial} degrees`}>
      <svg viewBox={`0 0 ${W} ${PLOT_H}`}>
        <line className="axis" x1={PAD.l} y1={y(0)} x2={W - PAD.r} y2={y(0)} />
        <line className="axis" x1={PAD.l} y1={y(0)} x2={PAD.l} y2={y(1)} />
        <text x={PAD.l - 6} y={y(1) + 4} textAnchor="end">100%</text>
        <text x={PAD.l - 6} y={y(0.5) + 4} textAnchor="end">50%</text>
        <text x={PAD.l - 6} y={y(0) + 4} textAnchor="end">0%</text>
        <text x={x(0)} y={PLOT_H - 6} textAnchor="middle">0</text>
        <text x={x(90)} y={PLOT_H - 6} textAnchor="middle">90</text>
        <text x={x(180)} y={PLOT_H - 6} textAnchor="middle">180</text>
        <text x={x(270)} y={PLOT_H - 6} textAnchor="middle">270</text>
        <text x={x(360)} y={PLOT_H - 6} textAnchor="middle">360</text>
        <path className="curve" d={curve} />
        {DIALS.filter((d) => visited.has(d)).map((d) => (
          <circle key={d} className="traced" cx={x(d)} cy={y(afterH(d))} r="4" />
        ))}
        <circle className="here" cx={x(dial)} cy={y(afterH(dial))} r="6" />
      </svg>
    </div>
  )
}

export function HLens({ complete, wanted = [90, 270] }) {
  const [dial, setDial] = useState(0)
  const [visited, setVisited] = useState(() => new Set([0]))
  const p = point(90, dial)
  const out = applyGateB(p, H)
  const found = wanted.filter((w) => visited.has(w))
  function onChange(d) {
    setDial(d)
    if (d % 15 === 0) {
      const next = new Set(visited).add(d)
      setVisited(next)
      if (wanted.every((w) => next.has(w))) complete()
    }
  }
  return (
    <div className="qpc-stack">
      <ProgramStripB gates={[H]} start="dial" label="Program: the dial, then H" />
      <div className="qpc-globe-layout">
        <PhaseDial angle={dial} onChange={onChange} marks={wanted} label="The hidden dial, drag to turn it" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: find both dial settings where H gives a <b>fair coin</b></p>
          <GlobeOdds point={out} label="Odds after H" />
          <LensPlot dial={dial} visited={visited} />
          <p className="qpc-caption">
            {found.length < wanted.length
              ? `Chance of 0 after H: ${Math.round(probAlong(out, NORTH_AXIS) * 100)} per cent at ${dial} degrees. Found ${found.length} of ${wanted.length}.`
              : 'A quarter turn either way, and H gives a coin.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 8. Puzzle: a certain 1 from the dial and H ──────────── */
export function DialPuzzle({ complete, want = 1, shots = 50 }) {
  const [gates, setGates] = useState([])
  const [tried, setTried] = useState(null)
  const p = runProgramB(FRONT, gates).at(-1)
  const { lean, dial } = angles(p)
  function add(g) {
    setGates([...gates, g])
    setTried(null)
  }
  function run() {
    const counts = sampleAlong(p, NORTH_AXIS, shots)
    const pr = want === 1 ? 1 - probZeroB(p) : probZeroB(p)
    const solved = pr >= 0.995
    setTried({ counts, solved })
    if (solved) complete()
  }
  return (
    <div className="qpc-stack">
      <ProgramStripB gates={gates} />
      <div className="qpc-globe-layout">
        <PhaseDial angle={dial} label="The hidden dial" dim={lean > 179} />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: the program gives <b>{want}</b> every time</p>
          <div className="qpc-actions" role="group" aria-label="Gates">
            <button type="button" className="qpc-gate-btn" onClick={() => add(S)} aria-label="S, a quarter turn of the dial">S</button>
            <button type="button" className="qpc-gate-btn" onClick={() => add(T)} aria-label="T, an eighth of a turn of the dial">T</button>
            <button type="button" className="qpc-gate-btn" onClick={() => add(H)}>H</button>
            <button type="button" className="btn-secondary" onClick={() => { setGates([]); setTried(null) }} disabled={gates.length === 0}>Clear</button>
          </div>
          <p className="qpc-readout">
            <span>Dial <b>{Math.round(dial)}°</b></span>
            <span>Lean from {ZERO} <b>{Math.round(lean)}°</b></span>
          </p>
          <GlobeOdds point={p} label="Odds" />
          <button type="button" className="btn-primary" onClick={run}>Run and measure {shots}</button>
          {tried && <Counts zeros={tried.counts.plus} ones={tried.counts.minus} label={`${shots} measurements`} />}
          {tried && (
            tried.solved ? (
              <p className="qpc-feedback is-right"><b>Every one.</b> The dial was set so that H lands the arrow on {want === 1 ? ONE : ZERO}.</p>
            ) : (
              <p className="qpc-feedback is-wrong"><b>Not every time.</b> Where must the dial point before H for H to give {want === 1 ? ONE : ZERO}? Chapter 3 had the answer: the minus mark.</p>
            )
          )}
        </div>
      </div>
    </div>
  )
}
