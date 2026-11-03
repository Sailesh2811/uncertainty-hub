import { useMemo, useState } from 'react'
import { odmrDips, odmrSignal } from '../../chapters/figures/nvMath'
import {
  CS_HZ,
  G0,
  SENSOR_RANGES,
  deltaGPerShot,
  driftPerDay,
  errorSignal,
  fractional,
  fringeWidth,
  heightForDeltaG,
  interferometerPhase,
  ramseyFringe,
  sci,
} from '../../../lib/quantum/fieldSensors'
import { SIGNALS, reaches } from '../../../lib/qpathSensing'
import Plot from '../player/Plot'
import { Slider } from './AClockMadeOfAQubitWidgets'

// The interactive figures of the sensing track, chapter 5, one per step that
// needs one. The steps themselves (copy, order, tasks) are in
// SensorsInTheWild.jsx. Three real sensors, each the same four moves with a
// different thing turning the dial: a field splits the NV centre's two dips
// (components/chapters/figures/nvMath.js), a frequency offset is read off a
// clock's Ramsey fringe, and gravity turns a falling atom's dial
// (lib/quantum/fieldSensors.js). Everything here is computed, so it is ink.

/* ── 1. The four moves ───────────────────────────────────── */
const MOVES = [
  { key: 'prepare', text: 'Prepare: put the qubit on the equator' },
  { key: 'wait', text: 'Wait: let the field turn the dial' },
  { key: 'turn', text: 'Turn back: a gate makes the angle a height' },
  { key: 'measure', text: 'Measure: ask many copies and count' },
]

