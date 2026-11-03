import { useId, useMemo, useState } from 'react'
import {
  BAD,
  GOOD,
  JOBS,
  STANDARDS,
  TARGET,
  closest,
  dist,
  latticePoint,
  latticePoints,
  roundOff,
  samePoint,
  sieveBits,
} from '../../../lib/qpathLattice'
import Plot from '../player/Plot'

// The interactive figures of the cryptography track, chapter 5 (locks built
// for after). The steps are in LocksBuiltForAfter.jsx. Every number is
// lib/qpathLattice.js: the lattice and its two bases (GOOD, short arrows;
// BAD, long ones; the same points), the closest-point search, Babai's
// round-off, the sieve-cost exponents and the three 2024 standards. Nothing
// here is measured, so nothing takes --signal except the true closest
// point once the reader has found it.

const X0 = -3
const X1 = 11
const Y0 = -3
const Y1 = 14
const U = 20
const sx = (x) => (x - X0) * U
const sy = (y) => (Y1 - y) * U
const inView = ([x, y]) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1
const fmt = ([x, y]) => `(${x}, ${y})`
const say = (v) => String(Math.round(v * 100) / 100).replace('-', '−')

// Every lattice point in view: the lattice is one set, whichever basis draws it.
const POINTS = latticePoints(GOOD, 8).map((p) => p.point).filter(inView)
const NEAREST = closest(GOOD, TARGET)

/** The lattice on a grid, with optional arrows, a walk, the target and marked points. */
export function LatticeView({ basis = GOOD, walk = null, target = null, marks = {}, onPick = null, label = 'The lattice' }) {
  const [b1, b2] = basis
  const arrow = (v, cls) => <line className={cls} x1={sx(0)} y1={sy(0)} x2={sx(v[0])} y2={sy(v[1])} />
  const walkPts = walk ? [[0, 0], latticePoint(basis, walk.m, 0), latticePoint(basis, walk.m, walk.n)] : null
  const bad = basis === BAD ? ' is-bad' : ''
  const clip = `lat-${useId().replace(/:/g, '')}`
  return (
    <div className="qpc-lattice">
      <svg viewBox={`0 0 ${(X1 - X0) * U} ${(Y1 - Y0) * U}`} role={onPick ? 'group' : 'img'} aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <rect x={0} y={0} width={(X1 - X0) * U} height={(Y1 - Y0) * U} />
          </clipPath>
        </defs>
        <line className="grid" x1={sx(X0)} y1={sy(0)} x2={sx(X1)} y2={sy(0)} />
        <line className="grid" x1={sx(0)} y1={sy(Y0)} x2={sx(0)} y2={sy(Y1)} />
        <g clipPath={`url(#${clip})`}>
          {walkPts && <polyline className={`qpc-lat-vec is-second${bad}`} points={walkPts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} />}
          {arrow(b1, `qpc-lat-vec${bad}`)}
          {arrow(b2, `qpc-lat-vec${bad}`)}
        </g>
        {target && <circle className="qpc-lat-target" cx={sx(target[0])} cy={sy(target[1])} r={9} />}
        {POINTS.map((p) => {
          const key = `${p[0]},${p[1]}`
          const cls = `qpc-lat-pt${marks[key] ? ` is-${marks[key]}` : ''}`
          if (!onPick) return <circle key={key} className={cls} cx={sx(p[0])} cy={sy(p[1])} r={5} />
          return (
            <circle
              key={key}
              className={cls}
              cx={sx(p[0])}
              cy={sy(p[1])}
              r={7}
              role="button"
              tabIndex={0}
              aria-label={`Lattice point ${fmt(p)}`}
              onClick={() => onPick(p)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onPick(p)
                }
              }}
            />
          )
        })}
        {walk && (() => {
          const at = latticePoint(basis, walk.m, walk.n)
          return inView(at) ? <circle className="qpc-lat-pt is-picked" cx={sx(at[0])} cy={sy(at[1])} r={7} /> : null
        })()}
        <text x={sx(0) + 4} y={sy(0) + 14}>0</text>
        {target && <text x={sx(target[0]) + 12} y={sy(target[1]) + 4}>target</text>}
      </svg>
    </div>
  )
}

