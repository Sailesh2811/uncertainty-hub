import { useId, useState } from 'react'
import { FRONT, NORTH, WEST, applyGateB, point, probAlong } from '../../../lib/qpathBloch'
import { fidelityB, lengthOf, shrink } from '../../../lib/qpathNoise'
import Globe, { GlobeOdds } from '../player/Globe'
import Plot from '../player/Plot'
import { ProgramStripB } from './TheHiddenAngleWidgets'

// The interactive figures of Q-Path chapter 18, one per step that needs one.
// The steps themselves (copy, order, tasks) are in TheArrowShrinks.jsx. A
// qubit left alone shrinks: lib/qpathNoise.js::shrink fades the sideways
// part of the Bloch point on one clock and drifts its height toward |0> on
// another, and the Globe draws a point shorter than 1 inside the sphere.
// Time is in ticks, a made-up unit, so that the two clocks can be read as
// plain numbers; the real ones are named only in the recap.

const pct = (x) => Math.round(x * 100)
const TICKS = Array.from({ length: 31 }, (_, i) => i)

/** What is left of the point: its length, and how much of each part remains. */
function ShrinkReadout({ p, t, T1, T2 }) {
  return (
    <p className="qpc-readout" aria-label={`After ${t} ticks: length ${pct(lengthOf(p))} per cent, sideways part ${pct(Math.exp(-t / T2))} per cent, height memory ${pct(Math.exp(-t / T1))} per cent`}>
      <span>Length: <b>{pct(lengthOf(p))}%</b> of the way out</span>
      <span>Sideways part left: <b>{pct(Math.exp(-t / T2))}%</b></span>
      <span>Height memory left: <b>{pct(Math.exp(-t / T1))}%</b></span>
    </p>
  )
}

