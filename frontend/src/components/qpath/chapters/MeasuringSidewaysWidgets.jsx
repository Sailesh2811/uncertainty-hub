import { useState } from 'react'
import {
  EAST,
  FRONT,
  NORTH,
  QUESTIONS,
  applyGateB,
  angles,
  point,
  probAlong,
  sampleAlong,
} from '../../../lib/qpathBloch'
import Counts from '../player/Counts'
import Globe, { GlobeOdds, GlobeSliders } from '../player/Globe'
import { ProgramStripB } from './TheHiddenAngleWidgets'

// The interactive figures of Q-Path chapter 9, one per step that needs one.
// The steps themselves (copy, order, tasks) are in MeasuringSideways.jsx.
// A measurement is a question about one axis of the globe (the three named
// ones in lib/qpathBloch.js::QUESTIONS, or any axis at all), and the odds
// are how far along that axis the point sits. Counts are measured answers,
// so they take --signal through the Counts figure.

const H = { kind: 'H' }
const byKey = (k) => QUESTIONS.find((q) => q.key === k)

/** The question picker: which axis to ask about. */
function QuestionPicker({ value, onChange, allowed = ['z', 'x', 'y'] }) {
  return (
    <div className="qpc-picker" role="group" aria-label="The question to ask">
      {QUESTIONS.filter((q) => allowed.includes(q.key)).map((q) => (
        <button key={q.key} type="button" className={`qpc-gate-btn${value === q.key ? ' is-on' : ''}`} aria-pressed={value === q.key} onClick={() => onChange(q.key)}>
          {q.name}
        </button>
      ))}
    </div>
  )
}

function QuestionCounts({ counts, q, label }) {
  return <Counts rows={[{ key: q.plus, n: counts?.plus ?? 0 }, { key: q.minus, n: counts?.minus ?? 0 }]} label={label} />
}

/* ── 1. Pick the question ────────────────────────────────── */
export function AskQuestion({ complete, start = FRONT, wantKey = 'x', shots = 20 }) {
  const [key, setKey] = useState('z')
  const [counts, setCounts] = useState(null)
  const q = byKey(key)
  function pick(k) {
    setKey(k)
    setCounts(null)
  }
  function run() {
    setCounts(sampleAlong(start, q.axis, shots))
    if (key === wantKey) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={start} axis={q.axis} axisLabel={q.name} labels={['north', 'south', 'front', 'back']} label="The qubit at the front point" />
        <div className="qpc-panel">
          <QuestionPicker value={key} onChange={pick} allowed={['z', 'x']} />
          <GlobeOdds point={start} axis={q.axis} plus={q.plus} minus={q.minus} label={q.name} />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={run}>Ask {shots} copies</button>
          </div>
          <QuestionCounts counts={counts} q={q} label={`${q.name}, ${shots} answers`} />
        </div>
      </div>
    </div>
  )
}

