import { Fragment, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { encodeProgram } from '../../../lib/codeShare'
import { BELL_GATES, BELL_PROGRAM, PARTS, PROGRAM_LINES, SHOTS } from '../../../lib/qpathProgram'
import { BELL, PATTERNS, ZERO_ZERO, probs, runProgram2, sampleAll } from '../../../lib/qpathTwoQubits'
import Checklist from '../player/Checklist'
import CircuitDiagram from '../player/CircuitDiagram'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'

// The interactive figures of Q-Path chapter 23, one per step that needs one.
// The steps themselves (copy, order, tasks) are in YourFirstProgram.jsx.
// The program is lib/qpathProgram.js::BELL_PROGRAM, the one string the
// Compiler link carries and the backend test runs; every count drawn here
// comes from lib/qpathTwoQubits.js. Nothing records a visit to the Compiler:
// the checklist is the reader's word.

const MONO = { fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 500, lineHeight: 1.5 }
const LISTING = { margin: 0, padding: 0, whiteSpace: 'pre-wrap', overflowX: 'auto', ...MONO }

/** The part of the drawing a tapped line is (one meter stands for both). */
const SELECTS = {
  h: { kind: 'gate', index: 0 },
  cx: { kind: 'cnot', index: 1 },
  measure: { kind: 'meter', index: 0 },
  run: null,
}

/** The line a tapped part of the drawing is (a wire has no line of its own). */
const LINE_OF_PART = { gate: 'h', cnot: 'cx', meter: 'measure' }

/** The counts the program should print, from the state it builds. */
function predictedCounts(state) {
  const p = probs(state)
  return PATTERNS.map((key, i) => ({ key, value: Math.round(p[i] * SHOTS) }))
}

/** The program as a listing; with `onTap`, each key line is a button. */
export function ProgramListing({ onTap = null, active = null, label = 'The program' }) {
  return (
    <pre className="qpc-panel" style={LISTING} aria-label={label}>
      {PROGRAM_LINES.map((line, i) => (
        <Fragment key={line.number}>
          {i > 0 && '\n'}
          {onTap && line.part ? (
            <button
              type="button"
              className={`qpc-chip-btn${active === line.part ? ' is-on' : ''}`}
              style={{ ...MONO, minHeight: 32, padding: '2px 8px', textAlign: 'left' }}
              aria-pressed={active === line.part}
              aria-label={`Line ${line.number}, ${line.text}`}
              onClick={() => onTap(line.part)}
            >
              {line.text}
            </button>
          ) : (
            line.text
          )}
        </Fragment>
      ))}
    </pre>
  )
}

/* ── 1. Tap each key line ────────────────────────────────── */
export function TapLines({ complete }) {
  const [active, setActive] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const total = Object.keys(PARTS).length
  function tap(part) {
    setActive(part)
    const next = new Set(seen).add(part)
    setSeen(next)
    if (next.size === total && seen.size === total - 1) complete()
  }
  const words = active ? PARTS[active] : null
  return (
    <div className="qpc-stack">
      <ProgramListing onTap={tap} active={active} />
      <CircuitDiagram
        n={2}
        gates={BELL_GATES}
        measure
        selected={SELECTS[active] ?? null}
        onSelect={(part) => {
          const line = LINE_OF_PART[part.kind]
          if (line) tap(line)
        }}
        label="The circuit the program builds"
      />
      {active === 'run' && (
        <LevelBars items={predictedCounts(BELL)} max={SHOTS} label={`What the run should print, out of ${SHOTS.toLocaleString()}`} />
      )}
      <p className="qpc-readout">
        {words ? (
          <>
            <b>{words.name}</b>
            <span>{words.says}</span>
          </>
        ) : (
          <span>Tap the h, cx, measure and counts lines to see which part of the drawing each one is. Tapping a part of the drawing finds its line.</span>
        )}
      </p>
      <p className="qpc-caption">
        Lines read: <span className="qpc-tally">{seen.size} of {total}</span>
      </p>
    </div>
  )
}

/* ── 4. Run it here first ────────────────────────────────── */
export function RunHere({ complete, random = Math.random }) {
  const [counts, setCounts] = useState(null)
  function run() {
    setCounts(sampleAll(BELL, SHOTS, random))
    complete()
  }
  const printed = counts
    ? PATTERNS.filter((k) => counts[k] > 0).map((k) => `${k} ${counts[k]}`).join('\n')
    : null
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run {SHOTS.toLocaleString()} shots here</button>
      </div>
      <Counts rows={PATTERNS.map((k) => ({ key: k, n: counts?.[k] ?? 0 }))} label={`${SHOTS.toLocaleString()} shots`} />
      {printed && (
        <>
          <p className="qpc-caption">What the program prints, one label and its count per line:</p>
          <pre className="qpc-panel" style={LISTING} aria-label="The printed output">{printed}</pre>
        </>
      )}
    </div>
  )
}