export function OrderMoves({ complete, shown = [2, 0, 3, 1] }) {
  const [placed, setPlaced] = useState([])
  const [wrong, setWrong] = useState(null)
  function tap(key) {
    if (placed.includes(key)) return
    if (MOVES[placed.length].key === key) {
      const next = [...placed, key]
      setPlaced(next)
      setWrong(null)
      if (next.length === MOVES.length) complete()
    } else setWrong(key)
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-cards" role="group" aria-label="The four moves, tap them in order">
        {shown.map((i) => {
          const m = MOVES[i]
          const at = placed.indexOf(m.key)
          return (
            <button
              key={m.key}
              type="button"
              className={`qpc-card${at >= 0 ? ' is-placed' : ''}${wrong === m.key ? ' is-wrong' : ''}`}
              aria-label={m.text}
              aria-pressed={at >= 0}
              onClick={() => tap(m.key)}
            >
              <span>{m.text}</span>
              <span className="qpc-card-num" aria-hidden="true">{at >= 0 ? at + 1 : '·'}</span>
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {wrong && <p className="qpc-feedback is-wrong"><b>Not that one yet.</b> Which move has to come before it?</p>}
        {placed.length === MOVES.length && <p className="qpc-caption">Prepare, wait, turn back, measure: every sensor in this chapter.</p>}
      </div>
    </div>
  )
}

/* ── 2. Diamond: two dips, one field ─────────────────────── */
const FREQS = Array.from({ length: 681 }, (_, i) => Math.round((2.7 + i * 0.0005) * 10000) / 10000)

export function OdmrDips({ complete, linewidthMHz = 2, contrast = 0.3, goal = 0.1, tolerance = 0.003 }) {
  const [field, setField] = useState(0.5)
  const gapOf = (b) => {
    const [lo, hi] = odmrDips(b)
    return hi - lo
  }
  const ys = useMemo(() => FREQS.map((f) => odmrSignal(f, field, linewidthMHz, contrast)), [field, linewidthMHz, contrast])
  function change(value) {
    const b = Math.round(value * 10) / 10
    setField(b)
    if (Math.abs(gapOf(b) - goal) <= tolerance) complete()
  }
  const gap = gapOf(field)
  const [lo, hi] = odmrDips(field)
  return (
    <div className="qpc-stack">
      <Plot
        xs={FREQS}
        ys={ys}
        yMin={0.3}
        yMax={1}
        marks={[{ x: lo }, { x: hi }]}
        xFormat={(v) => v.toFixed(2)}
        xLabel="GHz"
        yLabel="glow"
        label={`The diamond's glow against the microwave frequency, dips ${gap.toFixed(3)} GHz apart`}
      />
      <p className="qpc-goal">Goal: dips <b>{goal.toFixed(2)} GHz</b> apart</p>
      <Slider label="Field" value={field} min={0} max={5} step={0.1} unit="mT" onChange={change} />
      <p className="qpc-readout">
        Dips at {lo.toFixed(3)} and {hi.toFixed(3)} GHz, {gap.toFixed(3)} GHz apart, in a field of {field} mT.
      </p>
    </div>
  )
}

/* ── 4. A clock: steer onto the fringe ───────────────────── */
const OFFSETS = Array.from({ length: 41 }, (_, i) => Math.round((i * 0.05 - 1) * 100) / 100)

export function ClockLock({ complete, free = 0.5, start = 0.6, bar = 0.16 }) {
  const [offset, setOffset] = useState(start)
  const ys = useMemo(() => OFFSETS.map((d) => ramseyFringe(d, free)), [free])
  const err = errorSignal(offset, free)
  function change(value) {
    const d = Math.round(value * 100) / 100
    setOffset(d)
    if (Math.abs(errorSignal(d, free)) <= bar) complete()
  }
  const y = fractional(offset)
  const day = driftPerDay(Math.abs(y))
  return (
    <div className="qpc-stack">
      <Plot xs={OFFSETS} ys={ys} here={offset} yMin={0} yMax={1} xLabel="Hz" yLabel="chance" label={`The clock's fringe, ${fringeWidth(free)} Hz wide, against the offset`} />
      <p className="qpc-goal">Goal: an error signal of <b>{bar}</b> or less either way</p>
      <Slider label="Oscillator offset from the caesium line" value={offset} min={-0.8} max={0.8} step={0.05} unit="Hz" onChange={change} />
      <p className="qpc-readout">
        Error signal: {err.toFixed(3).replace('-', '−')}. {offset === 0
          ? ' The oscillator sits on the caesium line: no offset, so no drift from it.'
          : ` The offset is ${sci(Math.abs(y))} of the caesium frequency, ${CS_HZ.toLocaleString('en-GB')} Hz, so a clock run from it would drift by ${sci(day)} seconds a day.`}
      </p>
      <p className="qpc-caption">
        {Math.abs(err) <= bar ? 'Locked. The two sides of the fringe agree.' : err < 0 ? 'The error says: steer down.' : 'The error says: steer up.'}
      </p>
    </div>
  )
}

/* ── 6. A falling atom weighs the Earth ──────────────────── */
export function FallingAtom({ complete, contrast = 0.5, atoms = 1e6, goalCm = 1 }) {
  const [T, setT] = useState(0.02)
  const cm = (t) => heightForDeltaG(deltaGPerShot({ C: contrast, N: atoms, T: t })) * 100
  function change(value) {
    const t = Math.round(value * 100) / 100
    setT(t)
    if (cm(t) < goalCm) complete()
  }
  const turns = interferometerPhase(G0, T) / (2 * Math.PI)
  const h = cm(T)
  return (
    <div className="qpc-stack">
      <Slider label="Time between pulses" value={T} min={0.01} max={0.2} step={0.01} unit="s" onChange={change} />
      <p className="qpc-readout" aria-live="polite">
        Gravity turns the atoms' dial {Math.round(turns).toLocaleString('en-GB')} full turns. One shot of a million atoms tells
        a change in height of {h >= 10 ? Math.round(h) : h.toPrecision(2)} cm.
      </p>
      <p className="qpc-caption">
        {h < goalCm ? 'Under a centimetre: one shot notices you lifting it onto a book.' : `Goal: under ${goalCm} cm in one shot.`}
      </p>
    </div>
  )
}

/* ── 7. Which sensor for which signal ────────────────────── */
export function SensorScale({ complete }) {
  const [picks, setPicks] = useState({})
  function pick(signal, sensor) {
    const next = { ...picks, [signal.id]: sensor.id }
    setPicks(next)
    if (SIGNALS.every((s) => next[s.id] && reaches(SENSOR_RANGES.find((x) => x.id === next[s.id]), s))) complete()
  }
  return (
    <div className="qpc-stack">
      <table className="qpc-table">
        <thead>
          <tr><th scope="col">Sensor</th><th scope="col">Best, tesla per root hertz</th><th scope="col">Runs at</th></tr>
        </thead>
        <tbody>
          {SENSOR_RANGES.map((s) => (
            <tr key={s.id}><td>{s.label}</td><td>{sci(s.lo, 0)}</td><td>{s.temp}</td></tr>
          ))}
        </tbody>
      </table>
      {SIGNALS.map((sig) => {
        const chosen = SENSOR_RANGES.find((x) => x.id === picks[sig.id])
        const ok = chosen && reaches(chosen, sig)
        return (
          <div key={sig.id} className="qpc-panel">
            <p className="qpc-goal"><b>{sig.label}</b>: {sig.said}, {sci(sig.tesla, 0)} T</p>
            <div className="qpc-picker" role="group" aria-label={`A sensor for ${sig.label.toLowerCase()}`}>
              {SENSOR_RANGES.map((s) => (
                <button key={s.id} type="button" className={`qpc-gate-btn${picks[sig.id] === s.id ? ' is-on' : ''}`} aria-pressed={picks[sig.id] === s.id} onClick={() => pick(sig, s)}>
                  {s.label}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              {chosen && !ok && <p className="qpc-feedback is-wrong"><b>Too coarse.</b> Its best is {sci(chosen.lo, 0)}, above the signal.</p>}
              {ok && <p className="qpc-caption">{chosen.label} reaches it in about a second.</p>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
