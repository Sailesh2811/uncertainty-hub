import { useState } from 'react'
import {
  NAMED,
  NORTH,
  angleBetween,
  angles,
  fromHalfCircle,
  measureAlong,
  point,
  probZeroB,
  samePoint,
} from '../../../lib/qpathBloch'
import Counts from '../player/Counts'
import Globe, { GlobeOdds, GlobeSliders } from '../player/Globe'
import QubitDial from '../player/QubitDial'

// The interactive figures of Q-Path chapter 7, one per step that needs one.
// The steps themselves (copy, order, tasks) are in TheArrowBecomesASphere.jsx.
// Every figure is the globe (player/Globe.jsx) with the maths in
// lib/qpathBloch.js, so no figure does its own geometry.

const NORTH_AXIS = [0, 0, 1]

/** The name of the point, if it sits on one of the six. */
function nameOf(p) {
  return NAMED.find((n) => samePoint(n.point, p, 3)) ?? null
}

/* ── 1. The half circle becomes a slice of the globe ─────── */
export function HalfToGlobe({ complete, wanted = [0, 45, -45], start = 20 }) {
  const [angle, setAngle] = useState(start)
  const [seen, setSeen] = useState(() => new Set())
  const p = fromHalfCircle(angle)
  function onChange(a) {
    setAngle(a)
    if (wanted.includes(a)) {
      const next = new Set(seen).add(a)
      setSeen(next)
      if (wanted.every((w) => next.has(w))) complete()
    }
  }
  const { lean } = angles(p)
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <QubitDial angle={angle} onChange={onChange} marks={wanted.map((a) => ({ angle: a }))} label="The half-circle arrow of unit 1, drag it" />
        <div className="qpc-panel">
          <Globe point={p} labels={['north', 'south', 'front', 'back']} height label="The same state on the globe" />
          <p className="qpc-readout">
            <span>Arrow <b>{angle}°</b></span>
            <span>Point, from the top <b>{Math.round(lean)}°</b></span>
          </p>
          <p className="qpc-caption">
            {seen.size < wanted.length
              ? `Visit the three marks on the half circle: ${seen.size} of ${wanted.length}.`
              : 'The half circle is the front slice of the globe, and every angle on it is doubled.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. Odds follow the latitude ─────────────────────────── */
export function LatitudeOdds({ complete, wantOne = 0.75, start = [30, 40] }) {
  const [p, setP] = useState(() => point(start[0], start[1]))
  const probOne = 1 - probZeroB(p)
  const hit = (q) => Math.abs(1 - probZeroB(q) - wantOne) <= 0.012
  function onChange(q) {
    setP(q)
    if (hit(q)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} onChange={onChange} labels={['north', 'south']} height latitude label="The qubit on the globe, drag it" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: a chance of 1 of <b>{Math.round(wantOne * 100)}%</b></p>
          <GlobeSliders point={p} onChange={onChange} />
          <GlobeOdds point={p} label="Odds" />
          <p className="qpc-caption">
            {hit(p)
              ? `Done, ${Math.round(angles(p).lean)} degrees from the top. Now turn the dial and watch the odds stay.`
              : `Chance of 1: ${Math.round(probOne * 100)} per cent. The dashed ring is every point with these odds.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 4. The equator is the dial ──────────────────────────── */
export function EquatorTour({ complete, wanted = ['front', 'east', 'back', 'west'] }) {
  const [p, setP] = useState(() => point(90, 0))
  const [seen, setSeen] = useState(() => new Set(['front']))
  const here = nameOf(p)
  function onChange(q) {
    setP(q)
    const n = nameOf(q)
    if (n && wanted.includes(n.key)) {
      const next = new Set(seen).add(n.key)
      setSeen(next)
      if (wanted.every((w) => next.has(w))) complete()
    }
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} labels={['north', 'south', 'front', 'back', 'east', 'west']} latitude label="The qubit on the equator" />
        <div className="qpc-panel">
          <GlobeSliders point={p} onChange={onChange} lean={false} step={15} />
          <p className="qpc-readout">
            <span>Dial <b>{Math.round(angles(p).dial)}°</b></span>
            <span>At <b>{here ? here.glyph : '·'}</b></span>
          </p>
          <ul className="qpc-checklist">
            {wanted.map((key) => {
              const n = NAMED.find((x) => x.key === key)
              return (
                <li key={key} className={seen.has(key) ? 'is-done' : ''}>
                  {n.glyph}, the {key}<span className="sr-only">{seen.has(key) ? ' (visited)' : ''}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ── 6. Measuring throws the point to a pole ─────────────── */
export function PoleJump({ complete, need = 8, start = [60, 300] }) {
  const home = point(start[0], start[1])
  const [p, setP] = useState(home)
  const [ghost, setGhost] = useState(null)
  const [counts, setCounts] = useState({ zeros: 0, ones: 0 })
  const total = counts.zeros + counts.ones
  function measure() {
    const { outcome, after } = measureAlong(home, NORTH_AXIS)
    setGhost(home)
    setP(after)
    const next = { zeros: counts.zeros + (outcome === 0 ? 1 : 0), ones: counts.ones + (outcome === 1 ? 1 : 0) }
    setCounts(next)
    if (next.zeros + next.ones >= need) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} ghost={ghost} labels={['north', 'south']} height label="The qubit, before and after a measurement" />
        <div className="qpc-panel">
          <GlobeOdds point={home} label="Odds before measuring" />
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={measure}>Measure a fresh copy</button>
          </div>
          <Counts zeros={counts.zeros} ones={counts.ones} label="Measurements" />
          <p className="qpc-caption">
            {total < need ? `${total} of ${need} measured. Every answer throws the point to a pole.` : 'A pole every time, and the dial setting is gone.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 8. Puzzle: match the target ─────────────────────────── */
export function MatchTarget({ complete, target = [60, 240], tolerance = 5 }) {
  const goal = point(target[0], target[1])
  const [p, setP] = useState(() => NORTH.slice())
  const gap = angleBetween(p, goal)
  function onChange(q) {
    setP(q)
    if (angleBetween(q, goal) <= tolerance) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-globe-layout">
        <Globe point={p} onChange={onChange} target={goal} labels={['north', 'south', 'front']} height latitude label="The qubit, drag it onto the ring" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: put the point <b>inside the ring</b></p>
          <GlobeSliders point={p} onChange={onChange} />
          <GlobeOdds point={p} label="Odds" />
          <p className="qpc-caption">
            {gap <= tolerance ? 'On target. Two numbers, and the point is fixed.' : `${Math.round(gap)} degrees away. Set how far south first, then the dial.`}
          </p>
        </div>
      </div>
    </div>
  )
}
