import { useState } from 'react'
import {
  QUARTER_TURN_UT_US,
  afterWait,
  crossoverTime,
  errorBar,
  frontChance,
  linkedChance,
  linkedError,
  periodUT,
  sampleFront,
  separateError,
  turnDegrees,
} from '../../../lib/qpathSensing'
import Counts from '../player/Counts'
import Globe from '../player/Globe'
import LevelBars from '../player/LevelBars'
import PhaseDial from '../player/PhaseDial'
import Plot from '../player/Plot'
import { Picker, Slider } from './AClockMadeOfAQubitWidgets'

// The interactive figures of the sensing track, chapter 4, one per step that
// needs one. The steps themselves (copy, order, tasks) are in
// EntangledSensors.jsx. Separate qubits average down as the square root of
// their number; N qubits linked by H and CNOTs share one dial that turns N
// times as fast (lib/qpathSensing.js over lib/quantum/entangledProbes.js),
// until forgetting, which also multiplies by N, wins. Counts are measured
// (--signal through Counts); dials, fringes and errors are ink.

const wrap = (deg) => ((deg % 360) + 360) % 360
const one = (v) => Math.round(v * 10) / 10
const two = (v) => Math.round(v * 100) / 100

/** A program as chips, for circuits on more than one qubit. */
function Chips({ start, chips, label }) {
  return (
    <ol className="qpc-program" aria-label={label}>
      <li className="qpc-program-start">{start}</li>
      {chips.map((c) => (
        <li key={c} className="qpc-chip-item">
          <span className="qpc-chip-arrow" aria-hidden="true">→</span> <span className="qpc-chip">{c}</span>
        </li>
      ))}
    </ol>
  )
}

/* ── 1. Two separate clocks ──────────────────────────────── */
export function TwoClocks({ complete, field = QUARTER_TURN_UT_US, wait = 1, shots = 100, random = Math.random }) {
  const [runs, setRuns] = useState([null, null])
  const p = afterWait(field, wait)
  function run(i) {
    const next = runs.slice()
    next[i] = sampleFront(field, wait, shots, random)
    setRuns(next)
    if (next.every(Boolean)) complete()
  }
  const both = runs.every(Boolean)
  const total = both ? runs[0].plus + runs[1].plus : 0
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        {runs.map((r, i) => (
          <div key={i} className="qpc-twin">
            <p className="qpc-twin-name">Clock {i + 1}</p>
            <Globe point={p} labels={['north', 'front', 'east']} compact label={`Clock ${i + 1} after the wait`} />
            <div className="qpc-actions">
              <button type="button" className="btn-primary" onClick={() => run(i)}>Ask {shots} copies</button>
            </div>
            <Counts rows={[{ key: '+', n: r?.plus ?? 0 }, { key: '−', n: r?.minus ?? 0 }]} label={`Clock ${i + 1}, ${shots} answers`} />
          </div>
        ))}
      </div>
      <p className="qpc-readout">
        {both
          ? `Together: ${total} front out of ${2 * shots}. One clock's fraction wobbles by about ${two(errorBar(0.5, shots))}; the two together by about ${(errorBar(0.5, 2 * shots)).toFixed(3)}.`
          : 'Run both clocks.'}
      </p>
    </div>
  )
}

/* ── 3. The linked pair ──────────────────────────────────── */
export function LinkedPair({ complete, start = 5, wait = 1, tolerance = 10 }) {
  const [field, setField] = useState(start)
  const angle = turnDegrees(field, wait)
  const hit = (b) => Math.abs(wrap(2 * turnDegrees(b, wait)) - 180) <= tolerance
  function change(b) {
    setField(b)
    if (hit(b)) complete()
  }
  return (
    <div className="qpc-stack">
      <Chips start="|00⟩" chips={['H on the first', 'CNOT', 'the wait, on both', 'undo: CNOT, H']} label="The linked pair's program" />
      <div className="qpc-two-dials">
        <div className="qpc-twin">
          <p className="qpc-twin-name">One qubit alone</p>
          <PhaseDial angle={wrap(angle)} label="One qubit's dial" />
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">The linked pair</p>
          <PhaseDial angle={wrap(2 * angle)} marks={[180]} label="The pair's shared dial" />
        </div>
      </div>
      <p className="qpc-goal">Goal: the pair's dial at a <b>half turn</b>, within {tolerance} degrees</p>
      <Slider label="Field" value={field} min={0} max={20} step={0.5} unit="µT" onChange={change} />
      <p className="qpc-readout">
        One qubit turns {one(wrap(angle))} degrees; the pair's dial turns {one(wrap(2 * angle))}. Chance of 0 after
        undoing: {two(frontChance(field, wait))} alone, {two(linkedChance(2, field, wait))} for the pair.
      </p>
    </div>
  )
}

