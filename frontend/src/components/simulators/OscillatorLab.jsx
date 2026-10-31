import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  characteristicRoots, drivenExact, integrate, oscillatorRhs, phaseLag, qFactor, regime, REGIME_NAMES,
  steadyAmplitude, deg,
} from '../../lib/toolkit/differentialEquations.js'

/*
 * The oscillator lab: the Differential Equations lesson in one bench.
 *
 * Set ω0, the damping rate γ, a drive f cos ωt and the starting values,
 * then compare the exact solution of x'' + γx' + ω0²x = f cos ωt with an
 * Euler or RK4 run of step h over ten seconds. Below, the resonance curve
 * for the same ω0, γ and f, with the chosen ω marked.
 *
 * Every number comes from lib/toolkit/differentialEquations.js.
 */

const T_END = 10
const DEFAULTS = { w0: 1, gamma: 0, f: 0, w: 0, x0: 1, v0: 0, method: 'euler', h: 0.1 }
const STEPS = [0.1, 0.05, 0.01]

/** The size of the oscillation at t: √(x² + (v/ω0)²). */
function swing(x, v, w0) {
  return Math.hypot(x, v / w0)
}

/** Exact and numerical results at T_END for one setting. */
function labResult(p) {
  const run = integrate(oscillatorRhs(p), [p.x0, p.v0], p.h, T_END, p.method)
  const [xn, vn] = run[run.length - 1].y
  const xe = drivenExact(T_END, p)
  const d = 1e-6
  const ve = (drivenExact(T_END + d, p) - drivenExact(T_END - d, p)) / (2 * d)
  return {
    run,
    numeric: { x: xn, swing: swing(xn, vn, p.w0) },
    exact: { x: xe, swing: swing(xe, ve, p.w0) },
    error: Math.abs(xn - xe),
  }
}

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

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const num = (v, d = 3) => {
  if (!Number.isFinite(v)) return '·'
  if (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0)) return v.toExponential(1).replace('-', '−')
  return `${v < -5 * 10 ** -(d + 1) ? '−' : ''}${Math.abs(v).toFixed(d)}`
}
const root = (r) => (Math.abs(r.im) < 1e-9 ? num(r.re, 2) : `${num(r.re, 2)} ${r.im < 0 ? '−' : '+'} ${Math.abs(r.im).toFixed(2)}i`)

