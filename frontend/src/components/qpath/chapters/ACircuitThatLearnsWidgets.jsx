import { useId, useMemo, useState } from 'react'
import { BEST_THETA, DATA, SCALE, descentPath, descentStep, encode, loss, output } from '../../../lib/qpathLearn'
import { normalize } from '../../../lib/qpathQubit'
import LevelBars from '../player/LevelBars'
import Plot from '../player/Plot'
import QubitDial from '../player/QubitDial'

// The interactive figures of the machine-learning track, chapter 2. The
// steps themselves are in ACircuitThatLearns.jsx. The model is the number
// encoded at SCALE degrees per unit, then turned by a dial theta; its output
// is the chance of 0; the loss is the mean squared gap to the targets over
// DATA; descent steps the dial against the slope. Every number comes from
// lib/qpathLearn.js. Outputs and losses are computed values, so they are ink.

const signed = (v, digits = 1) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`
const pct = (v) => `${Math.round(v * 100)}%`
const deg = (v) => signed(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1)

/** The dial grid every loss plot is drawn on: −90 to 90 in steps of 7.5. */
const GRID = Array.from({ length: 25 }, (_, i) => -90 + 7.5 * i)

function Slider({ id, label, value, onChange, min = -90, max = 90, step = 2.5, unit = ' degrees' }) {
  return (
    <div className="qpc-range">
      <label htmlFor={id}>
        {label}: <output>{deg(value)}{unit}</output>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

/** The loss curve with extra dials merged in, so a path can be marked on it. */
function lossCurve(extra = []) {
  const xs = [...new Set([...GRID, ...extra])].sort((a, b) => a - b)
  return { xs, ys: xs.map((t) => loss(DATA, t)) }
}

/* ── 1. The model: encode, then a dial ───────────────────── */
export function ModelDial({ complete, x = 5, atLeast = 0.85 }) {
  const id = useId()
  const [theta, setTheta] = useState(0)
  const p = output(x, theta)
  function onChange(v) {
    setTheta(v)
    if (output(x, v) >= atLeast) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <QubitDial angle={normalize(SCALE * x + theta)} ghost={encode(x)} odds label={`The number ${x}, encoded and turned by ${deg(theta)} degrees`} />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: the number {x} answers <b>0</b> at <b>{pct(atLeast)} or more</b></p>
          <Slider id={`${id}-t`} label="The dial" value={theta} onChange={onChange} />
          <p className="qpc-readout" aria-live="polite">
            <span>Encoded at {encode(x)} degrees, turned to {deg(normalize(SCALE * x + theta))} degrees: chance of 0 <b>{pct(p)}</b></span>
          </p>
          <p className="qpc-caption">The faint arrow is where the encoding put the number. The dial turns it from there.</p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. The loss meter ───────────────────────────────────── */
export function LossMeter({ complete, atMost = 0.1 }) {
  const id = useId()
  const [theta, setTheta] = useState(30)
  const L = loss(DATA, theta)
  function onChange(v) {
    setTheta(v)
    if (loss(DATA, v) <= atMost) complete()
  }
  const items = DATA.map((p) => {
    const out = output(p.x, theta)
    return { key: String(p.x), label: `${p.x} wants ${p.target}`, value: out, state: Math.abs(out - p.target) > 0.5 ? 'dim' : undefined }
  })
  return (
    <div className="qpc-stack">
      <Slider id={`${id}-t`} label="The dial" value={theta} onChange={onChange} />
      <LevelBars items={items} max={1} format={pct} label={`Chance of 0 for each training number at a dial of ${deg(theta)} degrees`} />
      <p className="qpc-goal">Goal: the loss at <b>{atMost.toFixed(2)} or less</b></p>
      <p className="qpc-readout" aria-live="polite">
        <span>Loss <b>{L.toFixed(3)}</b></span>
      </p>
      <p className="qpc-caption">
        {L <= atMost
          ? 'Found. The numbers 5 to 7 lean to 0 and 8 to 10 lean to 1, and no dial does much better.'
          : 'A bar drawn faint is on the wrong side of a half. The loss averages the squared gap between each bar and what it wants.'}
      </p>
    </div>
  )
}

/* ── 3. The loss curve ───────────────────────────────────── */
export function LossCurve({ complete, need = 12 }) {
  const id = useId()
  const [theta, setTheta] = useState(30)
  const [seen, setSeen] = useState(() => new Set([30]))
  const curve = useMemo(() => lossCurve(), [])
  function onChange(v) {
    setTheta(v)
    const next = new Set(seen).add(v)
    setSeen(next)
    if (!seen.has(v) && next.size === need) complete()
  }
  return (
    <div className="qpc-stack">
      <Slider id={`${id}-t`} label="The dial" value={theta} onChange={onChange} step={7.5} />
      <Plot
        xs={curve.xs}
        ys={curve.ys}
        here={theta}
        visited={seen}
        xLabel="degrees"
        yLabel="loss"
        yMin={0}
        xFormat={deg}
        label="The loss against the dial"
      />
      <p className="qpc-caption">
        {seen.size >= need
          ? `Traced. One valley, lowest at ${deg(BEST_THETA)} degrees, where the loss is ${loss(DATA, BEST_THETA).toFixed(3)}.`
          : `Loss ${loss(DATA, theta).toFixed(3)}. Visit ${need} dials to trace the curve: ${seen.size} so far.`}
      </p>
    </div>
  )
}

/* ── 5. Gradient descent ─────────────────────────────────── */
export function Descent({ complete, start = 30, eta = 1000, within = 3 }) {
  const [path, setPath] = useState([start])
  const theta = path[path.length - 1]
  const curve = useMemo(() => lossCurve(path), [path])
  const near = (t) => Math.abs(t - BEST_THETA) < within
  function step() {
    const next = descentStep(DATA, theta, eta)
    setPath([...path, next])
    if (near(next) && !near(theta)) complete()
  }
  return (
    <div className="qpc-stack">
      <Plot
        xs={curve.xs}
        ys={curve.ys}
        here={theta}
        visited={new Set(path)}
        xLabel="degrees"
        yLabel="loss"
        yMin={0}
        xFormat={deg}
        label="The loss against the dial, with every step taken"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Step {path.length - 1}: dial at <b>{signed(theta)} degrees</b>, loss {loss(DATA, theta).toFixed(3)}</span>
      </p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={step}>Take one step</button>
        <button type="button" className="btn-secondary" onClick={() => setPath([start])}>Start again</button>
      </div>
      <p className="qpc-caption">
        {near(theta)
          ? `Within ${within} degrees of the bottom after ${path.length - 1} steps. The steps shrank by themselves, because the slope flattens near the bottom.`
          : `Each step moves the dial by ${eta} times the slope, against it. Goal: within ${within} degrees of the bottom.`}
      </p>
    </div>
  )
}

/* ── 6. The step size ────────────────────────────────────── */
export function StepSize({ complete, start = 30, sizes = [300, 1000, 4000], steps = 8 }) {
  const [eta, setEta] = useState(4000)
  const [runs, setRuns] = useState({})
  const path = runs[eta] ?? null
  const curve = useMemo(() => lossCurve(path ?? []), [path])
  const ok = (r) => Boolean(r[4000]) && sizes.some((s) => s <= 1000 && r[s])
  function run() {
    const next = { ...runs, [eta]: descentPath(DATA, start, eta, steps) }
    setRuns(next)
    if (ok(next) && !ok(runs)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="The step size">
        {sizes.map((s) => (
          <button key={s} type="button" className={`qpc-gate-btn${eta === s ? ' is-on' : ''}`} aria-pressed={eta === s} onClick={() => setEta(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run {steps} steps</button>
      </div>
      <Plot
        xs={curve.xs}
        ys={curve.ys}
        here={path ? path[path.length - 1] : null}
        visited={path ? new Set(path) : null}
        xLabel="degrees"
        yLabel="loss"
        yMin={0}
        xFormat={deg}
        label={`The loss against the dial, ${steps} steps at size ${eta}`}
      />
      <p className="qpc-caption" aria-live="polite">
        {path
          ? `Size ${eta}: the dial went ${path.map((t) => signed(t)).join(', ')}.`
          : `Pick a size and run ${steps} steps from ${start} degrees. Try 4000, then a smaller one.`}
      </p>
    </div>
  )
}
