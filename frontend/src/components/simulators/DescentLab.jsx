import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  quadratic, rosenbrock, runMethod, QUAD_START, ROSEN_START,
  KKT_PROBLEM, kktCheck, penaltyRun, augmentedRun,
  bayesOpt, randomSearch, trueMinimum, successRate, BB,
} from '../../lib/optimisation/nonlinear.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import { num, sci, whole, iteratePath, METHOD_NAMES } from '../chapters/figures/nlShared.js'

/*
 * The descent lab: Nonlinear Optimisation on three benches.
 *
 * Descent: a bowl ½(x² + κy²) with κ = 2, 10 or 100, or Rosenbrock's
 * valley, and four methods (fixed-step gradient descent, line search,
 * heavy-ball momentum, Newton). The iterate path on the contours, the steps
 * to get within 10⁻⁶ and the function evaluations a line search spends.
 *
 * Constraints: min (x − 2)² + (y − 1)² over x + y ≤ 2, x ≥ 0, y ≥ 0. Place a
 * point with two sliders and read every KKT condition. Below, x² + 2y² with
 * x + y = 1: the quadratic penalty at a chosen ρ against six rounds of the
 * augmented Lagrangian at the same ρ.
 *
 * Bayesian optimisation: a three-valley test function, a budget of
 * evaluations and a seed; the best value found by Bayesian optimisation and
 * by random search, and how often each gets within 0.01 over 20 seeds.
 *
 * Every number comes from lib/optimisation/nonlinear.js.
 */

const MODES = [['descent', 'Descent'], ['constraints', 'Constraints'], ['bayes', 'Bayesian optimisation']]
const PROBLEMS = [['k2', 'Bowl, κ = 2'], ['k10', 'Bowl, κ = 10'], ['k100', 'Bowl, κ = 100'], ['rosen', 'Rosenbrock']]
const METHODS = [['gd', 'Gradient'], ['line', 'Line search'], ['momentum', 'Momentum'], ['newton', 'Newton']]
const RHOS = [['1', 'ρ = 1'], ['10', 'ρ = 10'], ['100', 'ρ = 100'], ['1000', 'ρ = 1000']]
const SEEDS = [1, 2, 3, 4, 5]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={num(value, digits)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{num(value, digits)}</span>
    </label>
  )
}

function problemOf(key) {
  if (key === 'rosen') return { fn: rosenbrock, x0: ROSEN_START, box: [-1.6, 1.6, -0.6, 1.6] }
  return { fn: quadratic(Number(key.slice(1))), x0: QUAD_START, box: [-1.15, 1.15, -1.15, 1.15] }
}

function Contours({ fn, s, box }) {
  // Shade a coarse grid by log f, darker where f is small.
  const n = 24
  const [x0, x1, y0, y1] = box
  const cells = []
  const vals = []
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n
      const y = y0 + ((y1 - y0) * (j + 0.5)) / n
      vals.push(Math.log10(1e-3 + fn.f([x, y])))
      cells.push([i, j])
    }
  }
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  const w = (s.right - s.left) / n
  const h = (s.bottom - s.top) / n
  return cells.map(([i, j], k) => (
    <rect key={k} x={s.left + i * w} y={s.bottom - (j + 1) * h} width={w + 0.3} height={h + 0.3}
      fill="var(--accent)" opacity={0.28 * (1 - (vals[k] - lo) / (hi - lo || 1))} />
  ))
}

function DescentBench() {
  const [prob, setProb] = useState('k10')
  const [method, setMethod] = useState('gd')
  const { fn, x0, box } = problemOf(prob)
  const run = runMethod(method, fn, x0, { maxIter: 60000 })
  const s = scales({ W: 240, H: 220, padL: 8, padR: 8, padT: 8, padB: 8, x0: box[0], x1: box[1], y0: box[2], y1: box[3] })

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Problem" options={PROBLEMS} value={prob} onChange={setProb} />
      <Choice label="Method" options={METHODS} value={method} onChange={setMethod} />
      <svg viewBox="0 0 240 220" style={svgStyle(16)} role="img"
        aria-label={`${METHOD_NAMES[method]} on ${PROBLEMS.find((p) => p[0] === prob)[1]}: ${whole(run.iterations)} steps.`}>
        <Contours fn={fn} s={s} box={box} />
        <path d={iteratePath(run.path, s.sx, s.sy, 2000)} fill="none" stroke="var(--text-primary)" strokeWidth="1.1" />
        <circle cx={s.sx(x0[0])} cy={s.sy(x0[1])} r="3.5" fill="var(--text-primary)" />
        <circle cx={s.sx(fn.min[0])} cy={s.sy(fn.min[1])} r="4" fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
      </svg>
      <dl style={facts}>
        <Fact id="method" label="Method">{METHOD_NAMES[method]}</Fact>
        <Fact id="steps" label="Steps to within 10⁻⁶">{run.iterations == null ? 'did not get there' : whole(run.iterations)}</Fact>
        <Fact id="evals" label="Evaluations spent testing steps">{whole(run.evals)}</Fact>
        <Fact id="final" label="Final point">({num(run.final[0], 4)}, {num(run.final[1], 4)})</Fact>
      </dl>
      <SettledReadout text={`${METHOD_NAMES[method]}: ${whole(run.iterations)} steps.`} />
    </div>
  )
}