/* ── 2. The odds follow the chosen axis ──────────────────── */
export function AxisOdds({ complete, start = NORTH }) {
  const [p, setP] = useState(() => start.slice())
  const [key, setKey] = useState('x')
  const q = byKey(key)
  const hit = (r) => Math.abs(probAlong(r, NORTH) - 0.5) <= 0.02 && (probAlong(r, FRONT) >= 0.98 || probAlong(r, FRONT) <= 0.02)
  function onChange(r) {
    setP(r)
    if (hit(r)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} onChange={onChange} axis={q.axis} axisLabel={q.name} labels={['north', 'south', 'front', 'back']} height label="The qubit on the globe, drag it" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: a point that is a <b>fair coin</b> up or down and <b>certain</b> front or back</p>
          <QuestionPicker value={key} onChange={setKey} allowed={['z', 'x']} />
          <GlobeSliders point={p} onChange={onChange} />
          <GlobeOdds point={p} axis={q.axis} plus={q.plus} minus={q.minus} label={q.name} />
          <p className="qpc-caption">
            {hit(p) ? 'Found: on the front axis, halfway between the poles.' : 'Switch the question to compare the two sets of odds for the same point.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 4. H then measure is measuring sideways ─────────────── */
export function SidewaysTwins({ complete, start = [60, 0], shots = 100 }) {
  const p = point(start[0], start[1])
  const x = byKey('x')
  const z = byKey('z')
  const [a, setA] = useState(null)
  const [b, setB] = useState(null)
  function runA() {
    setA(sampleAlong(p, x.axis, shots))
    if (b) complete()
  }
  function runB() {
    setB(sampleAlong(applyGateB(p, H), z.axis, shots))
    if (a) complete()
  }
  return (
    <div className="qpc-twins">
      <div className="qpc-twin">
        <p className="qpc-twin-name">A: ask front or back</p>
        <Globe point={p} axis={x.axis} axisLabel={x.name} labels={['north', 'front', 'back']} compact label="The qubit, asked front or back" />
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={runA}>Ask {shots} copies</button>
        </div>
        <QuestionCounts counts={a} q={x} label={`Program A, ${shots} answers`} />
      </div>
      <div className="qpc-twin">
        <p className="qpc-twin-name">B: apply H, then ask up or down</p>
        <Globe point={applyGateB(p, H)} axis={z.axis} axisLabel={z.name} labels={['north', 'south', 'front']} compact label="The qubit after H, asked up or down" />
        <ProgramStripB gates={[H]} start="point" label="Program B" />
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={runB}>Ask {shots} copies</button>
        </div>
        <QuestionCounts counts={b} q={z} label={`Program B, ${shots} answers`} />
      </div>
    </div>
  )
}

/* ── 6. Run the prediction ───────────────────────────────── */
export function RunPrediction({ complete, start = [90, 60], shots = 100, predicted = 75 }) {
  const p = point(start[0], start[1])
  const x = byKey('x')
  const [counts, setCounts] = useState(null)
  function run() {
    setCounts(sampleAlong(p, x.axis, shots))
    complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} axis={x.axis} axisLabel={x.name} labels={['north', 'south', 'front', 'east']} latitude label="The qubit on the equator, 60 degrees round" />
        <div className="qpc-panel">
          <p className="qpc-goal">Predicted: about <b>{predicted}</b> front out of {shots}</p>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={run}>Ask {shots} copies</button>
          </div>
          <QuestionCounts counts={counts} q={x} label={`${shots} answers`} />
          {counts && (
            <p className="qpc-caption">
              {counts.plus} front, against {predicted} predicted. Run it again and the number wobbles by a few either way.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── 7. The third axis ───────────────────────────────────── */
export function ThirdAxis({ complete, start = EAST, shots = 20 }) {
  const [key, setKey] = useState('z')
  const [counts, setCounts] = useState(null)
  const q = byKey(key)
  function pick(k) {
    setKey(k)
    setCounts(null)
  }
  function run() {
    setCounts(sampleAlong(start, q.axis, shots))
    if (probAlong(start, q.axis) >= 0.995) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={start} axis={q.axis} axisLabel={q.name} labels={['north', 'south', 'front', 'east', 'west']} label="The qubit at the east point" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: find the question this point answers <b>the same way every time</b></p>
          <QuestionPicker value={key} onChange={pick} />
          <GlobeOdds point={start} axis={q.axis} plus={q.plus} minus={q.minus} label={q.name} />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={run}>Ask {shots} copies</button>
          </div>
          <QuestionCounts counts={counts} q={q} label={`${q.name}, ${shots} answers`} />
        </div>
      </div>
    </div>
  )
}

/* ── 9. Aim the axis anywhere ────────────────────────────── */
export function AimAxis({ complete, start = [50, 210], sure = 0.99 }) {
  const p = point(start[0], start[1])
  const [axis, setAxis] = useState(() => NORTH.slice())
  const pr = probAlong(p, axis)
  const hit = (ax) => probAlong(p, ax) >= sure
  function onChange(ax) {
    setAxis(ax)
    if (hit(ax)) complete()
  }
  const { lean, dial } = angles(axis)
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} axis={axis} axisLabel="your question" labels={['north', 'south', 'front']} height label="The qubit, with the axis you chose" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: aim the axis so the answer is <b>certain</b></p>
          <GlobeSliders point={axis} onChange={onChange} leanLabel="Axis, how far south from the top" dialLabel="Axis, dial round from the front" />
          <GlobeOdds point={p} axis={axis} plus="this end" minus="far end" label="Your question" />
          <p className="qpc-caption">
            {hit(axis)
              ? `Certain. The axis at ${Math.round(lean)} and ${Math.round(dial)} degrees points straight through the point.`
              : `Chance of this end: ${Math.round(pr * 100)} per cent.`}
          </p>
        </div>
      </div>
    </div>
  )
}
