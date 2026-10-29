import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  deg, overlapOf, helstromSuccess, zGuessSuccess, unambiguousPovm, trajectories, ensembleCoherence,
  effectiveSigma, signCorrect, freeMassNoise, sqlFreeMass, optimalImprecision, MASSES,
} from '../../lib/sensing/measurementTheory.js'
import { sci } from '../chapters/figures/mtShared.js'

/*
 * The measurement theory lab: the Quantum Measurement Theory lesson in three
 * benches.
 *
 * Two states: |0⟩ and a second state θ away on the Bloch circle, told apart
 * by a Z guess, Helstrom's best guess and the never-wrong POVM.
 * Trajectories: 200 seeded quantum trajectories under continuous σz
 * monitoring at rate Γ, from any starting angle, read at any time.
 * SQL: a free mass tracked over τ, with the imprecision moved a factor of
 * ten either side of the optimum.
 *
 * Every number comes from lib/sensing/measurementTheory.js.
 */

const RATES = [0.5, 1, 2]
const COUNT = 200
const T_END = 3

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
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const f3 = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function Dial({ label, value, min, max, step, onChange, aria, show = String }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 52, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function TwoStatesBench() {
  const [d, setD] = useState(90)
  const th = deg(d)
  const s = overlapOf(th)
  const P = unambiguousPovm(th)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">|0⟩ or a second state</span>
      <Dial label="Angle θ between them" value={d} min={0} max={180} step={5} onChange={setD} aria="Angle theta between the two states in degrees" show={(v) => `${v}°`} />
      <dl style={facts}>
        <Fact label="Overlap |⟨ψ1|ψ2⟩|">{f3(s)}</Fact>
        <Fact label="Z guess right">{f3(zGuessSuccess(th))}</Fact>
        <Fact label="Best guess right">{f3(helstromSuccess(s))}</Fact>
        <Fact label="Never wrong: right">{f3(d === 0 ? 0 : P.given1.one)}</Fact>
        <Fact label="Never wrong: unsure">{f3(d === 0 ? 1 : P.given1.unsure)}</Fact>
        <Fact label="Never wrong: wrong">{f3(0)}</Fact>
      </dl>
      <SettledReadout text={`Angle ${d} degrees: overlap ${f3(s)}, best guess ${f3(helstromSuccess(s))}, never-wrong success ${f3(1 - s)}.`} />
    </div>
  )
}

