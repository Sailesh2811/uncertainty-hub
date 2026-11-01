import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { Grid } from '../chapters/figures/NnConv.jsx'
import { QGrid } from '../chapters/figures/NnQlearn.jsx'
import {
  DATASETS, ACTIVATIONS, KERNELS, IMAGE, initNet, train, accuracy, countParams, decisionGrid, dataBox, conv2d, maxPool,
  qLearn, policyOf, greedyPathLength, distances, optimalValue,
} from '../../lib/ml/neuralNets.js'

/*
 * The neural network lab: the Neural Networks lesson in three benches.
 *
 * Playground: choose a dataset, a network shape, an activation and an
 * optimiser, press Train, and read the loss before and after 300 full-batch
 * epochs, the accuracy, the loss curve and the decision map. Training is
 * seeded and deterministic, so the same settings give the same numbers.
 * Convolution: slide a kernel (a preset or your own) over a 6 × 6 picture.
 * Q-learning: train an agent on a 4 × 4 grid for a number of episodes and
 * read the value it has learned for the start.
 *
 * Every number comes from lib/ml/neuralNets.js.
 */

const BENCHES = [
  { key: 'play', label: 'Playground' },
  { key: 'conv', label: 'Convolution' },
  { key: 'rl', label: 'Q-learning' },
]

const SHAPES = {
  none: { label: 'No hidden layer', sizes: [2, 1] },
  w4: { label: '1 layer of 4', sizes: [2, 4, 1] },
  w8: { label: '1 layer of 8', sizes: [2, 8, 1] },
  deep: { label: '2 layers of 8', sizes: [2, 8, 8, 1] },
}

const OPTIMISERS = {
  sgd: { label: 'SGD, η = 0.5', lr: 0.5 },
  adam: { label: 'Adam, η = 0.05', lr: 0.05 },
}

const EPOCHS = 300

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

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 92 }}>{label}</span>
      {Object.entries(options).map(([k, v]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{v.label}</button>
      ))}
    </div>
  )
}

/** Train with the playground's settings: what the Train button runs. */
function runPlayground({ dataset, shape, act, optimiser, seed = 1 }) {
  const { X, Y } = DATASETS[dataset].make()
  const net0 = initNet(SHAPES[shape].sizes, { seed, act })
  const { net, history } = train(net0, X, Y, { epochs: EPOCHS, lr: OPTIMISERS[optimiser].lr, optimizer: optimiser })
  const box = dataset === 'xor' ? { x0: -0.5, x1: 1.5, y0: -0.5, y1: 1.5 } : dataBox(X)
  return {
    X, Y, history, box,
    acc: accuracy(net, X, Y),
    params: countParams(SHAPES[shape].sizes),
    grid: decisionGrid(net, { ...box, n: 24 }),
  }
}

function LossCurve({ history }) {
  const W = 260
  const H = 110
  const top = Math.max(0.8, ...history)
  const sx = (i) => 28 + ((W - 36) * i) / (history.length - 1)
  const sy = (v) => H - 18 - ((H - 28) * v) / top
  const d = history.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '20rem', width: '100%', display: 'block' }} role="img"
      aria-label={`Loss falls from ${history[0].toFixed(4)} to ${history[history.length - 1].toFixed(4)} over ${history.length - 1} epochs.`}>
      <line x1={28} y1={H - 18} x2={W - 8} y2={H - 18} stroke="var(--border-strong)" />
      <line x1={28} y1={10} x2={28} y2={H - 18} stroke="var(--border-strong)" />
      <text x={24} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
      <text x={24} y={sy(top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{top.toFixed(1)}</text>
      <text x={W - 8} y={H - 5} fontSize="8" textAnchor="end" fill="var(--text-secondary)">epoch</text>
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.8" />
    </svg>
  )
}

function DecisionMap({ result }) {
  const { grid, X, Y, box } = result
  const S = 180
  const n = grid.length
  const cell = S / n
  const sx = (x) => ((x - box.x0) / (box.x1 - box.x0)) * S
  const sy = (y) => S - ((y - box.y0) / (box.y1 - box.y0)) * S
  return (
    <svg viewBox={`0 0 ${S} ${S}`} style={{ maxWidth: '12rem', width: '100%', display: 'block' }} role="img"
      aria-label="Decision map: shading is the network's probability of class 1; filled points are class 1.">
      {grid.map((r, i) => r.map((p, j) => (
        <rect key={`${i}-${j}`} x={j * cell} y={i * cell} width={cell + 0.3} height={cell + 0.3}
          fill={p >= 0.5 ? 'var(--accent)' : 'var(--text-secondary)'} fillOpacity={0.08 + 0.3 * Math.abs(p - 0.5) * 2} />
      )))}
      {X.map((x, k) => (Y[k]
        ? <circle key={k} cx={sx(x[0])} cy={sy(x[1])} r="2.6" fill="var(--text-primary)" />
        : <circle key={k} cx={sx(x[0])} cy={sy(x[1])} r="2.6" fill="var(--surface-overlay)" stroke="var(--text-primary)" strokeWidth="0.8" />))}
    </svg>
  )
}