/* ── 4. The pair's fringe ────────────────────────────────── */
const PAIR_XS = Array.from({ length: 10 }, (_, i) => i * 4)

export function PairFringe({ complete, wait = 1, need = 10 }) {
  const [field, setField] = useState(0)
  const [seen, setSeen] = useState(() => new Set([0]))
  function change(b) {
    setField(b)
    const next = new Set(seen).add(b)
    setSeen(next)
    if (next.size >= need) complete()
  }
  const pair = PAIR_XS.map((b) => (seen.has(b) ? linkedChance(2, b, wait) : NaN))
  const single = PAIR_XS.map((b) => (seen.has(b) ? frontChance(b, wait) : NaN))
  return (
    <div className="qpc-stack">
      <Plot
        xs={PAIR_XS}
        series={[{ ys: pair, name: 'pair' }, { ys: single, dashed: true, name: 'one qubit' }]}
        here={field}
        visited={seen}
        yMin={0}
        yMax={1}
        xLabel="µT"
        yLabel="chance of 0"
        label="The pair's fringe, solid, against one qubit's, dashed"
      />
      <Slider label="Field" value={field} min={0} max={36} step={4} unit="µT" onChange={change} />
      <p className="qpc-readout">
        At {field} µT: {two(linkedChance(2, field, wait))} for the pair, {two(frontChance(field, wait))} for one qubit. Points traced: {seen.size} of {need}.
      </p>
      <p className="qpc-caption">One qubit's fringe repeats every {two(periodUT(wait))} µT; the pair's every {two(periodUT(wait, 2))} µT.</p>
    </div>
  )
}

/* ── 5. More qubits in the link ──────────────────────────── */
export function GhzLadder({ complete, field = 5, wait = 1, sizes = [1, 2, 3, 4] }) {
  const [n, setN] = useState(1)
  const [seen, setSeen] = useState(() => new Set([1]))
  function pick(k) {
    setN(k)
    const next = new Set(seen).add(k)
    setSeen(next)
    if (sizes.every((s) => next.has(s))) complete()
  }
  const angle = turnDegrees(field, wait)
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <PhaseDial angle={wrap(n * angle)} label={`The shared dial of ${n} linked qubits`} />
        <div className="qpc-panel">
          <Picker values={sizes} value={n} onPick={pick} name={(k) => `${k} linked`} label="How many qubits in the link" />
          <p className="qpc-readout">
            In {field} µT for {wait} µs, {n} linked {n === 1 ? 'qubit turns' : 'qubits turn'} the shared dial {one(n * angle)} degrees, and the fringe repeats every {two(periodUT(wait, n))} µT.
          </p>
        </div>
      </div>
      <LevelBars
        items={sizes.map((k) => ({ key: String(k), label: `${k} linked`, value: periodUT(wait, k), state: k === n ? 'best' : seen.has(k) ? undefined : 'dim' }))}
        format={(v) => v.toFixed(1)}
        unit=" µT"
        label="How often the fringe repeats"
      />
    </div>
  )
}

/* ── 7. The fade race ────────────────────────────────────── */
export function FadeRace({ complete, n = 4, gamma = 0.5, scale = 1.2 }) {
  const [wait, setWait] = useState(0)
  const worse = (t) => linkedError(n, t, gamma) > separateError(n, t, gamma)
  function change(value) {
    const t = Math.round(value * 100) / 100
    setWait(t)
    if (worse(t)) complete()
  }
  const rows = [
    { name: `${n} separate`, error: separateError(n, wait, gamma) },
    { name: `${n} linked`, error: linkedError(n, wait, gamma) },
  ]
  return (
    <div className="qpc-stack">
      <Slider label="Wait" value={wait} min={0} max={1.5} step={0.05} unit="µs" onChange={change} />
      <div className="qpc-race" role="img" aria-label={`Angle error after one shot, shorter is better: ${rows.map((r) => `${r.name} ${r.error.toFixed(3)}`).join(', ')}`}>
        {rows.map((r) => (
          <div key={r.name} className="qpc-race-row">
            <span className="qpc-race-label">{r.name}</span>
            <span className="qpc-race-track" aria-hidden="true">
              <span className="qpc-race-bar" style={{ width: `${Math.min(1, r.error / scale) * 100}%` }} />
            </span>
            <span className="qpc-race-value">{r.error.toFixed(3)}</span>
          </div>
        ))}
      </div>
      <p className="qpc-caption">
        {worse(wait)
          ? `Past about ${two(crossoverTime(n, gamma))} µs the linked sensor is the worse one: its fringe fades ${n} times as fast.`
          : 'The error of the angle read from one shot, in radians. A shorter bar is a better sensor.'}
      </p>
    </div>
  )
}