function ConstraintsBench() {
  const [x, setX] = useState(1.5)
  const [y, setY] = useState(0.5)
  const [rho, setRho] = useState('10')
  const c = kktCheck(KKT_PROBLEM, [x, y], 1e-9)
  const names = KKT_PROBLEM.constraints.map((k) => k.name)
  const pen = penaltyRun([Number(rho)])[0]
  const aug = augmentedRun(Number(rho), { iters: 6 })

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">KKT check: min (x − 2)² + (y − 1)², x + y ≤ 2, x ≥ 0, y ≥ 0</span>
      <Slider label="x" value={x} min={0} max={2.5} step={0.05} onChange={setX} />
      <Slider label="y" value={y} min={0} max={2} step={0.05} onChange={setY} />
      <dl style={facts}>
        <Fact id="f" label="f">{num(c.f, 3)}</Fact>
        <Fact id="feasible" label="Feasible">{c.feasible ? 'yes' : 'no'}</Fact>
        <Fact id="active" label="Active constraints">{c.active.length ? c.active.map((i) => names[i]).join(' and ') : 'none'}</Fact>
        <Fact id="mu" label="Multipliers μ">({c.mu.map((m) => num(m, 2)).join(', ')})</Fact>
        <Fact id="stationary" label="Stationary">{c.stationary ? 'yes' : 'no'}</Fact>
        <Fact id="sign" label="Every μ ≥ 0">{c.dualFeasible ? 'yes' : 'no'}</Fact>
        <Fact id="kkt" label="Verdict">{c.feasible && c.satisfied ? 'KKT holds: the minimum' : 'KKT fails'}</Fact>
      </dl>

      <span className="section-eyebrow" style={{ marginTop: 8 }}>x² + 2y² with x + y = 1: penalty against augmented Lagrangian</span>
      <Choice label="ρ" options={RHOS} value={rho} onChange={setRho} />
      <dl style={facts}>
        <Fact id="penmiss" label="Penalty misses by">{sci(pen.violation)}</Fact>
        <Fact id="cond" label="Penalty condition number">{num(pen.condition, 1)}</Fact>
        <Fact id="augmiss" label="Augmented, by round 1 to 6">{aug.map((r) => sci(r.violation)).join(', ')}</Fact>
        <Fact id="lambda" label="Multiplier after round 6">{num(aug[5].lambda, 4)}</Fact>
      </dl>
      <SettledReadout text={`At (${num(x)}, ${num(y)}) the KKT conditions ${c.satisfied && c.feasible ? 'hold' : 'fail'}.`} />
    </div>
  )
}

function BayesBench() {
  const [budget, setBudget] = useState(10)
  const [seed, setSeed] = useState(2)
  const bo = useMemo(() => bayesOpt({ budget, seed }), [budget, seed])
  const rs = useMemo(() => randomSearch({ budget, seed }), [budget, seed])
  const rate = useMemo(() => successRate({ budget, seeds: 20 }), [budget])
  const fmin = trueMinimum()
  const s = scales({ W: 300, H: 150, x0: BB.lo, x1: BB.hi, y0: -1.2, y1: 1.8 })
  const best = Math.min(...bo.Y)
  const bestRs = Math.min(...rs.Y)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Budget" value={budget} min={3} max={15} step={1} onChange={setBudget} digits={0} />
      <div role="group" aria-label="Seed" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 96 }}>Seed</span>
        {SEEDS.map((v) => <button key={v} type="button" aria-pressed={seed === v} onClick={() => setSeed(v)} style={pill(seed === v)}>{v}</button>)}
      </div>
      <svg viewBox="0 0 300 150" style={svgStyle(20)} role="img"
        aria-label={`Bayesian optimisation evaluations (filled) and random search evaluations (open) on the test function.`}>
        <path d={path(BB.f, BB.lo, BB.hi, s.sx, s.sy, 200)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        {rs.X.map((x, i) => <circle key={`r${i}`} cx={s.sx(x)} cy={s.sy(rs.Y[i])} r="3.5" fill="none" stroke="var(--text-primary)" />)}
        {bo.X.map((x, i) => <circle key={`b${i}`} cx={s.sx(x)} cy={s.sy(bo.Y[i])} r="3" fill="var(--signal)" />)}
      </svg>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>Filled dots: Bayesian optimisation. Open circles: random search. Dashed: the hidden function.</p>
      <dl style={facts}>
        <Fact id="truemin" label="True minimum">{num(fmin.f, 3)} at x = {num(fmin.x, 3)}</Fact>
        <Fact id="bobest" label="Bayesian optimisation best">{num(best, 3)}</Fact>
        <Fact id="rsbest" label="Random search best">{num(bestRs, 3)}</Fact>
        <Fact id="rate" label="Within 0.01 over 20 seeds">{`Bayesian ${rate.bo} of 20, random ${rate.rs} of 20`}</Fact>
      </dl>
      <SettledReadout text={`Budget ${budget}, seed ${seed}: Bayesian optimisation ${num(best, 3)}, random search ${num(bestRs, 3)}.`} />
    </div>
  )
}

export default function DescentLab({ lesson }) {
  const [mode, setMode] = useState('descent')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number on the bench." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'descent' && <DescentBench />}
      {mode === 'constraints' && <ConstraintsBench />}
      {mode === 'bayes' && <BayesBench />}
    </div>
  )
}
