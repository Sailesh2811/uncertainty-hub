import { useMemo, useState } from 'react'
import { FRONT } from '../../../lib/qpathBloch'
import {
  QUARTER_TURN_UT_US,
  errorAgainstWait,
  errorBar,
  fieldErrorUT,
  frontChance,
  sampleFront,
  shrunkPoint,
  spreadOf,
  waitGrid,
  waveHeight,
} from '../../../lib/qpathSensing'
import Globe, { GlobeOdds } from '../player/Globe'
import Plot from '../player/Plot'
import { Slider } from './AClockMadeOfAQubitWidgets'

// The interactive figures of the sensing track, chapter 3, one per step that
// needs one. The steps themselves (copy, order, tasks) are in
// NoiseSetsTheLimit.jsx. Every count is a run of coin tosses, so it
// wobbles; the wobble shrinks as one over the square root of the shots; and
// the fringe fades with the wait, so there is a best wait
// (lib/qpathSensing.js). Measured counts take --signal (the dot strip with
// is-measured); computed spreads, error bars and fringes are ink.

const two = (v) => Math.round(v * 100) / 100
const three = (v) => v.toFixed(3)

/* ── 1. Eight runs of a hundred ──────────────────────────── */
export function EightRuns({ complete, field = QUARTER_TURN_UT_US, wait = 1, shots = 100, need = 8, random = Math.random }) {
  const [runs, setRuns] = useState([])
  function ask() {
    const next = [...runs, sampleFront(field, wait, shots, random).plus]
    setRuns(next)
    if (next.length === need) complete()
  }
  const lo = 0.3 * shots
  const hi = 0.7 * shots
  const left = (n) => `${Math.max(0, Math.min(1, (n - lo) / (hi - lo))) * 100}%`
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">The same field, the same wait, a chance of exactly {Math.round(frontChance(field, wait) * 100)} per cent. Ask {shots} copies, {need} times.</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={ask} disabled={runs.length >= need}>Ask {shots} copies</button>
        <button type="button" className="btn-secondary" onClick={() => setRuns([])} disabled={runs.length === 0}>Start again</button>
      </div>
      <div className="qpc-dots is-measured" role="img" aria-label={`Front answers in each run of ${shots}: ${runs.length ? runs.join(', ') : 'none yet'}`}>
        {runs.map((n, i) => <span key={i} className="qpc-dot" style={{ left: left(n) }} />)}
      </div>
      <div className="qpc-dots-labels" aria-hidden="true">
        <span>{lo}</span>
        <span>{shots / 2}</span>
        <span>{hi}</span>
      </div>
      <p className="qpc-readout">
        Runs: {runs.length} of {need}.{runs.length >= 2 && ` The counts spread by about ${spreadOf(runs).toFixed(1)} around their middle.`}
      </p>
    </div>
  )
}

