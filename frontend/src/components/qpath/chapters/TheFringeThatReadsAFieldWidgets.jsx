import { useMemo, useState } from 'react'
import { NORTH, pointAlong, probAlong, runProgramB, sampleAlong } from '../../../lib/qpathBloch'
import { frontChance, ramseyProgram, sampleFront, turnDegrees } from '../../../lib/qpathSensing'
import Counts from '../player/Counts'
import Globe, { GlobeOdds } from '../player/Globe'
import Plot from '../player/Plot'
import { ProgramStripB } from './TheHiddenAngleWidgets'
import { Picker, Slider } from './AClockMadeOfAQubitWidgets'

// The interactive figures of the sensing track, chapter 2, one per step that
// needs one. The steps themselves (copy, order, tasks) are in
// TheFringeThatReadsAField.jsx. The Ramsey sequence is H, a dial turn set by
// the field, then H, run from the north pole (lib/qpathSensing.js); its
// chance of 0 against the field is the fringe. Counts are measured answers
// (--signal through Counts); the fringe and the chances are ink.

const H = { kind: 'H' }
const S = { kind: 'S' }
const pct = (p) => Math.round(p * 100)
const two = (v) => Math.round(v * 100) / 100
/** The program as the strip shows it: the dial turn rounded to two places. */
const shown = (gates) => gates.map((g) => (g.kind === 'RZ' ? { ...g, theta: two(g.theta) } : g))

/* ── 1. The sequence on the globe ────────────────────────── */
export function RamseySteps({ complete, field = 10, wait = 1 }) {
  const gates = ramseyProgram(field, wait)
  const path = runProgramB(NORTH, gates)
  const [cursor, setCursor] = useState(0)
  const p = path[cursor]
  const trail = cursor > 0 ? Array.from({ length: 25 }, (_, k) => pointAlong(NORTH, gates, cursor - 1 + k / 24)) : null
  function next() {
    const c = cursor + 1
    setCursor(c)
    if (c >= gates.length) complete()
  }
  const notes = [
    'The qubit starts at the north pole, |0⟩.',
    'H moves it to the front point, on the equator.',
    `The wait: ${field} µT for ${wait} µs turns the dial ${two(turnDegrees(field, wait))} degrees round the equator.`,
    'The second H turns the globe back, so the dial angle becomes a height, and the height is what up or down can see.',
  ]
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} ghost={cursor > 0 ? path[cursor - 1] : null} path={trail} labels={['north', 'south', 'front', 'east']} height label="The qubit during the sequence" />
        <div className="qpc-panel">
          <ProgramStripB gates={shown(gates)} cursor={cursor} start="|0⟩" label="The sensing sequence" />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={next} disabled={cursor >= gates.length}>Next gate</button>
            <button type="button" className="btn-secondary" onClick={() => setCursor(0)} disabled={cursor === 0}>Start again</button>
          </div>
          <GlobeOdds point={p} axis={NORTH} label="Up or down" />
          <p className="qpc-caption" aria-live="polite">{notes[cursor]}</p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. Trace the fringe ─────────────────────────────────── */
const TRACE_XS = Array.from({ length: 13 }, (_, i) => i * 3)

export function TraceFringe({ complete, wait = 1, need = 12 }) {
  const [field, setField] = useState(0)
  const [seen, setSeen] = useState(() => new Set([0]))
  function change(b) {
    setField(b)
    const next = new Set(seen).add(b)
    setSeen(next)
    if (next.size >= need) complete()
  }
  const ys = TRACE_XS.map((b) => (seen.has(b) ? frontChance(b, wait) : NaN))
  return (
    <div className="qpc-stack">
      <Plot
        xs={TRACE_XS}
        ys={ys}
        here={field}
        visited={seen}
        yMin={0}
        yMax={1}
        xLabel="µT"
        yLabel="chance of 0"
        label={`The fringe at a wait of ${wait} µs`}
      />
      <Slider label="Field" value={field} min={0} max={36} step={3} unit="µT" onChange={change} />
      <p className="qpc-readout">
        At {field} µT the chance of 0 is {two(frontChance(field, wait))}. Points traced: {seen.size} of {need}.
      </p>
    </div>
  )
}

/* ── 4. Find the steep part ──────────────────────────────── */
const SLOPE_XS = Array.from({ length: 37 }, (_, i) => i)

