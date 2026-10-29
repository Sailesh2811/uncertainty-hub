import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import DensityGrid from '../chapters/figures/DensityGrid.jsx'
import {
  phiPlus, partialPair, werner, classicalCoins, dampedHalf, depolarisedHalf, measuresOf, distill, deg,
} from '../../lib/info/entanglementMeasures.js'

/*
 * The entanglement measure lab: the Measuring Entanglement lesson in one
 * bench.
 *
 * Measures mode: build a two-qubit state (Φ+, the pair cos(θ/2)|00⟩ +
 * sin(θ/2)|11⟩, a Werner pair of visibility v, the classical coins, or Φ+
 * with damping or depolarizing noise of strength p on qubit A) and read the
 * partial transpose eigenvalues, the negativity and log-negativity, the
 * concurrence, the entanglement of formation, the fidelity to Φ+, the
 * largest CHSH value and the entropy of qubit A.
 *
 * Distillation mode: five rounds of BBPSSW from a chosen fidelity, with the
 * success probability and the pairs kept per starting pair.
 *
 * Every number comes from lib/info/entanglementMeasures.js.
 */

const STATES = [
  { id: 'bell', label: 'Φ+' },
  { id: 'partial', label: 'cos(θ/2)|00⟩ + sin(θ/2)|11⟩' },
  { id: 'werner', label: 'Werner' },
  { id: 'coins', label: 'Classical coins' },
  { id: 'damped', label: 'Damped half' },
  { id: 'depolarised', label: 'Depolarised half' },
]

const ROUNDS = 5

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
const num = (v, d = 3) => `${v < -5 * 10 ** -(d + 1) ? '−' : ''}${Math.abs(v).toFixed(d)}`
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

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

function stateOf(id, { theta, v, p }) {
  if (id === 'bell') return phiPlus()
  if (id === 'partial') return partialPair(deg(theta))
  if (id === 'werner') return werner(v)
  if (id === 'coins') return classicalCoins()
  if (id === 'damped') return dampedHalf(p)
  return depolarisedHalf(p)
}

function MeasuresBench() {
  const [id, setId] = useState('bell')
  const [theta, setTheta] = useState(60)
  const [v, setV] = useState(0.5)
  const [p, setP] = useState(0.36)
  const rho = stateOf(id, { theta, v, p })
  const m = measuresOf(rho)
  const label = STATES.find((s) => s.id === id).label

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <div role="group" aria-label="Two-qubit state" style={row}>
          {STATES.map((s) => (
            <button key={s.id} type="button" aria-pressed={id === s.id} onClick={() => setId(s.id)} style={pill(id === s.id)}>{s.label}</button>
          ))}
        </div>
        {id === 'partial' && <Dial label="θ" value={theta} min={0} max={90} step={5} onChange={setTheta} aria="Entangling angle theta in degrees" show={(x) => `${x}°`} />}
        {id === 'werner' && <Dial label="Visibility v" value={v} min={0} max={1} step={0.05} onChange={setV} aria="Werner visibility" show={(x) => x.toFixed(2)} />}
        {(id === 'damped' || id === 'depolarised') && (
          <Dial label="Noise strength p" value={p} min={0} max={1} step={0.01} onChange={setP} aria="Noise strength on qubit A" show={(x) => x.toFixed(2)} />
        )}
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <DensityGrid rho={rho} title="ρ" compact />
        <dl style={facts}>
          <Fact label="Partial transpose eigenvalues">{m.pt.map((x) => num(x)).join(', ')}</Fact>
          <Fact label="Negativity N">{num(m.negativity)}</Fact>
          <Fact label="Log-negativity EN">{num(m.logNegativity)}</Fact>
          <Fact label="Concurrence C">{num(m.concurrence)}</Fact>
          <Fact label="Entanglement of formation">{num(m.eof)}</Fact>
          <Fact label="Fidelity to Φ+">{num(m.fidelity)}</Fact>
          <Fact label="Largest CHSH S">{num(m.chsh)}</Fact>
          <Fact label="S(A), bits">{num(m.entropyA)}</Fact>
          <Fact label="Verdict">{m.entangled ? 'Entangled' : 'Separable'}</Fact>
          <Fact label="CHSH violation">{m.chsh > 2 + 1e-9 ? 'Yes' : 'No'}</Fact>
        </dl>
        <SettledReadout text={`${label}: negativity ${num(m.negativity)}, concurrence ${num(m.concurrence)}, largest CHSH ${num(m.chsh)}. ${m.entangled ? 'Entangled' : 'Separable'}.`} />
      </div>
    </>
  )
}

function DistillBench() {
  const [F0, setF0] = useState(0.75)
  const run = distill(F0, ROUNDS)
  const last = run[ROUNDS]

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Starting fidelity F" value={F0} min={0.4} max={0.95} step={0.05} onChange={setF0} aria="Starting fidelity" show={(x) => x.toFixed(2)} />
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Distillation rounds" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Round</th>
              <th scope="col" style={cell}>Fidelity</th>
              <th scope="col" style={cell}>Success</th>
              <th scope="col" style={cell}>Kept per pair</th>
            </tr>
          </thead>
          <tbody>
            {run.map((r) => (
              <tr key={r.round} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>{r.round}</th>
                <td style={cell}>{r.F.toFixed(3)}</td>
                <td style={cell}>{r.round ? r.success.toFixed(3) : '·'}</td>
                <td style={cell}>{r.yield.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl style={facts}>
        <Fact label="F after 1 round">{run[1].F.toFixed(3)}</Fact>
        <Fact label="Kept per pair after 1 round">{run[1].yield.toFixed(3)}</Fact>
        <Fact label={`F after ${ROUNDS} rounds`}>{last.F.toFixed(3)}</Fact>
        <Fact label={`Kept per pair after ${ROUNDS} rounds`}>{last.yield.toFixed(4)}</Fact>
      </dl>
      <SettledReadout text={`Starting fidelity ${F0.toFixed(2)}: one round gives ${run[1].F.toFixed(3)}, five rounds give ${last.F.toFixed(3)}.`} />
    </div>
  )
}

export default function EntanglementMeasureLab({ lesson }) {
  const [mode, setMode] = useState('measures')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'measures'} onClick={() => setMode('measures')} style={pill(mode === 'measures')}>Measures</button>
        <button type="button" aria-pressed={mode === 'distill'} onClick={() => setMode('distill')} style={pill(mode === 'distill')}>Distillation</button>
      </div>

      {mode === 'measures' ? <MeasuresBench /> : <DistillBench />}
    </div>
  )
}