function Stepper({ name, value, onChange, min = -4, max = 4 }) {
  return (
    <div className="qpc-stepper" role="group" aria-label={name}>
      <span className="qpc-caption">{name}</span>
      <button type="button" className="btn-secondary" aria-label={`${name}: one fewer`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output aria-live="polite">{say(value)}</output>
      <button type="button" className="btn-secondary" aria-label={`${name}: one more`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  )
}

/* ── 1 and 3. Walk to a lattice point ────────────────────── */
export function LatticeWalk({ complete, basis = GOOD, goal = NEAREST.point }) {
  const [m, setM] = useState(0)
  const [n, setN] = useState(0)
  const at = latticePoint(basis, m, n)
  function move(nm, nn) {
    setM(nm)
    setN(nn)
    if (samePoint(latticePoint(basis, nm, nn), goal)) complete()
  }
  const [b1, b2] = basis
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <LatticeView basis={basis} walk={{ m, n }} target={goal} label={`The lattice drawn with arrows ${fmt(b1)} and ${fmt(b2)}; you are at ${fmt(at)}`} />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: land on <b>{fmt(goal)}</b></p>
          <p className="qpc-caption">First arrow {fmt(b1)}, second arrow {fmt(b2)}.</p>
          <Stepper name="Steps along the first arrow" value={m} onChange={(v) => move(v, n)} />
          <Stepper name="Steps along the second arrow" value={n} onChange={(v) => move(m, v)} />
          <p className="qpc-readout" aria-live="polite">
            <span>You are at <b>{fmt(at).replace(/-/g, '−')}</b></span>
          </p>
          {samePoint(at, goal) && <p className="qpc-caption">There: {say(m)} of the first and {say(n)} of the second.</p>}
        </div>
      </div>
    </div>
  )
}

/* ── 2. Pick the closest point ───────────────────────────── */
export function ClosestPick({ complete, target = TARGET }) {
  const best = closest(GOOD, target)
  const [picked, setPicked] = useState(null)
  const right = picked && samePoint(picked, best.point)
  function pick(p) {
    if (right) return
    setPicked(p)
    if (samePoint(p, best.point)) complete()
  }
  const marks = {}
  if (picked) marks[`${picked[0]},${picked[1]}`] = right ? 'closest' : 'wrong'
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <LatticeView target={target} marks={marks} onPick={pick} label={`The lattice. The target ${fmt(target)} is ringed. Pick a lattice point.`} />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: tap the lattice point <b>closest</b> to the ring at {fmt(target)}</p>
          {picked && (
            <p className={`qpc-feedback ${right ? 'is-right' : 'is-wrong'}`} aria-live="polite">
              <b>{right ? 'Closest.' : 'Not the closest.'}</b> {fmt(picked).replace(/-/g, '−')} is {say(dist(picked, target))} away.
              {right ? '' : ' Try a nearer one.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── 4. Round off with each basis ────────────────────────── */
const BASES = [
  { key: 'good', name: 'short arrows', basis: GOOD },
  { key: 'bad', name: 'long arrows', basis: BAD },
]

export function RoundOff({ complete, target = TARGET }) {
  const [runs, setRuns] = useState({})
  function run(b) {
    const r = roundOff(b.basis, target)
    const next = { ...runs, [b.key]: r }
    setRuns(next)
    if (next.good && next.bad && !(runs.good && runs.bad)) complete()
  }
  const marks = {}
  if (runs.good) marks[`${runs.good.point[0]},${runs.good.point[1]}`] = 'picked'
  if (runs.bad) marks[`${runs.bad.point[0]},${runs.bad.point[1]}`] = 'wrong'
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <LatticeView target={target} marks={marks} label={`The lattice with the target ${fmt(target)}${runs.good ? `, short arrows land on ${fmt(runs.good.point)}` : ''}${runs.bad ? `, long arrows land on ${fmt(runs.bad.point)}` : ''}`} />
        <div className="qpc-panel">
          <div className="qpc-actions">
            {BASES.map((b) => (
              <button key={b.key} type="button" className="btn-primary" onClick={() => run(b)}>Round off with the {b.name}</button>
            ))}
          </div>
          {BASES.filter((b) => runs[b.key]).map((b) => {
            const r = runs[b.key]
            return (
              <p key={b.key} className="qpc-readout">
                <span>{b.name}: the target is <b>{say(r.raw[0])}</b> of the first and <b>{say(r.raw[1])}</b> of the second</span>
                <span>rounded to <b>{say(r.m)}</b> and <b>{say(r.n)}</b></span>
                <span>lands on <b>{fmt(r.point)}</b>, <b>{say(dist(r.point, target))}</b> away</span>
              </p>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ── 6. The work it takes ────────────────────────────────── */
const DIMS = Array.from({ length: 19 }, (_, k) => 100 + k * 50)

export function SieveWork({ complete, need = 500 }) {
  const uid = useId().replace(/:/g, '')
  const [n, setN] = useState(100)
  const series = useMemo(() => [
    { ys: DIMS.map((d) => sieveBits(d).classical), name: 'ordinary computer' },
    { ys: DIMS.map((d) => sieveBits(d).quantum), dashed: true, name: 'quantum computer' },
  ], [])
  const bits = sieveBits(n)
  function change(v) {
    setN(v)
    if (v >= need) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: a lattice of at least <b>{need}</b> dimensions</p>
        <div className="qpc-range">
          <label htmlFor={`n-${uid}`}>Dimensions: <output>{n}</output></label>
          <input id={`n-${uid}`} type="range" min={100} max={1000} step={50} value={n} onChange={(e) => change(Number(e.target.value))} />
        </div>
        <p className="qpc-readout" aria-live="polite">
          <span>Ordinary computer: 2 to the power <b>{say(bits.classical)}</b> steps</span>
          <span>Quantum computer: 2 to the power <b>{say(bits.quantum)}</b> steps</span>
        </p>
        <Plot xs={DIMS} series={series} here={n} xLabel="dimensions" yLabel="power of 2" yMin={0} yMax={300} marks={[{ x: 768, label: '768' }]} label="The best known attack cost, as a power of 2, against the lattice dimension (solid ordinary, dashed quantum)" />
      </div>
    </div>
  )
}

/* ── 8. Match the standards ──────────────────────────────── */
export function MatchStandards({ complete }) {
  const [picks, setPicks] = useState({})
  const allRight = (p) => STANDARDS.every((s) => p[s.key] === s.job)
  function pick(s, job) {
    if (picks[s.key] === s.job) return
    const next = { ...picks, [s.key]: job }
    setPicks(next)
    if (allRight(next) && !allRight(picks)) complete()
  }
  return (
    <div className="qpc-stack">
      {STANDARDS.map((s) => {
        const got = picks[s.key]
        return (
          <fieldset key={s.key} className="qpc-choice">
            <legend className="qpc-choice-q">{s.name} ({s.fips}), built on {s.problem}</legend>
            <div className="qpc-picker" role="group" aria-label={`The job of ${s.name}`}>
              {JOBS.map((j) => (
                <button key={j.key} type="button" className={`qpc-gate-btn${got === j.key && j.key === s.job ? ' is-on' : ''}`} aria-pressed={got === j.key} aria-label={`${s.name}: ${j.name}`} onClick={() => pick(s, j.key)}>
                  {j.name}
                </button>
              ))}
            </div>
            {got && got !== s.job && <p className="qpc-feedback is-wrong"><b>Not quite.</b> Another standard does that job.</p>}
          </fieldset>
        )
      })}
    </div>
  )
}
