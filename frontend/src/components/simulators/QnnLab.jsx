import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { fmt, acc } from '../chapters/figures/qnShared.js'
import {
  fitRun, fitTarget, runsPerStep, classifierRun, plateauPoint, PLATEAU, FIT, CLS,
} from '../../lib/ml/qnn.js'

/*
 * The QNN lab: the Quantum Neural Networks lesson on three benches.
 *
 * Fit: a one-qubit model with L uploads of x trained on 16 points of
 * 0.8 cos kx; loss before and after, and the size of each frequency.
 * Classifier: a two-qubit QNN with L layers and a classical network with H
 * hidden units, trained the same way on the same 40 circle points and
 * scored on 200 test points.
 * Trainability: the variance of one gradient over 200 random angle sets,
 * for n qubits, deep or shallow, with a global or local cost.
 *
 * Every number comes from lib/ml/qnn.js, from the same cached runs the
 * chapter's figures use.
 */

const MODES = [['fit', 'Fit'], ['cls', 'Classifier'], ['plateau', 'Trainability']]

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }

function Pills({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{l}</button>
      ))}
    </div>
  )
}

function FitPlot({ r, k }) {
  const W = 320
  const H = 140
  const sx = (x) => 24 + ((W - 32) * (x + Math.PI)) / (2 * Math.PI)
  const sy = (y) => H / 2 - (H / 2 - 10) * y
  const line = (f) => Array.from({ length: 121 }, (_, i) => -Math.PI + (2 * Math.PI * i) / 120)
    .map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(f(x)).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Target 0.8 cos ${k}x dashed and the trained model solid.`}>
      <line x1={24} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border)" />
      <line x1={24} y1={8} x2={24} y2={H - 8} stroke="var(--border-strong)" />
      <path d={line(fitTarget(k))} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
      <path d={line(r.f)} fill="none" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  )
}

function FitBench() {
  const [k, setK] = useState(2)
  const [L, setL] = useState(1)
  const [steps, setSteps] = useState(FIT.steps)
  const r = fitRun(k, L, steps)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Target" options={[[1, '0.8 cos x'], [2, '0.8 cos 2x'], [3, '0.8 cos 3x']]} value={k} onChange={setK} />
      <Pills label="Uploads L" options={[[1, '1'], [2, '2'], [3, '3']]} value={L} onChange={setL} />
      <Pills label="Training steps" options={[[25, '25'], [50, '50'], [150, '150']]} value={steps} onChange={setSteps} />
      <FitPlot r={r} k={k} />
      <dl style={facts}>
        <Fact label="Angles">{r.params}</Fact>
        <Fact label="Circuit runs per step">{runsPerStep(r.model, FIT.N)}</Fact>
        <Fact label="Loss before">{fmt(r.loss[0])}</Fact>
        <Fact label="Loss after">{fmt(r.loss[r.loss.length - 1])}</Fact>
        {r.amps.map((a, w) => <Fact key={w} label={`Frequency ${w}`}>{fmt(a)}</Fact>)}
      </dl>
      <SettledReadout text={`Target cos ${k}x, ${L} uploads, ${steps} steps: loss after ${fmt(r.loss[r.loss.length - 1])}.`} />
    </div>
  )
}

function ClassifierBench() {
  const [L, setL] = useState(3)
  const [H, setH] = useState(4)
  const r = classifierRun(L, H)
  const se = Math.sqrt((r.mlp.test * (1 - r.mlp.test)) / CLS.test)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="QNN layers L" options={[[1, '1'], [2, '2'], [3, '3'], [4, '4']]} value={L} onChange={setL} />
      <Pills label="Hidden units H" options={[[2, '2'], [3, '3'], [4, '4'], [5, '5']]} value={H} onChange={setH} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Both models train for {CLS.steps} steps on the same {CLS.train} points of the circle task and are scored on {CLS.test} points they never saw.
      </p>
      <dl style={facts}>
        <Fact label="QNN angles">{r.qnn.params}</Fact>
        <Fact label="QNN train accuracy">{acc(r.qnn.train)}</Fact>
        <Fact label="QNN test accuracy">{acc(r.qnn.test)}</Fact>
        <Fact label="QNN circuit runs per step">{r.qnn.runs}</Fact>
        <Fact label="Classical weights">{r.mlp.params}</Fact>
        <Fact label="Classical train accuracy">{acc(r.mlp.train)}</Fact>
        <Fact label="Classical test accuracy">{acc(r.mlp.test)}</Fact>
        <Fact label="Standard error of a test score">{fmt(se)}</Fact>
      </dl>
      <SettledReadout text={`QNN with ${L} layers: test ${acc(r.qnn.test)}. Classical network with ${H} units: test ${acc(r.mlp.test)}.`} />
    </div>
  )
}

function PlateauBench() {
  const [n, setN] = useState(2)
  const [depth, setDepth] = useState('deep')
  const [cost, setCost] = useState('global')
  const v = plateauPoint(n, depth, cost)
  const v2 = plateauPoint(2, depth, cost)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Qubits n" options={[[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']]} value={n} onChange={setN} />
      <Pills label="Depth" options={[['deep', 'Deep (3n layers)'], ['shallow', 'Shallow (2 layers)']]} value={depth} onChange={setDepth} />
      <Pills label="Cost" options={[['global', 'Global'], ['local', 'Local']]} value={cost} onChange={setCost} />
      <dl style={facts}>
        <Fact label="Gradient variance">{fmt(v, 4)}</Fact>
        <Fact label="At 2 qubits">{fmt(v2, 4)}</Fact>
        <Fact label="Ratio to 2 qubits">{fmt(v / v2, 3)}</Fact>
        <Fact label="Layers">{depth === 'deep' ? PLATEAU.deep(n) : PLATEAU.shallow}</Fact>
      </dl>
      <SettledReadout text={`${n} qubits, ${depth}, ${cost} cost: gradient variance ${fmt(v, 4)}.`} />
    </div>
  )
}

export default function QnnLab({ lesson }) {
  const [mode, setMode] = useState('fit')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'fit' && <FitBench />}
      {mode === 'cls' && <ClassifierBench />}
      {mode === 'plateau' && <PlateauBench />}
    </div>
  )
}
