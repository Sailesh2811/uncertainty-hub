import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  angular, coherenceOf, evolve, excitedOf, fitExperiments, purityOfBloch, qubitModel, steadyState, STARTS, t2Of,
} from '../../lib/qm/openSystems.js'

/*
 * The Lindblad lab: the Open Quantum Systems lesson in one bench.
 *
 * Set T1, Tφ, a resonant or detuned drive and a starting state. The bench
 * integrates the master equation with RK4 for 200 µs and draws ρ11, |ρ01|
 * and the purity against time and the Bloch vector's path on the x-z
 * slice, with every value read at a chosen time. Below, the two
 * experiments of the chapter, inversion recovery and resonant Ramsey, run on
 * seeded shots and fitted, so the fitted T1 and T2 can be compared with the
 * true ones.
 *
 * Every number comes from lib/qm/openSystems.js.
 */

const T_END = 200
const H_STEP = 0.1
const TP_INF = 1000
const SHOTS = [50, 500, 5000]
const DEFAULTS = { T1: 50, tp: TP_INF, kOmega: 0, kDelta: 0, start: 'plus', tRead: 50 }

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const num = (v, d = 3) => (Number.isFinite(v) ? `${v < -5 * 10 ** -(d + 1) ? '−' : ''}${Math.abs(v).toFixed(d)}` : '·')

