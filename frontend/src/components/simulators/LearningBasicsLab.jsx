import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import MlScatter from '../chapters/figures/MlScatter.jsx'
import Axes from '../chapters/figures/DeAxes.jsx'
import { scales, svgStyle, path } from '../chapters/figures/deShared.js'
import {
  REG_TRAIN, REG_VALID, truth, polyErrors, polyValue, cachedRun, decisionGrid, BOUNDS, DATASETS, MODELS,
} from '../../lib/ml/statLearning.js'

/*
 * The learning basics lab: Statistical Learning Basics in two benches.
 *
 * Regression: ten noisy training points from sin(πx) and forty validation
 * points; a polynomial of chosen degree with ridge strength λ; training and
 * validation error. Classification: four datasets (blobs, moons, circles,
 * XOR) and four models (logistic regression, a linear SVM, an RBF SVM with
 * γ = 2, and k-means with k = 2), trained on 80 points and scored on 80
 * fresh ones. k-means never sees the labels; its training score is the
 * share of points whose cluster matches their class.
 *
 * Every number comes from lib/ml/statLearning.js.
 */

const BENCHES = [
  { key: 'regression', label: 'Regression' },
  { key: 'classification', label: 'Classification' },
]
const LAMBDAS = [0, 0.001, 0.01, 0.1]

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
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function Group({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} style={pill(o.value === value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function RegressionBench() {
  const [deg, setDeg] = useState(3)
  const [lam, setLam] = useState(0)
  const e = polyErrors(deg, lam)
  const s = scales({ W: 280, H: 170, x0: -1.05, x1: 1.05, y0: -2, y1: 2 })
  const neg = (v) => (v < 0 ? `−${-v}` : v)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 90 }}>Degree</span>
        <input type="range" min={0} max={9} step={1} value={deg} onChange={(ev) => setDeg(Number(ev.target.value))}
          aria-label="Polynomial degree" aria-valuetext={String(deg)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 24, textAlign: 'right' }}>{deg}</span>
      </label>
      <Group label="Ridge λ" options={LAMBDAS.map((l) => ({ value: l, label: String(l) }))} value={lam} onChange={setLam} />
      <svg viewBox="0 0 280 170" style={svgStyle(24)} role="img"
        aria-label={`Degree ${deg} fit with ridge ${lam}. Training error ${e.train.toFixed(3)}, validation error ${e.valid.toFixed(3)}.`}>
        <Axes s={s} xTicks={[-1, 0, 1]} yTicks={[-2, 0, 2]} xLabel="x" yLabel="y" fmtX={neg} fmtY={neg} />
        <path d={path(truth, -1, 1, s.sx, s.sy, 100)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        {REG_VALID.xs.map((x, i) => (
          <circle key={`v${x}`} cx={s.sx(x)} cy={s.sy(Math.max(-2, Math.min(2, REG_VALID.ys[i])))} r="2.2" fill="none" stroke="var(--text-secondary)" />
        ))}
        {REG_TRAIN.xs.map((x, i) => <circle key={`t${x}`} cx={s.sx(x)} cy={s.sy(REG_TRAIN.ys[i])} r="3.2" fill="var(--text-primary)" />)}
        <path d={path((x) => polyValue(e.w, x), -1, 1, s.sx, s.sy, 200, -2, 2)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
      </svg>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Filled points train the fit; hollow points only score it. Dashed: the true curve sin(πx).
      </p>
      <dl style={facts}>
        <Fact label="Training error">{e.train.toFixed(3)}</Fact>
        <Fact label="Validation error">{e.valid.toFixed(3)}</Fact>
        <Fact label="Parameters">{deg + 1}</Fact>
      </dl>
      <SettledReadout text={`Degree ${deg}, ridge ${lam}: training error ${e.train.toFixed(3)}, validation error ${e.valid.toFixed(3)}.`} />
    </div>
  )
}

function ClassificationBench() {
  const [kind, setKind] = useState('blobs')
  const [model, setModel] = useState('logistic')
  const r = cachedRun(kind, model)
  const isSvm = model === 'linear' || model === 'rbf'
  const trainLabel = model === 'kmeans' ? 'Cluster purity (training)' : 'Training accuracy'
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Group label="Dataset" options={DATASETS.map((d) => ({ value: d.key, label: d.label }))} value={kind} onChange={setKind} />
      <Group label="Model" options={MODELS.map((m) => ({ value: m.key, label: m.label }))} value={model} onChange={setModel} />
      <MlScatter X={r.train.X} y={r.train.y} bounds={BOUNDS[kind]} hollow={r.test} ring={r.support || []}
        grid={decisionGrid(r.predict, BOUNDS[kind], 22)} rem={20}
        label={`${model} on ${kind}: test accuracy ${(100 * r.testAcc).toFixed(1)} percent.`}
        overlay={model === 'kmeans' ? (s) => r.centres.map((c, i) => (
          <g key={i} stroke="var(--text-primary)" strokeWidth="2">
            <line x1={s.sx(c[0]) - 6} y1={s.sy(c[1]) - 6} x2={s.sx(c[0]) + 6} y2={s.sy(c[1]) + 6} />
            <line x1={s.sx(c[0]) - 6} y1={s.sy(c[1]) + 6} x2={s.sx(c[0]) + 6} y2={s.sy(c[1]) - 6} />
          </g>
        )) : undefined} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Accent circles: class 1. Grey squares: class 0. Filled: the 80 training points. Hollow: 80 fresh test points.
        {isSvm ? ' Ringed: support vectors.' : ''}{model === 'kmeans' ? ' Crosses: the two cluster centres. k-means never sees the labels.' : ''}
      </p>
      <dl style={facts}>
        <Fact label={trainLabel}>{(100 * r.trainAcc).toFixed(1)}%</Fact>
        <Fact label="Test accuracy">{(100 * r.testAcc).toFixed(1)}%</Fact>
        <Fact label="Support vectors">{isSvm ? r.supportCount : '·'}</Fact>
      </dl>
      <SettledReadout text={`${model} on ${kind}: training ${(100 * r.trainAcc).toFixed(1)} percent, test ${(100 * r.testAcc).toFixed(1)} percent.`} />
    </div>
  )
}

export default function LearningBasicsLab({ lesson }) {
  const [bench, setBench] = useState('regression')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {BENCHES.map((b) => (
          <button key={b.key} type="button" aria-pressed={bench === b.key} onClick={() => setBench(b.key)} style={pill(bench === b.key)}>{b.label}</button>
        ))}
      </div>
      {bench === 'regression' ? <RegressionBench /> : <ClassificationBench />}
    </div>
  )
}