/* ── 1. Wait, one tick at a time ─────────────────────────── */
export function WaitTicks({ complete, T1 = 10, T2 = 4, need = 5 }) {
  const [t, setT] = useState(0)
  const [hit, setHit] = useState(false)
  const p = shrink(FRONT, t, T1, T2)
  function wait() {
    const next = t + 1
    setT(next)
    if (next >= need && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} height labels={['north', 'south', 'front']} label="The qubit, left alone" />
        <div className="qpc-panel">
          <p className="qpc-goal">Waited: <b>{t}</b> {t === 1 ? 'tick' : 'ticks'}</p>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={wait}>Wait one tick</button>
            <button type="button" className="btn-secondary" onClick={() => setT(0)} disabled={t === 0}>Start again</button>
          </div>
          <ShrinkReadout p={p} t={t} T1={T1} T2={T2} />
          <p className="qpc-caption">
            {t === 0
              ? 'At full length, on the surface, at the front.'
              : 'The point is no longer on the surface. Nothing was done to it.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 3. The sideways odds fade ───────────────────────────── */
export function FadeOdds({ complete, T1 = 30, T2 = 10, want = 75, tolerance = 1.5 }) {
  const uid = useId().replace(/:/g, '')
  const [t, setT] = useState(0)
  const [hit, setHit] = useState(false)
  const p = shrink(FRONT, t, T1, T2)
  const chance = probAlong(p, FRONT) * 100
  const curve = TICKS.map((k) => probAlong(shrink(FRONT, k, T1, T2), FRONT) * 100)
  function change(next) {
    setT(next)
    if (Math.abs(probAlong(shrink(FRONT, next, T1, T2), FRONT) * 100 - want) <= tolerance && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} axis={FRONT} axisLabel="front or back" labels={['north', 'front', 'back']} label="The qubit at the front, fading" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: a chance of front of <b>{want}%</b></p>
          <div className="qpc-range">
            <label htmlFor={`fade-${uid}`}>Time waited: <output>{t} ticks</output></label>
            <input id={`fade-${uid}`} type="range" min={0} max={30} step={1} value={t} onChange={(e) => change(Number(e.target.value))} />
          </div>
          <GlobeOdds point={p} axis={FRONT} plus="front" minus="back" label="Front or back" />
          <Plot xs={TICKS} ys={curve} here={t} xLabel="ticks" yLabel="chance of front, %" yMin={50} yMax={100} label="The chance of front against time" />
          <p className="qpc-caption">
            {hit && Math.abs(chance - want) <= tolerance
              ? `At ${t} ticks the chance reads ${Math.round(chance)}: the sideways part has halved.`
              : `Chance of front: ${Math.round(chance)} per cent.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 5. Two clocks ───────────────────────────────────────── */
export function TwoClocks({ complete, t = 5, start = [60, 0] }) {
  const uid = useId().replace(/:/g, '')
  const [T1, setT1] = useState(10)
  const [T2, setT2] = useState(10)
  const [hit, setHit] = useState(false)
  const p0 = point(start[0], start[1])
  const p = shrink(p0, t, T1, T2)
  const sideways = TICKS.map((k) => Math.exp(-k / T2))
  const height = TICKS.map((k) => Math.exp(-k / T1))
  function set(nextT1, nextT2) {
    setT1(nextT1)
    setT2(nextT2)
    if (nextT2 < nextT1 && !hit) {
      setHit(true)
      complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} ghost={p0} height labels={['north', 'south', 'front']} label={`The qubit after ${t} ticks`} />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: the sideways clock <b>shorter</b> than the height clock</p>
          <div className="qpc-sliders">
            <div className="qpc-range">
              <label htmlFor={`t2-${uid}`}>Sideways clock: <output>{T2} ticks</output></label>
              <input id={`t2-${uid}`} type="range" min={1} max={30} step={1} value={T2} onChange={(e) => set(T1, Number(e.target.value))} />
            </div>
            <div className="qpc-range">
              <label htmlFor={`t1-${uid}`}>Height clock: <output>{T1} ticks</output></label>
              <input id={`t1-${uid}`} type="range" min={1} max={30} step={1} value={T1} onChange={(e) => set(Number(e.target.value), T2)} />
            </div>
          </div>
          <ShrinkReadout p={p} t={t} T1={T1} T2={T2} />
          <Plot
            xs={TICKS}
            series={[{ ys: sideways, name: 'sideways part' }, { ys: height, dashed: true, name: 'height memory' }]}
            marks={[{ x: t, label: 'now' }]}
            xLabel="ticks"
            yLabel="what is left (solid: sideways, dashed: height)"
            yMin={0}
            yMax={1}
            label="The two fades against time"
          />
          <p className="qpc-caption">
            {T2 < T1
              ? 'The point flattens onto the pole axis before its height moves. The sideways part goes first.'
              : T2 > T1
                ? 'The point rises toward the north pole while keeping its lean. The height goes first.'
                : 'Both parts fade at the same rate. Move one clock.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 6. The race ─────────────────────────────────────────── */
const SHORT = [{ kind: 'H' }, { kind: 'S' }, { kind: 'Z' }]
const LONG = [{ kind: 'H' }, { kind: 'T' }, { kind: 'T' }, { kind: 'T' }, { kind: 'T' }, { kind: 'T' }, { kind: 'T' }]

/** The point after the first `k` gates, with one tick of shrinking per gate. */
function noisyRun(gates, k, T1, T2) {
  let p = NORTH.slice()
  for (let i = 0; i < Math.min(k, gates.length); i++) p = shrink(applyGateB(p, gates[i]), 1, T1, T2)
  return p
}

function RaceRow({ name, score, finished }) {
  return (
    <div className="qpc-race-row">
      <span className="qpc-race-label">{name}</span>
      <span className="qpc-race-track" aria-hidden="true">
        <span className="qpc-race-bar" style={{ width: `${pct(score)}%` }} />
      </span>
      <span className="qpc-race-value">{finished ? score.toFixed(2) : '·'}</span>
    </div>
  )
}

export function Race({ complete, T1 = 40, T2 = 20, bar = 0.9, target = WEST, programs = [SHORT, LONG] }) {
  const [tick, setTick] = useState(0)
  const [hit, setHit] = useState(false)
  const longest = Math.max(...programs.map((g) => g.length))
  const points = programs.map((g) => noisyRun(g, tick, T1, T2))
  const scores = points.map((p) => fidelityB(p, target))
  const finished = programs.map((g) => tick >= g.length)
  function next() {
    const t = Math.min(longest, tick + 1)
    setTick(t)
    const won = programs.some((g) => t >= g.length && fidelityB(noisyRun(g, t, T1, T2), target) >= bar)
    if (won && !hit) {
      setHit(true)
      complete()
    }
  }
  const names = ['3 gates', '7 gates']
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        {programs.map((g, i) => (
          <div key={i} className="qpc-twin">
            <p className="qpc-twin-name">{g.length} gates to the west point</p>
            <Globe point={points[i]} target={target} labels={['north', 'front', 'west']} compact label={`Program of ${g.length} gates, after ${Math.min(tick, g.length)}`} />
            <ProgramStripB gates={g} cursor={Math.min(tick, g.length)} start="|0⟩" label={`Program of ${g.length} gates`} />
          </div>
        ))}
      </div>
      <p className="qpc-goal">Tick <b>{tick}</b> of {longest}. Goal: a finished program with a score of <b>{bar}</b> or better</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={next} disabled={tick >= longest}>Next gate</button>
        <button type="button" className="btn-secondary" onClick={() => setTick(0)} disabled={tick === 0}>Start again</button>
      </div>
      <div className="qpc-race" role="img" aria-label={`Scores: ${programs.map((g, i) => `${g.length} gates ${finished[i] ? scores[i].toFixed(2) : 'not finished'}`).join(', ')}`}>
        {programs.map((g, i) => (
          <RaceRow key={i} name={names[i] ?? `${g.length} gates`} score={scores[i]} finished={finished[i]} />
        ))}
      </div>
      <p className="qpc-caption">
        {tick === 0 && 'Both programs start at |0⟩, full length. Press Next gate to run one gate of each.'}
        {tick > 0 && !finished.every(Boolean) && 'A score is printed when a program finishes. The bars show how close each point is to the target now.'}
        {finished.every(Boolean) && `Final scores: ${scores.map((s, i) => `${s.toFixed(2)} for ${programs[i].length} gates`).join(', ')}. Same target, same clocks, different number of ticks spent.`}
      </p>
    </div>
  )
}