export function SlopeProbe({ complete, wait = 1, bar = 0.08 }) {
  const [home, setHome] = useState(0)
  const ys = useMemo(() => SLOPE_XS.map((b) => frontChance(b, wait)), [wait])
  const moved = (b) => Math.abs(frontChance(b + 1, wait) - frontChance(b, wait))
  function change(b) {
    setHome(b)
    if (moved(b) >= bar) complete()
  }
  const m = moved(home)
  return (
    <div className="qpc-stack">
      <Plot xs={SLOPE_XS} ys={ys} here={home} marks={[{ x: home + 1, label: '+1 µT' }]} yMin={0} yMax={1} xLabel="µT" yLabel="chance of 0" label="The fringe at 1 µs" />
      <p className="qpc-goal">Goal: a home field where 1 µT more moves the chance by at least <b>{bar}</b></p>
      <Slider label="Home field" value={home} min={0} max={20} step={1} unit="µT" onChange={change} />
      <p className="qpc-readout">
        From {home} to {home + 1} µT the chance of 0 moves from {two(frontChance(home, wait))} to {two(frontChance(home + 1, wait))}, a change of {m.toFixed(3)}.
      </p>
      <p className="qpc-caption">{m >= bar ? 'Steep enough. Here a small change of field is a big change of count.' : 'Too flat here. Look for where the fringe falls fastest.'}</p>
    </div>
  )
}

/* ── 6. The bias turn ────────────────────────────────────── */
export function BiasTwins({ complete, field = 1, wait = 1, shots = 200, random = Math.random }) {
  const theta = turnDegrees(field, wait)
  const programs = [
    [H, { kind: 'RZ', theta }, H],
    [H, { kind: 'RZ', theta }, S, H],
  ]
  const ends = programs.map((g) => runProgramB(NORTH, g).at(-1))
  const zeroField = programs.map((g) => runProgramB(NORTH, g.map((x) => (x.kind === 'RZ' ? { kind: 'RZ', theta: 0 } : x))).at(-1))
  const [runs, setRuns] = useState([null, null])
  function run(i) {
    const next = runs.slice()
    const r = sampleAlong(ends[i], NORTH, shots, random)
    next[i] = { zeros: r.plus, ones: r.minus }
    setRuns(next)
    if (next.every(Boolean)) complete()
  }
  const names = ['A: H, the wait, H', 'B: H, the wait, S, H']
  const shift = (i) => Math.abs(pct(probAlong(ends[i], NORTH)) - pct(probAlong(zeroField[i], NORTH)))
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        {programs.map((g, i) => (
          <div key={i} className="qpc-twin">
            <p className="qpc-twin-name">{names[i]}</p>
            <ProgramStripB gates={shown(g)} start="|0⟩" label={`Program ${i ? 'B' : 'A'}`} />
            <div className="qpc-actions">
              <button type="button" className="btn-primary" onClick={() => run(i)}>Ask {shots} copies</button>
            </div>
            <Counts zeros={runs[i]?.zeros ?? 0} ones={runs[i]?.ones ?? 0} label={`Program ${i ? 'B' : 'A'}, ${shots} answers`} />
          </div>
        ))}
      </div>
      <p className="qpc-caption">
        {runs.every(Boolean)
          ? `A field of ${field} µT moves the chance of 0 by ${shift(0)} points in A and by ${shift(1)} points in B.`
          : `A field of ${field} µT for ${wait} µs: a turn of ${two(theta)} degrees. Run both programs.`}
      </p>
    </div>
  )
}

/* ── 7. Two fields, one count ────────────────────────────── */
export function WrapPuzzle({ complete, fields = [3, 38.7], waits = [1, 0.5, 0.25], shots = 200, random = Math.random }) {
  const [wait, setWait] = useState(waits[0])
  const [runs, setRuns] = useState(null)
  const [ran, setRan] = useState(() => new Set())
  function run() {
    setRuns({ wait, counts: fields.map((b) => sampleFront(b, wait, shots, random)) })
    const next = new Set(ran).add(wait)
    setRan(next)
    if (next.has(1) && [...next].some((t) => t <= 0.5)) complete()
  }
  function pick(t) {
    setWait(t)
    setRuns(null)
  }
  return (
    <div className="qpc-stack">
      <Picker values={waits} value={wait} onPick={pick} name={(t) => `${t} µs`} label="How long to wait" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run both fields</button>
      </div>
      <div className="qpc-twins">
        {fields.map((b, i) => (
          <div key={b} className="qpc-twin">
            <p className="qpc-twin-name">{b} µT</p>
            <Counts zeros={runs?.counts[i].plus ?? 0} ones={runs?.counts[i].minus ?? 0} label={`${b} µT at ${wait} µs, ${shots} answers`} />
          </div>
        ))}
      </div>
      <p className="qpc-caption">
        {runs
          ? `At ${runs.wait} µs the dials turn ${two(turnDegrees(fields[0], runs.wait))} and ${two(turnDegrees(fields[1], runs.wait))} degrees.`
          : 'Run both fields at 1 µs, then at a shorter wait.'}
      </p>
    </div>
  )
}