/* ── 3. More shots, a smaller wobble ─────────────────────── */
export function ShotsLadder({ complete, ladder = [25, 100, 400, 1600], runs = 20, field = QUARTER_TURN_UT_US, wait = 1, random = Math.random }) {
  const [spreads, setSpreads] = useState({})
  function go(n) {
    const fractions = Array.from({ length: runs }, () => sampleFront(field, wait, n, random).plus / n)
    const next = { ...spreads, [n]: spreadOf(fractions) }
    setSpreads(next)
    if (ladder.every((m) => next[m] !== undefined)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Run twenty times with this many shots">
        {ladder.map((n) => (
          <button key={n} type="button" className={`qpc-gate-btn${spreads[n] !== undefined ? ' is-on' : ''}`} onClick={() => go(n)}>
            {runs} runs of {n}
          </button>
        ))}
      </div>
      <table className="qpc-table">
        <thead>
          <tr><th scope="col">Shots</th><th scope="col">Spread you measured</th><th scope="col">Predicted, root of 0.25 over shots</th></tr>
        </thead>
        <tbody>
          {ladder.map((n) => (
            <tr key={n}>
              <td>{n}</td>
              <td className={spreads[n] !== undefined ? 'is-measured' : ''}>{spreads[n] !== undefined ? three(spreads[n]) : '·'}</td>
              <td>{three(errorBar(0.5, n))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="qpc-caption">The spread is of the fraction of front answers, so 0.05 means five out of a hundred.</p>
    </div>
  )
}

/* ── 4. The error bar on the field ───────────────────────── */
const SHOTS = [100, 200, 500, 1000, 2000, 5000, 10000]
const LOG_SHOTS = SHOTS.map((n) => Math.log10(n))

export function ErrorBarPlot({ complete, wait = 1, startIndex = SHOTS.length - 1, want = [100, 1000] }) {
  const [k, setK] = useState(startIndex)
  const [seen, setSeen] = useState(() => new Set([LOG_SHOTS[startIndex]]))
  const ys = useMemo(() => SHOTS.map((n) => fieldErrorUT(n, wait)), [wait])
  function change(i) {
    setK(i)
    const next = new Set(seen).add(LOG_SHOTS[i])
    setSeen(next)
    if (want.every((n) => next.has(Math.log10(n)))) complete()
  }
  return (
    <div className="qpc-stack">
      <Plot
        xs={LOG_SHOTS}
        ys={ys}
        here={LOG_SHOTS[k]}
        visited={seen}
        logY
        xFormat={(v) => String(Math.round(10 ** v))}
        yFormat={(v) => String(Number(v.toPrecision(2)))}
        xLabel="shots"
        yLabel="µT"
        label="The field error bar at 1 µs"
      />
      <div className="qpc-range">
        <label htmlFor="qps-shots">Shots: <output>{SHOTS[k]}</output></label>
        <input id="qps-shots" type="range" min={0} max={SHOTS.length - 1} step={1} value={k} onChange={(e) => change(Number(e.target.value))} />
      </div>
      <p className="qpc-readout">
        With {SHOTS[k]} shots the field is known to about ±{fieldErrorUT(SHOTS[k], wait).toFixed(SHOTS[k] >= 1000 ? 3 : 2)} µT.
      </p>
    </div>
  )
}

/* ── 6. The fringe fades ─────────────────────────────────── */
const FADE_XS = Array.from({ length: 73 }, (_, i) => i / 2)

export function FadingFringe({ complete, field = 5, t2Star = 2, goal = 4 }) {
  const [wait, setWait] = useState(0.5)
  const c = waveHeight(wait, t2Star)
  const ys = useMemo(() => FADE_XS.map((b) => frontChance(b, wait, waveHeight(wait, t2Star))), [wait, t2Star])
  function change(t) {
    setWait(t)
    if (t >= goal) complete()
  }
  const p = shrunkPoint(field, wait, t2Star)
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} labels={['north', 'front', 'back', 'east']} axis={FRONT} axisLabel="front or back" label={`The clock qubit after ${wait} µs in a ${field} µT field`} />
        <div className="qpc-panel">
          <Slider label="Wait" value={wait} min={0} max={5} step={0.25} unit="µs" onChange={change} />
          <GlobeOdds point={p} axis={FRONT} plus="+" minus="−" label="Front or back" />
          <p className="qpc-readout">The arrow reaches {Math.round(c * 100)} per cent of the way out, so the fringe is {two(c)} of its full height.</p>
        </div>
      </div>
      <Plot xs={FADE_XS} ys={ys} yMin={0} yMax={1} xLabel="µT" yLabel="chance of front" label={`The fringe at a wait of ${wait} µs, height ${two(c)}`} />
    </div>
  )
}

/* ── 7. The best wait ────────────────────────────────────── */
const WAITS = waitGrid()

export function BestWait({ complete, shots = 1000, t2Star = 2, tolerance = 0.15 }) {
  const [wait, setWait] = useState(0.5)
  const [seen, setSeen] = useState(() => new Set([0.5]))
  const ys = useMemo(() => errorAgainstWait(shots, t2Star, WAITS), [shots, t2Star])
  const target = t2Star / Math.SQRT2
  function change(value) {
    const t = Math.round(value * 10) / 10
    setWait(t)
    setSeen(new Set(seen).add(t))
    if (Math.abs(t - target) <= tolerance) complete()
  }
  const err = ys[WAITS.indexOf(wait)]
  return (
    <div className="qpc-stack">
      <Plot xs={WAITS} ys={ys} here={wait} visited={seen} logY xLabel="µs" yLabel="µT" yFormat={(v) => String(Number(v.toPrecision(2)))} label={`Field error with ${shots} shots against the wait`} />
      <p className="qpc-goal">Goal: the wait with the <b>smallest</b> field error, {shots} shots each</p>
      <Slider label="Wait" value={wait} min={0.1} max={4} step={0.1} unit="µs" onChange={change} />
      <p className="qpc-readout">At {wait} µs the field error is {err?.toFixed(3)} µT and the fringe is {two(waveHeight(wait, t2Star))} of its full height.</p>
      <p className="qpc-caption">
        {Math.abs(wait - target) <= tolerance
          ? 'The bottom of the curve. Shorter, and the turn is too small; longer, and the fringe has faded.'
          : 'Too short a wait turns the dial too little; too long and the fringe fades.'}
      </p>
    </div>
  )
}