function Dial({ label, value, min, max, step, onChange, aria, digits = 1 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={value.toFixed(digits)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{num(value, digits)}</span>
    </label>
  )
}

function TimePlot({ p, run }) {
  const W = 320
  const H = 160
  const PAD = 28
  const exact = useMemo(() => Array.from({ length: 801 }, (_, i) => drivenExact((T_END * i) / 800, p)), [p])
  const top = Math.max(0.05, ...exact.map(Math.abs)) * 1.2
  const sx = (t) => PAD + ((W - PAD - 8) * t) / T_END
  const sy = (x) => H / 2 - ((H / 2 - 12) * Math.max(-top, Math.min(top, x))) / top
  const line = exact.map((x, i) => `${i ? 'L' : 'M'}${sx((T_END * i) / 800).toFixed(1)} ${sy(x).toFixed(1)}`).join('')
  const every = Math.max(1, Math.floor(run.length / 400))
  const dots = run.filter((_, i) => i % every === 0)
  const numLine = dots.map((r, i) => `${i ? 'L' : 'M'}${sx(r.t).toFixed(1)} ${sy(r.y[0]).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label="Position against time: exact solution as a solid line, numerical run as a dashed line.">
      <line x1={PAD} y1={H / 2} x2={W - 8} y2={H / 2} stroke="var(--border-strong)" />
      <line x1={PAD} y1={8} x2={PAD} y2={H - 8} stroke="var(--border-strong)" />
      <text x={PAD - 4} y={sy(top) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{num(top, 2)}</text>
      <text x={PAD - 4} y={sy(-top) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">−{num(top, 2)}</text>
      {[0, 5, 10].map((t) => <text key={t} x={sx(t)} y={H / 2 + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <path d={numLine} fill="none" stroke="var(--signal)" strokeWidth="1.5" strokeDasharray="4 3" />
    </svg>
  )
}

function ResonancePlot({ w0, gamma, f, w }) {
  const W = 320
  const H = 140
  const PAD = 28
  const xs = Array.from({ length: 401 }, (_, i) => (20 * i) / 400)
  const static0 = f / (w0 * w0)
  const cap = 50 * static0
  const ys = xs.map((x) => Math.min(cap, steadyAmplitude(w0, gamma, f, x)))
  const top = Math.max(...ys) * 1.1
  const sx = (x) => PAD + ((W - PAD - 8) * x) / 20
  const sy = (y) => H - 20 - ((H - 32) * y) / top
  const here = Math.min(cap, steadyAmplitude(w0, gamma, f, w))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Resonance curve: steady amplitude against drive frequency, with the drive at ${w} marked.`}>
      <line x1={PAD} y1={H - 20} x2={W - 8} y2={H - 20} stroke="var(--border-strong)" />
      <line x1={PAD} y1={8} x2={PAD} y2={H - 20} stroke="var(--border-strong)" />
      {[0, 5, 10, 15, 20].map((t) => <text key={t} x={sx(t)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      <text x={PAD - 4} y={sy(top / 1.1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{num(top / 1.1, 3)}</text>
      <text x={W - 8} y={H - 22} fontSize="9" textAnchor="end" fill="var(--text-secondary)">ω (rad/s)</text>
      <path d={xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(ys[i]).toFixed(1)}`).join('')} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx={sx(w)} cy={sy(here)} r="4" fill="var(--signal)" />
    </svg>
  )
}

export default function OscillatorLab({ lesson }) {
  const [p, setP] = useState(DEFAULTS)
  const set = (k) => (v) => setP((q) => ({ ...q, [k]: v }))
  const r = useMemo(() => labResult(p), [p])
  const kind = regime(p.w0, p.gamma)
  const roots = characteristicRoots(p.w0, p.gamma)
  const driven = p.f !== 0
  const A = driven ? steadyAmplitude(p.w0, p.gamma, p.f, p.w) : 0
  const name = p.method === 'rk4' ? 'RK4' : 'Euler'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="section-eyebrow">The oscillator</span>
        <Dial label="ω0 (rad/s)" value={p.w0} min={1} max={10} step={0.5} onChange={set('w0')} aria="Natural frequency omega 0" />
        <Dial label="Damping γ (1/s)" value={p.gamma} min={0} max={25} step={0.5} onChange={set('gamma')} aria="Damping rate gamma" />
        <Dial label="Drive f" value={p.f} min={0} max={2} step={0.1} onChange={set('f')} aria="Drive strength f" />
        <Dial label="Drive ω (rad/s)" value={p.w} min={0} max={20} step={0.5} onChange={set('w')} aria="Drive frequency omega" />
        <Dial label="x(0)" value={p.x0} min={-2} max={2} step={0.5} onChange={set('x0')} aria="Starting position" />
        <Dial label="v(0)" value={p.v0} min={-10} max={10} step={1} onChange={set('v0')} aria="Starting velocity" digits={0} />
        <div role="group" aria-label="Method" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Method</span>
          {[['euler', 'Euler'], ['rk4', 'RK4']].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={p.method === k} onClick={() => set('method')(k)} style={pill(p.method === k)}>{l}</button>
          ))}
        </div>
        <div role="group" aria-label="Step size" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Step h</span>
          {STEPS.map((h) => (
            <button key={h} type="button" aria-pressed={p.h === h} onClick={() => set('h')(h)} style={pill(p.h === h)}>{h}</button>
          ))}
          <button type="button" className="btn-secondary btn-sm" onClick={() => setP(DEFAULTS)}>Reset</button>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <TimePlot p={p} run={r.run} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Solid line: the exact solution. Dashed: the {name} run with step {p.h}. Time runs from 0 to 10 s. Euler is unstable when h times ω0 is not small, and its curve can leave the plot.
        </p>
        <dl style={facts}>
          <Fact label="Regime">{REGIME_NAMES[kind]}</Fact>
          <Fact label="Roots">{root(roots[0])}, {root(roots[1])}</Fact>
          <Fact label="Q">{p.gamma === 0 ? '∞' : num(qFactor(p.w0, p.gamma), 2)}</Fact>
          <Fact label="Exact x(10)">{num(r.exact.x)}</Fact>
          <Fact label={`${name} x(10)`}>{num(r.numeric.x)}</Fact>
          <Fact label="Error at t = 10">{num(r.error)}</Fact>
          <Fact label="Exact swing at t = 10">{num(r.exact.swing)}</Fact>
          <Fact label={`${name} swing at t = 10`}>{num(r.numeric.swing)}</Fact>
        </dl>
        <SettledReadout text={`${REGIME_NAMES[kind]}. Exact swing at 10 seconds ${num(r.exact.swing)}, ${name} ${num(r.numeric.swing)}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="section-eyebrow">Resonance</span>
        {driven ? (
          <>
            <ResonancePlot w0={p.w0} gamma={p.gamma} f={p.f} w={p.w} />
            <dl style={facts}>
              <Fact label="Static amplitude f/ω0²">{num(p.f / (p.w0 * p.w0), 4)}</Fact>
              <Fact label="Steady amplitude A">{num(A, 4)}</Fact>
              <Fact label="A / static">{num(A / (p.f / (p.w0 * p.w0)), 2)}</Fact>
              <Fact label="Lag δ">{num(deg(phaseLag(p.w0, p.gamma, p.w)), 1)}°</Fact>
            </dl>
            <SettledReadout text={`Drive ${p.w}: steady amplitude ${num(A, 4)}, lag ${num(deg(phaseLag(p.w0, p.gamma, p.w)), 1)} degrees.`} />
          </>
        ) : (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>The drive is off. Raise the drive f above 0 to see the resonance curve.</p>
        )}
      </div>
    </div>
  )
}
