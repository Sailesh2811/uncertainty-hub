import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import MqBathPlot from '../chapters/figures/MqBathPlot.jsx'
import {
  bathFromMHz, beta, combRate, exactDecay, lindbladDecay, memoryTime, purcellFactor, purcellLifetime, revivalTime,
} from '../../lib/optics/masterEquation.js'

/*
 * The master equation lab: the Master Equation lesson in three benches.
 *
 * Golden rule: a coupling g to a comb of modes spaced δ gives the density
 * of states ρ = 1/δ and the rate Γ = 2πg²/δ. System and bath: one excited
 * emitter and N modes, solved exactly, beside the Lindblad prediction
 * e^(−Γt), with the revival and memory times. Purcell: Q, V and the
 * free-space lifetime give F, the new lifetime and the share of photons in
 * the cavity mode.
 *
 * Every number comes from lib/optics/masterEquation.js.
 */

const MODES = [
  { key: 'golden', label: 'Golden rule' },
  { key: 'bath', label: 'System and bath' },
  { key: 'purcell', label: 'Purcell' },
]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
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
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }

function Dial({ label, value, min, max, step, onChange, aria, show = String }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 56, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function GoldenBench() {
  const [gMHz, setG] = useState(10)
  const [dMHz, setD] = useState(50)
  const model = bathFromMHz({ N: 41, gMHz, spacingMHz: dMHz })
  const gamma = combRate(model.g, model.spacing)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">Coupling to a comb of modes</span>
      <Dial label="g/2π (MHz)" value={gMHz} min={1} max={20} step={1} onChange={setG} aria="Coupling in megahertz" />
      <Dial label="δ/2π (MHz)" value={dMHz} min={10} max={100} step={5} onChange={setD} aria="Mode spacing in megahertz" />
      <dl style={facts}>
        <Fact label="Density of states ρ = 1/δ">{(1 / model.spacing).toFixed(2)} ns</Fact>
        <Fact label="Γ = 2πg²ρ">{gamma.toFixed(4)} per ns</Fact>
        <Fact label="Lifetime 1/Γ">{(1 / gamma).toFixed(1)} ns</Fact>
      </dl>
      <SettledReadout text={`Coupling ${gMHz}, spacing ${dMHz} megahertz: Gamma ${gamma.toFixed(4)} per nanosecond, lifetime ${(1 / gamma).toFixed(1)} nanoseconds.`} />
    </div>
  )
}

function BathBench() {
  const [N, setN] = useState(41)
  const [gMHz, setG] = useState(10)
  const [dMHz, setD] = useState(50)
  const [t, setT] = useState(10)
  const model = bathFromMHz({ N, gMHz, spacingMHz: dMHz })
  const gamma = combRate(model.g, model.spacing)
  const exact = exactDecay([t], model)[0]
  const markov = lindbladDecay(t, model)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">One emitter, N modes, solved exactly</span>
      <Dial label="Modes N" value={N} min={1} max={81} step={2} onChange={setN} aria="Number of bath modes" />
      <Dial label="g/2π (MHz)" value={gMHz} min={1} max={20} step={1} onChange={setG} aria="Coupling to each mode in megahertz" />
      <Dial label="δ/2π (MHz)" value={dMHz} min={25} max={100} step={5} onChange={setD} aria="Mode spacing in megahertz" />
      <Dial label="Read at t (ns)" value={t} min={0} max={60} step={1} onChange={setT} aria="Read time in nanoseconds" />
      <MqBathPlot model={model} tRead={t}
        label={`Exact excited population against time for ${N} modes. At ${t} nanoseconds the exact value is ${exact.toFixed(3)} and the Lindblad value ${markov.toFixed(3)}.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Solid: the exact P(e), from the eigenvalues of the single-excitation problem. Dashed: the Lindblad prediction with the golden-rule rate. Dotted: the revival times 2π/δ. Cyan dot: the read time.
      </p>
      <dl style={facts}>
        <Fact label="Γ">{gamma.toFixed(4)} per ns</Fact>
        <Fact label="Revival time 2π/δ">{revivalTime(model.spacing).toFixed(1)} ns</Fact>
        <Fact label="Memory time 2π/(Nδ)">{memoryTime(model).toFixed(2)} ns</Fact>
        <Fact label="Exact P(e) at t">{exact.toFixed(3)}</Fact>
        <Fact label="Lindblad at t">{markov.toFixed(3)}</Fact>
      </dl>
      <SettledReadout text={`${N} modes at ${t} nanoseconds: exact ${exact.toFixed(3)}, Lindblad ${markov.toFixed(3)}.`} />
    </div>
  )
}

function PurcellBench() {
  const [logQ, setLogQ] = useState(3)
  const [vol, setVol] = useState(1)
  const [tau0, setTau0] = useState(1)
  const Q = Math.round(10 ** logQ)
  const F = purcellFactor(Q, vol)
  const tau = purcellLifetime(tau0, F)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">An emitter in a cavity</span>
      <Dial label="Q" value={logQ} min={2} max={5} step={0.1} onChange={setLogQ} aria="Quality factor, as a power of ten"
        show={() => Q.toLocaleString('en-US')} />
      <Dial label="V in (λ/n)³" value={vol} min={0.5} max={10} step={0.5} onChange={setVol} aria="Mode volume in cubic wavelengths" />
      <Dial label="Free-space lifetime (ns)" value={tau0} min={1} max={20} step={1} onChange={setTau0} aria="Free-space lifetime in nanoseconds" />
      <dl style={facts}>
        <Fact label="Purcell factor F">{F.toFixed(1)}</Fact>
        <Fact label="New lifetime">{(tau * 1000).toFixed(1)} ps</Fact>
        <Fact label="Into the cavity mode">{(100 * beta(F)).toFixed(1)}%</Fact>
      </dl>
      <SettledReadout text={`Q ${Q}, volume ${vol}: Purcell factor ${F.toFixed(1)}, lifetime ${(tau * 1000).toFixed(1)} picoseconds.`} />
    </div>
  )
}

export default function MasterEquationLab({ lesson }) {
  const [mode, setMode] = useState('golden')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {MODES.map((m) => (
          <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)} style={pill(mode === m.key)}>{m.label}</button>
        ))}
      </div>
      {mode === 'golden' && <GoldenBench />}
      {mode === 'bath' && <BathBench />}
      {mode === 'purcell' && <PurcellBench />}
    </div>
  )
}
