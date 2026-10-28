import { useDeferredValue, useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import BenchRbPlot from '../chapters/figures/BenchRbPlot.jsx'
import {
  simulateRB, RB_DEFAULT_LENGTHS, RB_SHORT_LENGTHS, xebRun, qvTest, quantumVolume,
} from '../../lib/quantum/benchmarking.js'

/*
 * The benchmark lab: three ways to score a device, each with its own dials.
 *
 *  - RB: one qubit, random Clifford sequences with depolarising error r and
 *    an over-rotation θ after every Clifford, SPAM error ε, long or short
 *    lengths; the fit A p^m + B and r = (1 − p)/2 against the true r.
 *  - XEB: random circuits on n qubits with Pauli errors inside them (0.1%
 *    after each one-qubit gate, e2 after each CZ); F_XEB against the product
 *    of (1 − e) over every gate.
 *  - Quantum volume: square model circuits at width n, three CNOTs per SU(4)
 *    at error e2, heavy-output probability with its two-sigma band against
 *    2/3, and the largest width that passes.
 *
 * Every number comes from lib/quantum/benchmarking.js, seeded.
 */

const MODES = [
  { id: 'rb', label: 'Randomised benchmarking' },
  { id: 'xeb', label: 'Cross-entropy' },
  { id: 'qv', label: 'Quantum volume' },
]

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

function Dial({ label, value, min, max, step, onChange, digits = 3 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={value.toFixed(digits)} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono">{value.toFixed(digits)}</span>
    </label>
  )
}

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 80 }}>{label}</span>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} style={pill(value === o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function RbMode() {
  const [r, setR] = useState(0.002)
  const [theta, setTheta] = useState(0)
  const [eps, setEps] = useState(0)
  const [lengths, setLengths] = useState('long')
  const [seed, setSeed] = useState(1)
  // One run is up to 135,000 Clifford steps. The dial values are deferred so
  // a slider keeps moving while the run computes; the result is unchanged.
  const rRun = useDeferredValue(r)
  const thetaRun = useDeferredValue(theta)
  const epsRun = useDeferredValue(eps)
  const res = useMemo(() => simulateRB({
    noise: { rDep: rRun, theta: thetaRun }, eps: epsRun, seed, lengths: lengths === 'long' ? RB_DEFAULT_LENGTHS : RB_SHORT_LENGTHS,
  }), [rRun, thetaRun, epsRun, lengths, seed])
  const { fit } = res

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Dial label="Depolarising error r" value={r} min={0} max={0.01} step={0.0005} onChange={setR} digits={4} />
        <Dial label="Over-rotation θ (rad)" value={theta} min={0} max={0.2} step={0.01} onChange={setTheta} digits={2} />
        <Dial label="SPAM error ε" value={eps} min={0} max={0.05} step={0.005} onChange={setEps} digits={3} />
        <Choice label="Lengths" value={lengths} onChange={setLengths}
          options={[{ id: 'long', label: 'Long (to 1500)' }, { id: 'short', label: 'Short (to 200)' }]} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSeed((s) => s + 1)}>
          New random sequences
        </button>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <BenchRbPlot runs={[{ result: res, color: 'var(--ch-accent)' }]}
          label={`Survival against sequence length, 30 sequences per length. Fitted r ${fit.r.toFixed(5)} against the true ${res.rTrue.toFixed(5)}.`} />
        <dl style={{ ...facts, marginTop: 12 }}>
          <Fact label="Fitted p">{fit.p.toFixed(5)}</Fact>
          <Fact label="Fitted r">{fit.r.toFixed(5)}</Fact>
          <Fact label="True r">{res.rTrue.toFixed(5)}</Fact>
          <Fact label="A">{fit.A.toFixed(3)}</Fact>
          <Fact label="B">{fit.B.toFixed(3)}</Fact>
        </dl>
        <SettledReadout text={`Fitted error per Clifford ${fit.r.toFixed(5)}, true ${res.rTrue.toFixed(5)}, A ${fit.A.toFixed(3)}, B ${fit.B.toFixed(3)}.`} />
      </div>
    </>
  )
}

function XebMode() {
  const [n, setN] = useState('6')
  const [depth, setDepth] = useState(8)
  const [e2, setE2] = useState(0.01)
  const res = useMemo(() => xebRun({ n: Number(n), depth, e1: 0.001, e2 }), [n, depth, e2])

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Qubits" value={n} onChange={setN} options={['4', '6', '8'].map((k) => ({ id: k, label: k }))} />
        <Dial label="Depth (cycles)" value={depth} min={2} max={16} step={2} onChange={setDepth} digits={0} />
        <Dial label="CZ error e2" value={e2} min={0} max={0.03} step={0.005} onChange={setE2} digits={3} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>One-qubit error fixed at 0.001. 400 noisy runs over four random circuits.</p>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="XEB fidelity">{res.xeb.toFixed(3)}</Fact>
          <Fact label="Standard error">{res.xebErr.toFixed(3)}</Fact>
          <Fact label="Predicted ∏(1 − e)">{res.predicted.toFixed(3)}</Fact>
          <Fact label="True fidelity">{res.fidelity.toFixed(3)}</Fact>
          <Fact label="CZ gates">{res.twoQ}</Fact>
          <Fact label="One-qubit gates">{res.oneQ}</Fact>
        </dl>
        <SettledReadout text={`F_XEB ${res.xeb.toFixed(3)} plus or minus ${res.xebErr.toFixed(3)}, predicted ${res.predicted.toFixed(3)}.`} />
      </div>
    </>
  )
}

function QvMode() {
  const [n, setN] = useState('4')
  const [e2, setE2] = useState(0.01)
  const t = useMemo(() => qvTest({ n: Number(n), e2 }), [n, e2])
  const best = useMemo(() => quantumVolume({ e2 }), [e2])

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Width n" value={n} onChange={setN} options={['2', '3', '4', '5', '6'].map((k) => ({ id: k, label: k }))} />
        <Dial label="CNOT error e2" value={e2} min={0} max={0.03} step={0.001} onChange={setE2} digits={3} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>100 model circuits of width and depth n; three CNOTs per SU(4), all-to-all, a failed circuit returns a random bitstring.</p>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="CNOTs">{t.cnots}</Fact>
          <Fact label="Circuit fidelity f">{t.f.toFixed(3)}</Fact>
          <Fact label="Ideal h">{t.hIdeal.toFixed(3)}</Fact>
          <Fact label="Heavy-output h">{t.h.toFixed(3)}</Fact>
          <Fact label="h − 2σ">{t.lower.toFixed(3)}</Fact>
          <Fact label="Verdict">{t.pass ? 'Pass' : 'Fail'}</Fact>
          <Fact label="Largest passing width">{best.n ? best.n : 'none'}</Fact>
          <Fact label="Quantum volume (QV)">{best.qv}</Fact>
        </dl>
        <SettledReadout text={`Width ${n}: heavy-output probability ${t.h.toFixed(3)}, lower edge ${t.lower.toFixed(3)}, ${t.pass ? 'pass' : 'fail'}. Quantum volume ${best.qv}.`} />
      </div>
    </>
  )
}

export default function BenchmarkLab({ lesson }) {
  const [mode, setMode] = useState('rb')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you move a dial, then read it." />
      <Choice label="Mode" value={mode} onChange={setMode} options={MODES} />
      {mode === 'rb' && <RbMode />}
      {mode === 'xeb' && <XebMode />}
      {mode === 'qv' && <QvMode />}
    </div>
  )
}