function TrajectoryPlot({ run, tRead }) {
  const W = 320
  const H = 150
  const L = 28
  const R = 8
  const T = 8
  const B = 22
  const sx = (t) => L + ((W - L - R) * t) / T_END
  const sy = (z) => T + ((H - T - B) * (1 - z)) / 2
  const line = (k) => run.times.map((t, i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(run.z[i][k]).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label="Twenty trajectories of the expectation of sigma z against time.">
      <line x1={L} y1={sy(0)} x2={W - R} y2={sy(0)} stroke="var(--border)" />
      <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border-strong)" />
      <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border-strong)" />
      {[1, 0, -1].map((v) => <text key={v} x={L - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v < 0 ? '−1' : v}</text>)}
      {[0, 1, 2, 3].map((t) => <text key={t} x={sx(t)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      <text x={W - R} y={H - 8} fontSize="9" textAnchor="end" fill="var(--text-secondary)">t (µs)</text>
      <line x1={sx(tRead)} y1={T} x2={sx(tRead)} y2={H - B} stroke="var(--border)" strokeDasharray="2 3" />
      {Array.from({ length: 20 }, (_, k) => (
        <path key={k} d={line(k)} fill="none" stroke={run.z[run.z.length - 1][k] > 0 ? 'var(--accent)' : 'var(--signal)'} strokeWidth="1" opacity="0.75" />
      ))}
    </svg>
  )
}

function TrajectoryBench() {
  const [theta, setTheta] = useState(90)
  const [gamma, setGamma] = useState(1)
  const [seed, setSeed] = useState(1)
  const [tRead, setTRead] = useState(1)
  const run = useMemo(() => trajectories({ theta0: deg(theta), gamma, tEnd: T_END, count: COUNT, seed }), [theta, gamma, seed])
  const i = Math.max(0, run.times.findIndex((t) => t >= tRead - 1e-9))
  const zNow = run.z[i]
  const meanNow = zNow.reduce((s, v) => s + v, 0) / COUNT
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">Continuous σz monitoring, 200 trajectories</span>
      <Dial label="Start angle θ0" value={theta} min={0} max={180} step={10} onChange={setTheta} aria="Starting Bloch angle in degrees" show={(v) => `${v}°`} />
      <div role="group" aria-label="Measurement rate" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Rate Γ</span>
        {RATES.map((g) => (
          <button key={g} type="button" aria-pressed={gamma === g} onClick={() => setGamma(g)} style={pill(gamma === g)}>{g} per µs</button>
        ))}
      </div>
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((x) => x + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <TrajectoryPlot run={run} tRead={tRead} />
      <Dial label="Read at t (µs)" value={tRead} min={0.1} max={T_END} step={0.1} onChange={setTRead} aria="Read time in microseconds" show={(v) => v.toFixed(1)} />
      <dl style={facts}>
        <Fact label="Born P(0)">{f3(run.bornUp)}</Fact>
        <Fact label="End above zero">{f3(run.fractionUp)}</Fact>
        <Fact label="Mean ⟨σz⟩ at t">{f3(meanNow)}</Fact>
        <Fact label="Average coherence at t">{f3(run.coherence[i])}</Fact>
        <Fact label="Predicted coherence at t">{f3(ensembleCoherence(deg(theta), gamma, run.times[i]))}</Fact>
        <Fact label="Readings right by t">{f3(signCorrect(effectiveSigma(gamma, run.times[i])))}</Fact>
      </dl>
      <SettledReadout text={`Start ${theta} degrees, rate ${gamma} per microsecond, seed ${seed}: ${f3(run.fractionUp)} end above zero against a Born probability of ${f3(run.bornUp)}.`} />
    </div>
  )
}

function SqlBench() {
  const [key, setKey] = useState('mirror')
  const [step, setStep] = useState(0)
  const { m, tau, label } = MASSES[key]
  const dx = optimalImprecision(m, tau) * 10 ** (step / 4)
  const n = freeMassNoise({ m, tau, dx })
  const q = sqlFreeMass(m, tau)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">Tracking a free mass</span>
      <div role="group" aria-label="Mass" style={row}>
        {Object.entries(MASSES).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={key === k} onClick={() => setKey(k)} style={pill(key === k)}>{v.label}</button>
        ))}
      </div>
      <Dial label="Imprecision, × optimum" value={step} min={-4} max={4} step={1} onChange={setStep}
        aria="Imprecision in quarter decades from the optimum" show={(v) => (10 ** (v / 4)).toFixed(2)} />
      <dl style={facts}>
        <Fact label="Wait τ">{tau * 1000} ms</Fact>
        <Fact label="SQL √(ħτ/m)">{sci(q)} m</Fact>
        <Fact label="Imprecision Δx">{sci(n.imprecision)} m</Fact>
        <Fact label="Back-action ħτ/2mΔx">{sci(n.backAction)} m</Fact>
        <Fact label="Total">{sci(n.total)} m</Fact>
        <Fact label="Total / SQL">{(n.total / q).toFixed(2)}</Fact>
      </dl>
      <SettledReadout text={`${label}: total ${(n.total / q).toFixed(2)} times the standard quantum limit.`} />
    </div>
  )
}

export default function MeasurementTheoryLab({ lesson }) {
  const [mode, setMode] = useState('states')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        <button type="button" aria-pressed={mode === 'states'} onClick={() => setMode('states')} style={pill(mode === 'states')}>Two states</button>
        <button type="button" aria-pressed={mode === 'traj'} onClick={() => setMode('traj')} style={pill(mode === 'traj')}>Trajectories</button>
        <button type="button" aria-pressed={mode === 'sql'} onClick={() => setMode('sql')} style={pill(mode === 'sql')}>SQL</button>
      </div>
      {mode === 'states' && <TwoStatesBench />}
      {mode === 'traj' && <TrajectoryBench />}
      {mode === 'sql' && <SqlBench />}
    </div>
  )
}