function Dial({ label, value, min, max, step, onChange, aria, show = String }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

/* ρ11, |ρ01| and purity against time, with the read time marked. */
function TimePlot({ run, tRead }) {
  const W = 320
  const H = 160
  const L = 30
  const R = 8
  const T = 8
  const B = 22
  const sx = (t) => L + ((W - L - R) * t) / T_END
  const sy = (v) => H - B - (H - T - B) * v
  const line = (f) => run.map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)} ${sy(f(p.r)).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label="Excited population, coherence and purity against time over 200 microseconds.">
      <line x1={L} y1={sy(0)} x2={W - R} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={L} y1={T} x2={L} y2={sy(0)} stroke="var(--border-strong)" />
      {[0, 0.5, 1].map((v) => <text key={v} x={L - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>)}
      {[0, 100, 200].map((t) => <text key={t} x={sx(t)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      <text x={W - R} y={H - 8} fontSize="9" textAnchor="end" fill="var(--text-secondary)">t (µs)</text>
      <line x1={sx(tRead)} y1={T} x2={sx(tRead)} y2={sy(0)} stroke="var(--border)" strokeDasharray="2 3" />
      <path d={line(purityOfBloch)} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
      <path d={line(excitedOf)} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <path d={line(coherenceOf)} fill="none" stroke="var(--signal)" strokeWidth="2" />
    </svg>
  )
}

/* The Bloch vector's path on the x-z slice of the ball. */
function BlochPath({ run, at }) {
  const S = 150
  const Rr = 60
  const c = S / 2
  const px = (x) => c + Rr * x
  const pz = (z) => c - Rr * z
  const d = run.map((p, i) => `${i ? 'L' : 'M'}${px(p.r.x).toFixed(1)} ${pz(p.r.z).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${S} ${S}`} style={{ maxWidth: '12rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`The Bloch vector's path on the x-z slice. At the read time x is ${num(at.x)} and z is ${num(at.z)}.`}>
      <circle cx={c} cy={c} r={Rr} fill="none" stroke="var(--border-strong)" />
      <line x1={c - Rr} y1={c} x2={c + Rr} y2={c} stroke="var(--border)" />
      <line x1={c} y1={c - Rr} x2={c} y2={c + Rr} stroke="var(--border)" />
      <text x={c} y={c - Rr - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|0⟩</text>
      <text x={c} y={c + Rr + 11} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|1⟩</text>
      <text x={c + Rr + 3} y={c + 3} fontSize="9" fill="var(--text-muted)">x</text>
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
      <circle cx={px(at.x)} cy={pz(at.z)} r="4" fill="var(--signal)" />
    </svg>
  )
}

/* Measured points and the fitted exponentials for both experiments. */
function FitPlot({ fit }) {
  const W = 320
  const H = 150
  const L = 30
  const R = 8
  const B = 22
  const tMax = Math.max(fit.t1Data[fit.t1Data.length - 1].t, fit.t2Data[fit.t2Data.length - 1].t)
  const sx = (t) => L + ((W - L - R) * t) / tMax
  const sy = (v) => H - B - (H - 8 - B) * Math.max(-0.1, Math.min(1.05, v))
  const curve = (f) => Array.from({ length: 81 }, (_, i) => (tMax * i) / 80).map((t, i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(f.amplitude * Math.exp(-t / f.tau)).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Measured decay data and fits: T1 fitted at ${num(fit.t1Fit.tau, 1)} and T2 at ${num(fit.t2Fit.tau, 1)} microseconds.`}>
      <line x1={L} y1={sy(0)} x2={W - R} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={L} y1={8} x2={L} y2={sy(0)} stroke="var(--border-strong)" />
      {[0, 0.5, 1].map((v) => <text key={v} x={L - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>)}
      <text x={W - R} y={H - 8} fontSize="9" textAnchor="end" fill="var(--text-secondary)">wait (µs), up to {Math.round(tMax)}</text>
      <path d={curve(fit.t1Fit)} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
      <path d={curve(fit.t2Fit)} fill="none" stroke="var(--signal)" strokeWidth="1.5" />
      {fit.t1Data.map((p) => <circle key={`a${p.t}`} cx={sx(p.t)} cy={sy(p.y)} r="2.5" fill="var(--accent)" />)}
      {fit.t2Data.map((p) => <rect key={`b${p.t}`} x={sx(p.t) - 2.5} y={sy(p.y) - 2.5} width="5" height="5" fill="var(--signal)" />)}
    </svg>
  )
}

export default function LindbladLab({ lesson }) {
  const [p, setP] = useState(DEFAULTS)
  const [shots, setShots] = useState(500)
  const [seed, setSeed] = useState(1)
  const set = (k) => (v) => setP((q) => ({ ...q, [k]: v }))
  const tphi = p.tp >= TP_INF ? Infinity : p.tp
  const opts = { T1: p.T1, Tphi: tphi, omega: angular(p.kOmega / 1000), delta: angular(p.kDelta / 1000) }
  const model = qubitModel(opts)
  const run = useMemo(
    () => evolve(STARTS[p.start].bloch, qubitModel({ T1: p.T1, Tphi: tphi, omega: angular(p.kOmega / 1000), delta: angular(p.kDelta / 1000) }), T_END, H_STEP, 10),
    [p.T1, tphi, p.kOmega, p.kDelta, p.start],
  )
  const at = run[Math.round(p.tRead)].r
  const steady = steadyState(model)
  const t2 = t2Of(p.T1, tphi)
  const fit = useMemo(() => fitExperiments({ T1: p.T1, Tphi: tphi, shots, seed }), [p.T1, tphi, shots, seed])
  const showTp = (v) => (v >= TP_INF ? '∞' : String(v))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <span className="section-eyebrow">The qubit and its environment</span>
        <Dial label="T1 (µs)" value={p.T1} min={10} max={200} step={10} onChange={set('T1')} aria="T1 in microseconds" />
        <Dial label="Tφ (µs)" value={p.tp} min={20} max={TP_INF} step={20} onChange={set('tp')} aria="Pure dephasing time in microseconds" show={showTp} />
        <Dial label="Drive Ω/2π (kHz)" value={p.kOmega} min={0} max={200} step={10} onChange={set('kOmega')} aria="Rabi frequency in kilohertz" />
        <Dial label="Detuning Δ/2π (kHz)" value={p.kDelta} min={-100} max={100} step={10} onChange={set('kDelta')} aria="Detuning in kilohertz" show={(v) => num(v, 0)} />
        <div role="group" aria-label="Starting state" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Start</span>
          {Object.entries(STARTS).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={p.start === k} onClick={() => set('start')(k)} style={pill(p.start === k)}>{v.label}</button>
          ))}
          <button type="button" className="btn-secondary btn-sm" onClick={() => setP(DEFAULTS)}>Reset</button>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <TimePlot run={run} tRead={p.tRead} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Blue: ρ11, the excited population. Cyan: |ρ01|, the coherence. Dashed: the purity Tr ρ². RK4 with a 0.1 µs step.
        </p>
        <BlochPath run={run} at={at} />
        <Dial label="Read at t (µs)" value={p.tRead} min={0} max={T_END} step={5} onChange={set('tRead')} aria="Read time in microseconds" />
        <dl style={facts}>
          <Fact label="T2 = 1/(1/2T1 + 1/Tφ)">{num(t2, 1)} µs</Fact>
          <Fact label="ρ11 at t">{num(excitedOf(at))}</Fact>
          <Fact label="|ρ01| at t">{num(coherenceOf(at))}</Fact>
          <Fact label="Purity at t">{num(purityOfBloch(at))}</Fact>
          <Fact label="Bloch (x, y, z) at t">{num(at.x, 2)}, {num(at.y, 2)}, {num(at.z, 2)}</Fact>
          <Fact label="Steady ρ11">{num(excitedOf(steady))}</Fact>
        </dl>
        <SettledReadout text={`At ${p.tRead} microseconds: rho 11 ${num(excitedOf(at))}, coherence ${num(coherenceOf(at))}, purity ${num(purityOfBloch(at))}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <span className="section-eyebrow">Measure T1 and T2 from shots</span>
        <div role="group" aria-label="Shots per point" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Shots</span>
          {SHOTS.map((n) => (
            <button key={n} type="button" aria-pressed={shots === n} onClick={() => setShots(n)} style={pill(shots === n)}>{n.toLocaleString('en-US')}</button>
          ))}
          <span className="font-mono" aria-live="polite">seed {seed}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
        </div>
        <FitPlot fit={fit} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Dots: inversion recovery, the fraction of 1s after preparing |1⟩ and waiting. Squares: resonant Ramsey, 2P1 − 1, the coherence left. Twenty waits, each out to three times the true time. Lines: exponential fits. The drive and detuning above do not affect these experiments.
        </p>
        <dl style={facts}>
          <Fact label="True T1">{num(p.T1, 1)} µs</Fact>
          <Fact label="Fitted T1">{num(fit.t1Fit.tau, 1)} µs</Fact>
          <Fact label="True T2">{num(fit.T2, 1)} µs</Fact>
          <Fact label="Fitted T2">{num(fit.t2Fit.tau, 1)} µs</Fact>
        </dl>
        <SettledReadout text={`${shots} shots, seed ${seed}: fitted T1 ${num(fit.t1Fit.tau, 1)}, fitted T2 ${num(fit.t2Fit.tau, 1)} microseconds.`} />
      </div>
    </div>
  )
}