/* ── 5. Open the Compiler ────────────────────────────────── */
export function OpenCompiler({ complete }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [fallback, setFallback] = useState(null)
  async function open() {
    setBusy(true)
    const result = await encodeProgram(BELL_PROGRAM, 'qiskit')
    setBusy(false)
    if (result.fragment) navigate(`/compiler#${result.fragment}`)
    else setFallback(result.error)
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={open} disabled={busy}>Open in the Compiler</button>
      </div>
      {fallback && (
        <>
          <p className="qpc-feedback is-wrong">
            <b>No link this time.</b> {fallback} <Link to="/compiler">Open the Compiler</Link> and paste the program in by
            hand:
          </p>
          <ProgramListing label="The program to paste" />
        </>
      )}
      <Checklist
        label="What to do in the Compiler"
        complete={complete}
        items={[
          'The Compiler opened with the program in the editor',
          'Run finished with no error',
          `The output lists 00 and 11, each near ${SHOTS / 2}`,
        ]}
      />
    </div>
  )
}

/* ── 6. Swap H for a turn ────────────────────────────────── */
export function TurnInstead({ complete, want = 0.75, tolerance = 0.03 }) {
  const [theta, setTheta] = useState(45)
  const [solved, setSolved] = useState(false)
  const gates = [
    { kind: 'RY', on: 0, theta },
    { kind: 'CNOT', control: 0, target: 1 },
  ]
  const state = runProgram2(ZERO_ZERO, gates).at(-1)
  const p = probs(state)
  const hit = Math.abs(p[3] - want) <= tolerance
  function onChange(e) {
    const next = Number(e.target.value)
    setTheta(next)
    const q = probs(runProgram2(ZERO_ZERO, [{ kind: 'RY', on: 0, theta: next }, { kind: 'CNOT' }]).at(-1))
    if (Math.abs(q[3] - want) <= tolerance && !solved) {
      setSolved(true)
      complete()
    }
  }
  const radians = ((2 * theta * Math.PI) / 180).toFixed(3)
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: about <b>{Math.round(want * SHOTS)}</b> of the {SHOTS.toLocaleString()} shots on 11</p>
      <div className="qpc-range">
        <label htmlFor="qpc-turn-instead">
          Turn on the first qubit, instead of H: <output htmlFor="qpc-turn-instead">{theta}°</output>
        </label>
        <input id="qpc-turn-instead" type="range" min={0} max={90} step={1} value={theta} onChange={onChange} />
      </div>
      <CircuitDiagram n={2} gates={gates} measure label="The circuit with the turn in place of H" />
      <p className="qpc-readout">
        <b>qc.ry({radians}, 0)</b>
        <span>takes the place of qc.h(0). Qiskit measures the turn in radians on the globe of chapter 7, where every half-circle angle is doubled.</span>
      </p>
      <LevelBars items={predictedCounts(state)} max={SHOTS} label={`Predicted counts out of ${SHOTS.toLocaleString()}`} />
      <p className="qpc-caption">
        {hit
          ? `Found. A turn of ${theta} degrees puts about ${Math.round(p[3] * SHOTS)} shots on 11 and the rest on 00.`
          : theta === 45
            ? 'At 45 degrees the turn is H: 512 and 512.'
            : `${Math.round(p[3] * SHOTS)} on 11 and ${Math.round(p[0] * SHOTS)} on 00. The two still agree every time.`}
      </p>
    </div>
  )
}