function PlayBench() {
  const [dataset, setDataset] = useState('xor')
  const [shape, setShape] = useState('none')
  const [act, setAct] = useState('tanh')
  const [optimiser, setOptimiser] = useState('sgd')
  const [result, setResult] = useState(null)
  const settings = { dataset, shape, act, optimiser }
  const key = JSON.stringify(settings)
  const stale = result && result.key !== key

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Data" options={DATASETS} value={dataset} onChange={setDataset} />
      <Choice label="Hidden" options={SHAPES} value={shape} onChange={setShape} />
      <Choice label="Activation" options={ACTIVATIONS} value={act} onChange={setAct} />
      <Choice label="Optimiser" options={OPTIMISERS} value={optimiser} onChange={setOptimiser} />
      <div style={row}>
        <button type="button" className="btn-primary btn-sm" onClick={() => setResult({ key, ...runPlayground(settings) })}>
          Train for {EPOCHS} epochs
        </button>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Seed 1, full batch. The same settings always give the same run.</span>
      </div>
      {stale && <p role="status" style={{ margin: 0, fontSize: 13 }}>The settings changed since this run. Press Train to run them.</p>}
      {result && (
        <>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <LossCurve history={result.history} />
            <DecisionMap result={result} />
          </div>
          <dl style={facts}>
            <Fact label="Loss before">{result.history[0].toFixed(4)}</Fact>
            <Fact label="Loss after">{result.history[result.history.length - 1].toFixed(4)}</Fact>
            <Fact label="Accuracy">{Math.round(100 * result.acc)}%</Fact>
            <Fact label="Parameters">{result.params}</Fact>
          </dl>
          <SettledReadout text={`Loss after ${EPOCHS} epochs ${result.history[result.history.length - 1].toFixed(4)}, accuracy ${Math.round(100 * result.acc)} percent.`} />
        </>
      )}
    </div>
  )
}

const fmt = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)).replace('-', '−') : v.toFixed(2).replace('-', '−'))

function ConvBench() {
  const [k, setK] = useState('vertical')
  const [custom, setCustom] = useState([[0, 0, 0], [0, 1, 0], [0, 0, 0]])
  const kernel = k === 'custom' ? custom : KERNELS[k].k
  const map = conv2d(IMAGE, kernel)
  const pooled = maxPool(map)
  const scale = Math.max(1e-9, ...map.flat().map(Math.abs))
  const options = { ...KERNELS, custom: { label: 'Your own' } }

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Kernel" options={options} value={k} onChange={setK} />
      {k === 'custom' && (
        <div role="group" aria-label="Your kernel" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 4rem)', gap: 4 }}>
          {custom.map((r, i) => r.map((v, j) => (
            <input key={`${i}-${j}`} type="number" min={-2} max={2} step={1} value={v}
              aria-label={`Kernel row ${i + 1} column ${j + 1}`}
              onChange={(e) => setCustom(custom.map((rr, ii) => rr.map((vv, jj) => (ii === i && jj === j ? Number(e.target.value) : vv))))} />
          )))}
        </div>
      )}
      <svg viewBox="0 0 330 140" style={{ maxWidth: '26rem', width: '100%', display: 'block' }} role="img"
        aria-label={`Feature map rows: ${map.map((r) => r.map(fmt).join(' ')).join('; ')}.`}>
        <Grid data={IMAGE} x={6} y={20} title="Picture" />
        <Grid data={kernel} x={124} y={20} scale={Math.max(1e-9, ...kernel.flat().map(Math.abs))} title="Kernel" />
        <Grid data={map} x={190} y={20} scale={scale} title="Feature map" />
        <Grid data={pooled} x={124} y={92} scale={scale} title="Pooled" />
      </svg>
      <dl style={facts}>
        <Fact label="Largest response">{fmt(Math.max(...map.flat()))}</Fact>
        <Fact label="Smallest response">{fmt(Math.min(...map.flat()))}</Fact>
        <Fact label="After pooling">{pooled.map((r) => r.map(fmt).join(', ')).join(' / ')}</Fact>
      </dl>
      <SettledReadout text={`Largest response ${fmt(Math.max(...map.flat()))}, smallest ${fmt(Math.min(...map.flat()))}.`} />
    </div>
  )
}

function RlBench() {
  const [episodes, setEpisodes] = useState(10)
  const [seed, setSeed] = useState(1)
  const { Q, lengths } = qLearn({ episodes, seed })
  const v = policyOf(Q)[0][0].v
  const pathLen = greedyPathLength(Q)
  const best = optimalValue(distances()[0][0])

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 92 }}>Episodes</span>
        <input type="range" min={0} max={300} step={5} value={episodes} onChange={(e) => setEpisodes(Number(e.target.value))}
          aria-label="Episodes" aria-valuetext={String(episodes)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 40, textAlign: 'right' }}>{episodes}</span>
      </label>
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 92 }}>Seed</span>
        <span className="font-mono">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <QGrid Q={Q} />
      <dl style={facts}>
        <Fact label="Value of the start">{v.toFixed(3)}</Fact>
        <Fact label="Optimal value">{best.toFixed(3)}</Fact>
        <Fact label="Greedy path">{pathLen ? `${pathLen} moves` : 'no path yet'}</Fact>
        <Fact label="Last episode">{lengths.length ? `${lengths[lengths.length - 1]} moves` : '·'}</Fact>
      </dl>
      <SettledReadout text={`${episodes} episodes, seed ${seed}: start value ${v.toFixed(3)}, greedy path ${pathLen ? `${pathLen} moves` : 'none yet'}.`} />
    </div>
  )
}

export default function NeuralNetLab({ lesson }) {
  const [bench, setBench] = useState('play')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then train and read the numbers in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {BENCHES.map((b) => (
          <button key={b.key} type="button" aria-pressed={bench === b.key} onClick={() => setBench(b.key)} style={pill(bench === b.key)}>{b.label}</button>
        ))}
      </div>
      {bench === 'play' && <PlayBench />}
      {bench === 'conv' && <ConvBench />}
      {bench === 'rl' && <RlBench />}
    </div>
  )
}
