import { useId, useState } from 'react'
import { FRONT, NORTH } from '../../../lib/qpathBloch'
import { afterWait, frontChance, sampleFront, turnDegrees } from '../../../lib/qpathSensing'
import Counts from '../player/Counts'
import Globe, { GlobeOdds } from '../player/Globe'
import PhaseDial from '../player/PhaseDial'

// The interactive figures of the sensing track, chapter 1, one per step
// that needs one. The steps themselves (copy, order, tasks) are in
// AClockMadeOfAQubit.jsx. A qubit on the equator is a clock: a magnetic
// field turns its hidden dial at a steady rate (lib/qpathSensing.js), the
// up-or-down question cannot see the dial, and the front-or-back question
// reads it as a chance. Counts are measured answers, so they take --signal
// through the Counts figure; everything else is ink.

const round1 = (v) => Math.round(v * 10) / 10
const wrap = (deg) => ((deg % 360) + 360) % 360

/** A labelled range slider with its value printed in an <output>. */
export function Slider({ label, value, min, max, step, unit, onChange, format = (v) => String(v), disabled = false }) {
  const id = useId().replace(/:/g, '')
  return (
    <div className="qpc-range">
      <label htmlFor={`qps-${id}`}>{label}: <output>{format(value)} {unit}</output></label>
      <input id={`qps-${id}`} type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

/** A row of buttons, one per value, the chosen one pressed. */
export function Picker({ values, value, onPick, name, label }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {values.map((v) => (
        <button key={v} type="button" className={`qpc-gate-btn${value === v ? ' is-on' : ''}`} aria-pressed={value === v} onClick={() => onPick(v)}>
          {name(v)}
        </button>
      ))}
    </div>
  )
}

/* ── 1. The dial ticks in a field ────────────────────────── */
export function TickClock({ complete, field = 10, stepUs = 0.5, endUs = 3 }) {
  const [t, setT] = useState(0)
  const turned = turnDegrees(field, t)
  function wait() {
    const next = round1(t + stepUs)
    setT(next)
    if (next >= endUs) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <PhaseDial angle={wrap(turned)} ghost={t > 0 ? wrap(turnDegrees(field, t - stepUs)) : null} label={`The hidden dial in a ${field} microtesla field`} />
        <div className="qpc-panel">
          <p className="qpc-goal">A field of <b>{field} µT</b>. Wait in steps of {stepUs} µs, up to {endUs} µs.</p>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={wait} disabled={t >= endUs}>Wait {stepUs} µs</button>
            <button type="button" className="btn-secondary" onClick={() => setT(0)} disabled={t === 0}>Start again</button>
          </div>
          <p className="qpc-readout" aria-live="polite">
            After {t} µs the dial has turned {round1(turned)} degrees in all.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. Field and wait make the turn ─────────────────────── */
export function QuarterTurn({ complete, start = { field: 10, wait: 0.5 }, tolerance = 5 }) {
  const [field, setField] = useState(start.field)
  const [wait, setWait] = useState(start.wait)
  const turned = wrap(turnDegrees(field, wait))
  const hit = (b, t) => Math.abs(wrap(turnDegrees(b, t)) - 90) <= tolerance
  function change(b, t) {
    setField(b)
    setWait(t)
    if (hit(b, t)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <PhaseDial angle={turned} marks={[90]} label="The hidden dial after the wait" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: a <b>quarter turn</b>, 90 degrees, within {tolerance}</p>
          <Slider label="Field" value={field} min={0} max={20} step={1} unit="µT" onChange={(b) => change(b, wait)} />
          <Slider label="Wait" value={wait} min={0} max={3} step={0.1} unit="µs" onChange={(t) => change(field, t)} />
          <p className="qpc-readout">
            {field} µT for {wait} µs turns the dial {round1(turned)} degrees.
          </p>
          <p className="qpc-caption">{hit(field, wait) ? 'A quarter turn.' : 'The turn grows with the field and with the wait.'}</p>
        </div>
      </div>
    </div>
  )
}

/* ── 4. Up or down cannot see the dial ───────────────────── */
export function BlindQuestion({ complete, field = 10, waits = [0.5, 1, 1.5, 2], need = 2 }) {
  const [wait, setWait] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const p = wait === null ? FRONT : afterWait(field, wait)
  function pick(t) {
    setWait(t)
    const next = new Set(seen).add(t)
    setSeen(next)
    if (next.size >= need) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} axis={NORTH} axisLabel="up or down" labels={['north', 'south', 'front', 'east']} height label="The clock qubit on the globe" />
        <div className="qpc-panel">
          <p className="qpc-goal">A field of {field} µT. Try at least {need} waits.</p>
          <Picker values={waits} value={wait} onPick={pick} name={(t) => `${t} µs`} label="How long to wait" />
          <GlobeOdds point={p} axis={NORTH} label="Up or down" />
          <p className="qpc-caption">
            {wait === null ? 'Pick a wait.' : `After ${wait} µs the dial has turned ${round1(wrap(turnDegrees(field, wait)))} degrees, and up or down is still a fair coin.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 5. Front or back reads the dial ─────────────────────── */
export function FrontReads({ complete, field = 10, waits = [0.5, 1, 1.5, 2], shots = 100, need = 3, random = Math.random }) {
  const [wait, setWait] = useState(waits[0])
  const [runs, setRuns] = useState({})
  const p = afterWait(field, wait)
  function ask() {
    const r = sampleFront(field, wait, shots, random)
    const next = { ...runs, [wait]: r }
    setRuns(next)
    if (Object.keys(next).length >= need) complete()
  }
  const done = waits.filter((t) => runs[t])
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} axis={FRONT} axisLabel="front or back" labels={['north', 'front', 'back', 'east']} label="The clock qubit after the wait" />
        <div className="qpc-panel">
          <p className="qpc-goal">Ask front or back at <b>{need} different waits</b></p>
          <Picker values={waits} value={wait} onPick={setWait} name={(t) => `${t} µs`} label="How long to wait" />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={ask}>Ask {shots} copies</button>
          </div>
          <Counts rows={[{ key: '+', n: runs[wait]?.plus ?? 0 }, { key: '−', n: runs[wait]?.minus ?? 0 }]} label={`Front or back after ${wait} µs, ${shots} answers`} />
        </div>
      </div>
      {done.length > 0 && (
        <table className="qpc-table">
          <thead>
            <tr><th scope="col">Wait</th><th scope="col">Dial turned</th><th scope="col">Front, of {shots}</th></tr>
          </thead>
          <tbody>
            {done.map((t) => (
              <tr key={t}>
                <td>{t} µs</td>
                <td>{round1(wrap(turnDegrees(field, t)))}°</td>
                <td className="is-measured">{runs[t].plus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/* ── 7. Read a hidden field ──────────────────────────────── */
export function HiddenField({ complete, hidden = 6, wait = 1, shots = 200, tolerance = 1, random = Math.random }) {
  const [run, setRun] = useState(null)
  const [guess, setGuess] = useState(0)
  const hit = (r, g) => r !== null && Math.abs(g - hidden) <= tolerance
  function ask() {
    const r = sampleFront(hidden, wait, shots, random)
    setRun(r)
    if (hit(r, guess)) complete()
  }
  function change(g) {
    setGuess(g)
    if (hit(run, g)) complete()
  }
  const predicted = Math.round(frontChance(guess, wait) * shots)
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">A hidden field, a wait of {wait} µs. Find the field to within <b>{tolerance} µT</b>.</p>
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={ask}>Ask {shots} copies</button>
        </div>
        <Counts rows={[{ key: '+', n: run?.plus ?? 0 }, { key: '−', n: run?.minus ?? 0 }]} label={`Front or back, ${shots} answers`} />
        <Slider label="Your guess for the field" value={guess} min={0} max={15} step={0.5} unit="µT" onChange={change} />
        <p className="qpc-readout">
          A field of {guess} µT would give about {predicted} front out of {shots}.
          {run && ` You measured ${run.plus}.`}
        </p>
        <p className="qpc-caption">
          {hit(run, guess)
            ? `Found. The hidden field was ${hidden} µT.`
            : run
              ? 'Move your guess until its prediction matches the count.'
              : 'Ask the copies first.'}
        </p>
      </div>
    </div>
  )
}
