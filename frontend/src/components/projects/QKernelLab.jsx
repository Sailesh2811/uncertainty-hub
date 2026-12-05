import { useCallback, useMemo, useState } from 'react'
import {
  Atom, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Plus, Minus, Eraser,
  Crosshair, Shuffle, Trash2, Cpu, Dices, RotateCcw, Grid3x3, FlaskConical,
} from 'lucide-react'
import {
  featureState, overlap, quantumKernel, factorisedKernel, rbfKernel, linearKernel,
  kernelMatrix, alignment, trainLSSVM, decide, accuracy, circuitCost, circuitFidelity,
  noisyKernel, correctKernel, sampleKernel, minEigenvalue, concentration, mulberry32,
  DATASETS, split, asVector, TAU,
} from '../../lib/quantum/quantumKernel.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the quantum-kernel SVM project (intermediate).
//
// The old lab computed the kernel exactly and stopped there, which is the one
// thing a device cannot do: on hardware every entry of the kernel matrix is a
// separate circuit estimated from a finite number of shots, and both the shot
// noise and the gate noise change the answer. Everything here comes from
// lib/quantum/quantumKernel.js, which the code track shares, and the three
// modules follow the three questions the project asks:
//
//   1. **Data**: build or load a dataset, and see what a straight line can do.
//   2. **Feature map**: pick the kernel, see its matrix, and read the
//      alignment, which predicts the accuracy before any training.
//   3. **Shots and hardware**: estimate every entry from shots on a noisy
//      device, count the circuits, watch the matrix stop being a kernel.

const GRID = 20
const SHOT_MIN = 100
const SHOT_MAX = 8000
const SHOT_STEP = 100
const MAX_POINTS = 60

const STAGES = [
  { id: 'data', label: 'Data' },
  { id: 'map', label: 'Feature map' },
  { id: 'hardware', label: 'Shots and hardware' },
]

const KERNEL_LIST = [
  { id: 'quantum', label: 'Quantum ZZ', note: 'entangled feature map' },
  { id: 'product', label: 'ZZ, no entangling', note: 'factorises, classically cheap' },
  { id: 'rbf', label: 'Classical RBF', note: 'the workhorse baseline' },
  { id: 'linear', label: 'Classical linear', note: 'a straight line' },
]

const NOISY = { eps2: 0.01, readout: 0.02 }
const IDEAL = { eps2: 0, readout: 0 }

const pct = (v, d = 0) => (v == null ? '--' : `${(v * 100).toFixed(d)}%`)
const isQuantum = (id) => id === 'quantum' || id === 'product'

/* The feature map as a circuit, then the same map inverted. Running the two
   back to back and counting the all-zero results is how a device measures the
   kernel, so the drawing is the measurement, not an illustration of it. */
function OverlapCircuit({ reps, entangle }) {
  const rowH = 30
  const y = (q) => 22 + q * rowH
  const perRep = entangle ? 5 : 2
  const cols = 2 * reps * perRep + 1
  const col = 30
  const x0 = 34
  const W = x0 + col * cols + 18
  const H = 2 * rowH + 44
  // U(x) as written, then U(y) inverted: the inverse runs the gates backwards
  // and daggers each one, so its repetition starts with the entangling block
  // and ends with the Hadamards.
  const gates = []
  let c = 0
  for (let r = 0; r < reps; r++) {
    gates.push({ c: c++, kind: 'both', label: 'H' })
    gates.push({ c: c++, kind: 'both', label: 'P' })
    if (entangle) {
      gates.push({ c: c++, kind: 'cx' })
      gates.push({ c: c++, kind: 'one', label: 'P' })
      gates.push({ c: c++, kind: 'cx' })
    }
  }
  for (let r = 0; r < reps; r++) {
    if (entangle) {
      gates.push({ c: c++, kind: 'cx' })
      gates.push({ c: c++, kind: 'one', label: 'P†' })
      gates.push({ c: c++, kind: 'cx' })
    }
    gates.push({ c: c++, kind: 'both', label: 'P†' })
    gates.push({ c: c++, kind: 'both', label: 'H' })
  }
  const xAt = (k) => x0 + col * k + col / 2
  return (
    <div className="qk-circuit" tabIndex={0} role="region" aria-label="Overlap circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}px` }} role="img"
        aria-label={`Overlap circuit: the feature map for x, then the feature map for y inverted, on two qubits, then a measurement`}>
        {[0, 1].map((q) => (
          <g key={q}>
            <text className="qk-wire-label" x="4" y={y(q) + 4}>q{q}</text>
            <line className="qk-wire" x1={x0 - 8} y1={y(q)} x2={W - 10} y2={y(q)} />
          </g>
        ))}
        <line className="qk-half-line" x1={x0 + col * (cols - 1) / 2} y1="8" x2={x0 + col * (cols - 1) / 2} y2={H - 16} />
        {gates.map((g, i) => {
          const gx = xAt(g.c)
          if (g.kind === 'cx') {
            return (
              <g key={i} className="qk-gate">
                <line className="qk-cx-line" x1={gx} y1={y(0)} x2={gx} y2={y(1)} />
                <circle className="qk-cx-dot" cx={gx} cy={y(0)} r="4" />
                <circle className="qk-cx-target" cx={gx} cy={y(1)} r="8" />
                <line className="qk-cx-line" x1={gx - 8} y1={y(1)} x2={gx + 8} y2={y(1)} />
              </g>
            )
          }
          const rows = g.kind === 'both' ? [0, 1] : [1]
          return (
            <g key={i} className="qk-gate">
              {rows.map((q) => (
                <g key={q}>
                  <rect x={gx - 12} y={y(q) - 11} width="24" height="22" rx="4" />
                  <text x={gx} y={y(q) + 4} textAnchor="middle">{g.label}</text>
                </g>
              ))}
            </g>
          )
        })}
        <g className="qk-gate qk-measure">
          <rect x={xAt(cols - 1) - 12} y={y(0) - 11} width="24" height="22" rx="4" />
          <text x={xAt(cols - 1)} y={y(0) + 4} textAnchor="middle">M</text>
          <rect x={xAt(cols - 1) - 12} y={y(1) - 11} width="24" height="22" rx="4" />
          <text x={xAt(cols - 1)} y={y(1) + 4} textAnchor="middle">M</text>
        </g>
        <text className="qk-wire-label" x={x0 + col * (cols - 1) / 4} y={H - 4} textAnchor="middle">U(x)</text>
        <text className="qk-wire-label" x={x0 + col * (cols - 1) * 3 / 4} y={H - 4} textAnchor="middle">U(y) inverted</text>
      </svg>
    </div>
  )
}

/* The plane: decision regions behind the points. Class A is a filled disc and
   its region carries the level colour; class B is a hollow square on a neutral
   region. A test point the model gets wrong wears a danger-coloured ring. */
function DecisionPlane({ train, test, field, wrong, probe, onPlane, trainable }) {
  const W = 300, H = 300, pad = 6
  const span = W - 2 * pad
  const cell = span / GRID
  const px = (x) => pad + (x / TAU) * span
  const py = (yv) => H - pad - (yv / TAU) * span
  const tint = (v) => {
    const t = Math.min(1, Math.abs(v))
    const hue = v >= 0 ? 'var(--_level-color)' : 'var(--text-muted)'
    return `color-mix(in srgb, ${hue} ${(8 + 34 * t).toFixed(1)}%, transparent)`
  }
  function onClick(ev) {
    const rect = ev.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const sx = ((ev.clientX - rect.left) / rect.width) * W
    const sy = ((ev.clientY - rect.top) / rect.height) * H
    const x = ((sx - pad) / span) * TAU
    const yv = ((H - pad - sy) / span) * TAU
    if (x < 0 || x > TAU || yv < 0 || yv > TAU) return
    onPlane(x, yv)
  }
  return (
    <div className="qk-plane">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" className="qk-plane-svg"
        aria-label="Decision regions of the trained classifier. Click to use the chosen tool, or type a point in the Data module."
        onClick={onClick}>
        <rect x={pad} y={pad} width={span} height={span} className="qk-plane-bg" />
        {trainable && field.map((c) => (
          <rect key={`${c.gx}-${c.gy}`} x={pad + c.gx * cell} y={H - pad - (c.gy + 1) * cell}
            width={cell + 0.6} height={cell + 0.6} fill={tint(c.v)} />
        ))}
        {test.map((d, i) => (
          <g key={`t${i}`}>
            {wrong.has(i) && <circle cx={px(d.x)} cy={py(d.y)} r={9} className="qk-wrong" />}
            {d.label === 1
              ? <circle cx={px(d.x)} cy={py(d.y)} r={5} className="qk-pt qk-pt-a is-test" />
              : <rect x={px(d.x) - 4.5} y={py(d.y) - 4.5} width={9} height={9} className="qk-pt qk-pt-b is-test" />}
          </g>
        ))}
        {train.map((d, i) => (d.label === 1
          ? <circle key={i} cx={px(d.x)} cy={py(d.y)} r={5} className="qk-pt qk-pt-a" />
          : <rect key={i} x={px(d.x) - 4.5} y={py(d.y) - 4.5} width={9} height={9} className="qk-pt qk-pt-b" />
        ))}
        {probe && (
          <g className="qk-probe">
            <line x1={px(probe.x) - 9} y1={py(probe.y)} x2={px(probe.x) + 9} y2={py(probe.y)} />
            <line x1={px(probe.x)} y1={py(probe.y) - 9} x2={px(probe.x)} y2={py(probe.y) + 9} />
          </g>
        )}
        {!trainable && <text x={W / 2} y={H / 2} textAnchor="middle" className="qk-axis">add points of both classes to train</text>}
        <text x={pad + 2} y={H - pad - 4} className="qk-axis">0</text>
        <text x={px(Math.PI)} y={H - pad - 4} className="qk-axis" textAnchor="middle">π</text>
        <text x={W - pad - 2} y={H - pad - 4} className="qk-axis" textAnchor="end">2π</text>
      </svg>
      <span className="qk-legend">
        <span><span className="qk-key qk-key-a" /> class A, filled</span>
        <span><span className="qk-key qk-key-b" /> class B, hollow</span>
        <span>held-out points are paler</span>
      </span>
    </div>
  )
}

/* The kernel matrix, rows and columns sorted so each class is a block. */
function KernelMatrix({ K, labels, title, note }) {
  const order = useMemo(
    () => labels.map((l, i) => ({ i, l })).sort((a, b) => b.l - a.l).map((o) => o.i),
    [labels],
  )
  const n = order.length
  const S = 240, pad = 4
  const cell = (S - 2 * pad) / Math.max(1, n)
  const flat = K.length ? K.flat() : [0]
  const lo = Math.min(...flat)
  const hi = Math.max(...flat)
  const range = hi - lo || 1
  const cut = labels.filter((l) => l === 1).length
  return (
    <div className="qk-matrix">
      <span className="qk-chart-title">{title}</span>
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`${title}, ${n} by ${n}, rows grouped by class`}>
        <rect x={pad} y={pad} width={S - 2 * pad} height={S - 2 * pad} className="qk-plane-bg" />
        {n > 0 && order.map((ri, a) => order.map((ci, b) => (
          <rect key={`${a}-${b}`} x={pad + b * cell} y={pad + a * cell} width={cell + 0.6} height={cell + 0.6}
            fill={`color-mix(in srgb, var(--_level-color) ${(6 + 80 * ((K[ri][ci] - lo) / range)).toFixed(1)}%, transparent)`} />
        )))}
        {n > 0 && cut > 0 && cut < n && (
          <g className="qk-block-line">
            <line x1={pad + cut * cell} y1={pad} x2={pad + cut * cell} y2={S - pad} />
            <line x1={pad} y1={pad + cut * cell} x2={S - pad} y2={pad + cut * cell} />
          </g>
        )}
      </svg>
      <span className="qk-chart-note">
        Strongest colour is the highest overlap, {hi.toFixed(2)}; the palest is {lo.toFixed(2)}. {note}
      </span>
    </div>
  )
}

export default function QKernelLab() {
  const [points, setPoints] = useState(() => DATASETS.adhoc.build())
  const [datasetName, setDatasetName] = useState('adhoc')
  const [tool, setTool] = useState('a')
  const [kernelId, setKernelId] = useState('quantum')
  const [reps, setReps] = useState(2)
  const [repsMoved, setRepsMoved] = useState(false)
  const [gamma, setGamma] = useState(0.5)
  const [lambda, setLambda] = useState(0.01)
  const [testFrac, setTestFrac] = useState(0.3)
  const [shots, setShots] = useState(1000)
  const [device, setDevice] = useState(IDEAL)
  const [mitigate, setMitigate] = useState(false)
  const [probe, setProbe] = useState(null)
  const [place, setPlace] = useState({ x: '1.50', y: '1.50' })
  const [run, setRun] = useState(null)
  const [log, setLog] = useState([])
  const [stage, setStage] = useState('data')
  const [seenNoEntangle, setSeenNoEntangle] = useState(false)

  const map = useMemo(() => ({ reps, entangle: kernelId !== 'product' }), [reps, kernelId])
  const kfn = useMemo(() => {
    if (kernelId === 'quantum') return (a, b) => quantumKernel(a, b, map)
    if (kernelId === 'product') return (a, b) => factorisedKernel(a, b, map)
    if (kernelId === 'rbf') return (a, b) => rbfKernel(a, b, gamma)
    return linearKernel
  }, [kernelId, map, gamma])

  const { train, test } = useMemo(() => split(points, testFrac), [points, testFrac])
  const labels = useMemo(() => train.map((p) => p.label), [train])
  const trainable = train.length >= 2 && new Set(labels).size === 2

  // Exact kernel matrices, the ones a simulator can produce and a device cannot.
  const exact = useMemo(() => {
    if (!trainable) return null
    const X = train.map(asVector)
    const Ktr = kernelMatrix(X, X, kfn)
    const Kte = kernelMatrix(test.map(asVector), X, kfn)
    const alpha = trainLSSVM(Ktr, labels, lambda)
    const teVals = decide(Kte, alpha)
    return {
      Ktr,
      alpha,
      align: alignment(Ktr, labels),
      trainAcc: accuracy(decide(Ktr, alpha), labels),
      testAcc: accuracy(teVals, test.map((p) => p.label)),
      wrong: new Set(test.map((p, i) => (Math.sign(teVals[i] || 1) === p.label ? -1 : i)).filter((i) => i >= 0)),
    }
  }, [trainable, train, test, labels, kfn, lambda])

  // The straight-line baseline, always on screen next to the quantum number.
  const baseline = useMemo(() => {
    if (!trainable) return null
    const X = train.map(asVector)
    const score = (fn) => {
      const K = kernelMatrix(X, X, fn)
      const a = trainLSSVM(K, labels, lambda)
      return accuracy(decide(kernelMatrix(test.map(asVector), X, fn), a), test.map((p) => p.label))
    }
    return { linear: score(linearKernel), rbf: score((a, b) => rbfKernel(a, b, gamma)) }
  }, [trainable, train, test, labels, lambda, gamma])

  const cost = useMemo(() => {
    const c = circuitCost(2, map)
    const pairs = (train.length * (train.length - 1)) / 2 + test.length * train.length
    return { ...c, pairs, totalShots: pairs * shots, F: circuitFidelity(c, device.eps2) }
  }, [map, train.length, test.length, shots, device])

  const quantumDevice = isQuantum(kernelId)
  const ideal = device.eps2 === 0 && device.readout === 0

  // ── one estimated run: every entry from `shots` circuits on the device ──
  // `over` lets a coach action change the device and run it in one click, since
  // the state it sets is not readable until the next render.
  function estimate(over = {}) {
    if (!exact) return
    const hw = over.device ?? device
    const mit = over.mitigate ?? mitigate
    const rng = mulberry32(2024 + train.length + shots)
    const n = train.length
    const X = train.map(asVector)
    const dev = { fidelity: circuitFidelity(circuitCost(2, map), hw.eps2), readout: hw.readout }
    const noisyOf = (k) => (quantumDevice ? noisyKernel(k, 2, dev) : k)
    const est = (k) => {
      const sampled = sampleKernel(noisyOf(k), shots, rng)
      return mit && quantumDevice ? correctKernel(sampled, 2, dev) : sampled
    }
    // The diagonal is measured too, but its circuit is U(x) then U(x) inverted,
    // which is the identity: a compiler deletes every gate, so only readout
    // error and shot noise reach it. Aer agrees, in code step 5.
    const estDiag = () => sampleKernel(quantumDevice ? noisyKernel(1, 2, { readout: hw.readout }) : 1, shots, rng)
    const Ktr = Array.from({ length: n }, () => new Array(n).fill(0))
    for (let i = 0; i < n; i++) {
      Ktr[i][i] = estDiag()
      for (let j = 0; j < i; j++) {
        const v = est(exact.Ktr[i][j])
        Ktr[i][j] = v; Ktr[j][i] = v           // one circuit serves both entries
      }
    }
    const Kte = test.map((p) => X.map((xq) => est(kfn(asVector(p), xq))))
    const alpha = trainLSSVM(Ktr, labels, lambda)
    const teVals = decide(Kte, alpha)
    const result = {
      Ktr,
      shots,
      mitigate: mit && quantumDevice,
      ideal: hw.eps2 === 0 && hw.readout === 0,
      align: alignment(Ktr, labels),
      trainAcc: accuracy(decide(Ktr, alpha), labels),
      testAcc: accuracy(teVals, test.map((p) => p.label)),
      wrong: new Set(test.map((p, i) => (Math.sign(teVals[i] || 1) === p.label ? -1 : i)).filter((i) => i >= 0)),
      minEig: minEigenvalue(Ktr),
      circuits: cost.pairs,
      totalShots: cost.totalShots,
    }
    setRun(result)
    setLog([{
      id: Date.now(),
      dataset: DATASETS[datasetName]?.label ?? 'custom',
      kernel: KERNEL_LIST.find((k) => k.id === kernelId).label + (quantumDevice ? ` ×${reps}` : ''),
      shots,
      device: hw.eps2 === 0 || !quantumDevice ? 'ideal' : `${pct(hw.eps2, 0)} CX`,
      exact: exact.testAcc,
      sampled: result.testAcc,
    }, ...log].slice(0, 6))
  }

  // Any change to the data, the kernel or the device invalidates the run.
  const fresh = (fn) => (...args) => { setRun(null); fn(...args) }
  const setKernel = fresh((id) => { setKernelId(id); if (id === 'product') setSeenNoEntangle(true) })
  const changeReps = fresh((v) => { setReps(v); setRepsMoved(true) })
  const changeDevice = fresh((d) => setDevice((prev) => ({ ...prev, ...d })))
  const changeShots = fresh(setShots)
  const changeMitigate = fresh(setMitigate)
  const loadPreset = fresh((id) => { setPoints(DATASETS[id].build()); setDatasetName(id); setProbe(null) })

  const trainStates = useMemo(
    () => (kernelId === 'quantum' ? train.map((p) => featureState(asVector(p), map)) : null),
    [kernelId, train, map],
  )

  const decideAt = useCallback((x, y) => {
    if (!exact) return 0
    if (trainStates) {
      const st = featureState([x, y], map)
      let s = 0
      for (let i = 0; i < trainStates.length; i++) s += exact.alpha[i] * overlap(st, trainStates[i])
      return s
    }
    return train.reduce((s, p, i) => s + exact.alpha[i] * kfn([x, y], asVector(p)), 0)
  }, [exact, trainStates, train, map, kfn])

  function handlePlane(x, y) {
    if (tool === 'probe') {
      setProbe({ x, y, v: exact ? decideAt(x, y) : 0 })
      return
    }
    setRun(null)
    setDatasetName('custom')
    if (tool === 'erase') {
      let best = -1, bestD = 0.4 * 0.4
      points.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2
        if (d < bestD) { bestD = d; best = i }
      })
      if (best >= 0) setPoints(points.filter((_, i) => i !== best))
      return
    }
    if (points.length >= MAX_POINTS) return
    setPoints([...points, { x, y, label: tool === 'a' ? 1 : -1 }])
  }

  const field = useMemo(() => {
    if (!exact) return []
    const cells = []
    for (let gy = 0; gy < GRID; gy++) {
      for (let gx = 0; gx < GRID; gx++) {
        cells.push({ gx, gy, v: decideAt(((gx + 0.5) / GRID) * TAU, ((gy + 0.5) / GRID) * TAU) })
      }
    }
    return cells
  }, [exact, decideAt])

  const conc = useMemo(
    () => [2, 4, 6, 8].map((n) => concentration(n, { reps, entangle: true }, mulberry32(3), 60)),
    [reps],
  )

  const shown = run ?? exact
  const stageDone = {
    data: trainable,
    map: !!exact && kernelId !== 'linear',
    hardware: !!run && !run.ideal,
  }

  // ── The coach: one next action, read off the state it can see ───────────
  const coach = useMemo(() => {
    if (!trainable) {
      return { text: 'Training needs points of both classes. Load the ad hoc set. Its labels were made with the quantum circuit itself.', cta: { label: 'Load the ad hoc data', do: 'adhoc' }, jump: 'data' }
    }
    if (kernelId !== 'quantum' && !run) {
      return {
        text: `The ${KERNEL_LIST.find((k) => k.id === kernelId).label.toLowerCase()} kernel gets ${pct(exact.testAcc)} of the unseen points right. Try the entangled quantum kernel on the same data.`,
        cta: { label: 'Use the quantum kernel', do: 'quantum' },
        jump: 'map',
      }
    }
    if (!run) {
      return {
        text: `Computed exactly, this kernel scores ${pct(exact.testAcc)}. A straight line scores ${pct(baseline.linear)}. Its fit to the labels (alignment) is ${exact.align.toFixed(3)}. A real device cannot compute it exactly. Each entry of the kernel is one circuit, estimated from shots.`,
        cta: { label: `Estimate every entry from ${shots.toLocaleString()} shots`, do: 'estimate' },
        jump: 'hardware',
      }
    }
    if (run.ideal && quantumDevice) {
      return {
        text: `That took ${run.circuits.toLocaleString()} circuits and ${run.totalShots.toLocaleString()} shots. The measured kernel scores ${pct(run.testAcc)}, and its smallest eigenvalue is ${run.minEig.toFixed(3)}. A true kernel matrix never has a negative eigenvalue, so a negative one is a sign of shot error. Now add gate noise.`,
        cta: { label: 'Run it on a noisy device', do: 'noisy' },
        jump: 'hardware',
      }
    }
    if (!run.ideal && quantumDevice && !run.mitigate) {
      return {
        text: `At ${pct(device.eps2)} CX error the circuit runs clean only ${pct(cost.F)} of the time. So every entry is squashed toward 0.25, and the score is ${pct(run.testAcc)}. The squashing follows a simple straight-line rule, so it can be undone.`,
        cta: { label: 'Undo the squashing and run again', do: 'mitigate' },
        jump: 'hardware',
      }
    }
    if (!seenNoEntangle) {
      return {
        text: 'Now the honest question. The entangling block is the only part of this circuit an ordinary computer cannot shortcut. Take it out and see how much of the score it was really giving.',
        cta: { label: 'Drop the entangling block', do: 'product' },
        jump: 'map',
      }
    }
    if (datasetName === 'adhoc') {
      return {
        text: 'The ad hoc labels were made with this very circuit, so the quantum kernel was always going to fit them. Load a dataset it was not built for.',
        cta: { label: 'Load the blobs', do: 'blobs' },
        jump: 'data',
      }
    }
    return {
      text: `On this data the quantum kernel scores ${pct(exact.testAcc)}. The classical RBF kernel scores ${pct(baseline.rbf)}. No kernel wins everywhere. Alignment tells you which one fits before you train.`,
      jump: 'map',
    }
  }, [trainable, kernelId, run, exact, baseline, shots, quantumDevice, device.eps2, cost.F, seenNoEntangle, datasetName])

  function runCoach(cta) {
    if (cta.do === 'adhoc') loadPreset('adhoc')
    else if (cta.do === 'blobs') loadPreset('blobs')
    else if (cta.do === 'quantum') setKernel('quantum')
    else if (cta.do === 'product') { setKernel('product'); setStage('map') }
    else if (cta.do === 'estimate') { setStage('hardware'); estimate() }
    else if (cta.do === 'noisy') { setStage('hardware'); setDevice(NOISY); estimate({ device: NOISY }) }
    else if (cta.do === 'mitigate') { setStage('hardware'); setMitigate(true); estimate({ mitigate: true }) }
  }

  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    reps: repsMoved,
    estimated: !!run,
    compared: seenNoEntangle || kernelId !== 'quantum',
    noisy: !!run && !run.ideal,
  })

  const kernelLabel = KERNEL_LIST.find((k) => k.id === kernelId).label

  return (
    <div className="qrng-lab qk-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Atom size={14} /> Quantum kernel classifier</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {kernelLabel}{quantumDevice ? ` ×${reps}` : ''}</span>
            <span className={`qrng-lamp is-${run ? (run.ideal ? 'ok' : 'warn') : 'idle'}`} role="status">
              <span className="qrng-lamp-dot" />
              {run ? `${run.shots.toLocaleString()} shots per entry` : 'exact kernel'}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> sort points into two classes with a kernel, a score for how
            alike two points are. Find out when a quantum kernel does this better than a
            classical one, and what it costs to measure, one circuit at a time.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Right on unseen points</span>
            <span className="qrng-readout-value">{shown ? pct(shown.testAcc) : '--'}</span>
            <span className="sr-only" aria-live="polite">
              {shown ? `Test accuracy ${pct(shown.testAcc)}, train ${pct(shown.trainAcc)} on ${train.length} points.` : ''}
            </span>
            <span className="qrng-readout-meta">
              <span className="qk-meta-line">{shown ? pct(shown.trainAcc) : '--'} on its {train.length} training points</span>
              <span className="qk-meta-line">fit to the labels (alignment) {shown ? shown.align.toFixed(3) : '--'}</span>
              {baseline && <span className="qk-meta-line">straight line {pct(baseline.linear)}, RBF {pct(baseline.rbf)}</span>}
              {run && <span className="qk-meta-line">exact kernel would give {pct(exact.testAcc)}</span>}
            </span>
          </div>
          <div className="qk-display">
            <DecisionPlane
              train={train} test={test} field={field}
              wrong={shown ? shown.wrong : new Set()}
              probe={probe} onPlane={handlePlane} trainable={trainable}
            />
            <span className="qrng-screen-hint" aria-live="polite">
              {probe
                ? <>Probed ({probe.x.toFixed(2)}, {probe.y.toFixed(2)}): the score Σ αᵢ k(x, xᵢ) is <strong>{probe.v.toFixed(3)}</strong>, so the model says <strong>class {probe.v >= 0 ? 'A' : 'B'}</strong>. Every training point votes. A point that is more alike to this one gets a bigger vote.</>
                : run
                  ? <>The shaded regions use the exact kernel. The score on the left uses the one measured from shots. So a point can sit well inside a region and still be counted wrong.</>
                  : <>Each region is where the model says class A or class B (the sign of Σ αᵢ k(x, xᵢ)). In the Data tab, pick a tool to add, erase or probe a point.</>}
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Shots per kernel entry <strong>{shots.toLocaleString()}</strong></span>
            <input type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots}
              aria-valuetext={`${shots.toLocaleString()} shots per kernel entry`}
              onChange={(e) => changeShots(Number(e.target.value))} aria-label="Shots per kernel entry" />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={estimate} disabled={!trainable}>
              <Dices size={16} /> Estimate the kernel
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setRun(null)}
              disabled={!run} aria-label="Clear the estimated run" title="Clear the estimated run">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
                <Wand2 size={13} /> {coach.cta.label}
              </button>
            )}
            {coach.jump && coach.jump !== stage && (
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'data' && <span className="qrng-rail-note">{points.length} points</span>}
              {st.id === 'map' && <span className="qrng-rail-note">{exact ? `alignment ${exact.align.toFixed(2)}` : 'no model'}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{cost.pairs.toLocaleString()} circuits</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'data' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The dataset</span>
                <span className="qrng-stage-note">Pick a tool, then click the chart above, or type a point below.</span>
              </header>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }} role="group" aria-label="Plane tool">
                <button type="button" aria-pressed={tool === 'a'} className={tool === 'a' ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => setTool('a')}><Plus size={13} aria-hidden="true" /> Add class A</button>
                <button type="button" aria-pressed={tool === 'b'} className={tool === 'b' ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => setTool('b')}><Minus size={13} aria-hidden="true" /> Add class B</button>
                <button type="button" aria-pressed={tool === 'erase'} className={tool === 'erase' ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => setTool('erase')}><Eraser size={13} aria-hidden="true" /> Erase</button>
                <button type="button" aria-pressed={tool === 'probe'} className={tool === 'probe' ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => setTool('probe')}><Crosshair size={13} aria-hidden="true" /> Probe</button>
              </div>
              {/* The keyboard path to the plane: the same tool, at typed coordinates. */}
              <form
                className="qrng-control-btns"
                style={{ flexWrap: 'wrap', marginTop: 'var(--space-xs)' }}
                aria-label="Use the tool at a point"
                onSubmit={(e) => {
                  e.preventDefault()
                  const x = Number(place.x), y = Number(place.y)
                  if (Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= TAU && y >= 0 && y <= TAU) handlePlane(x, y)
                }}
              >
                <label className="ftq-seed">x
                  <input type="number" min="0" max={TAU.toFixed(2)} step="0.01" value={place.x} onChange={(e) => setPlace((p) => ({ ...p, x: e.target.value }))} />
                </label>
                <label className="ftq-seed">y
                  <input type="number" min="0" max={TAU.toFixed(2)} step="0.01" value={place.y} onChange={(e) => setPlace((p) => ({ ...p, y: e.target.value }))} />
                </label>
                <button type="submit" className="qrng-btn-ghost qrng-btn-sm">
                  {tool === 'a' ? 'Place class A here' : tool === 'b' ? 'Place class B here' : tool === 'erase' ? 'Erase the nearest point' : 'Probe this point'}
                </button>
                <span className="qrng-stage-note">From 0 to 2π, the same axes as the chart.</span>
              </form>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap', marginTop: 'var(--space-xs)' }}>
                {Object.entries(DATASETS).map(([id, ds]) => (
                  <button key={id} type="button" aria-pressed={datasetName === id} className={datasetName === id ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => loadPreset(id)}>
                    <Shuffle size={13} /> {ds.label}
                  </button>
                ))}
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={fresh(() => { setPoints([]); setDatasetName('custom'); setProbe(null) })}>
                  <Trash2 size={13} /> Clear
                </button>
              </div>
              <div className="lab-sliders">
                <label className="qaoa-slider">
                  <span>Kept back for testing <strong>{pct(testFrac)}</strong></span>
                  <input type="range" min="0.1" max="0.5" step="0.1" value={testFrac} onChange={fresh((e) => setTestFrac(Number(e.target.value)))} aria-label="Held out for testing" aria-valuetext={`${pct(testFrac)} of points held out`} />
                </label>
                <label className="qaoa-slider">
                  <span>Smoothing λ (regularisation) <strong>{lambda.toFixed(3)}</strong></span>
                  <input type="range" min="0.001" max="0.2" step="0.001" value={lambda} onChange={fresh((e) => setLambda(Number(e.target.value)))} aria-label="Regularisation λ" aria-valuetext={`lambda ${lambda.toFixed(3)}`} />
                </label>
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th scope="row">Training points</th><td>{train.length}, {labels.filter((l) => l === 1).length} in class A</td></tr>
                  <tr><th scope="row">Points kept back for testing</th><td>{test.length}</td></tr>
                  <tr><th scope="row">A straight line scores</th><td>{baseline ? pct(baseline.linear) : '--'}</td></tr>
                  <tr><th scope="row">The classical RBF scores</th><td>{baseline ? pct(baseline.rbf) : '--'}</td></tr>
                </tbody>
              </table>
              <p className="qrng-alpha-note">
                The ad hoc set makes its labels with the quantum circuit itself. Each point is
                loaded into two qubits and one quantity is measured. Above +0.3 the point is
                class A, below -0.3 it is class B, and points in between are thrown away. This
                recipe comes from Havlíček and co-authors.
              </p>
              <p className="qrng-alpha-note">
                So the quantum kernel was always going to fit these labels. It shows that every
                part works. It is not evidence that quantum kernels beat classical ones on real
                data.
              </p>
            </section>
          )}

          {stage === 'map' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Loading a point, and the kernel it gives</span>
                <span className="qrng-stage-note">The feature map is the circuit that loads a point into qubits. Alignment predicts the score before you train.</span>
              </header>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
                {KERNEL_LIST.map((k) => (
                  <button key={k.id} type="button" aria-pressed={kernelId === k.id} className={kernelId === k.id ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => setKernel(k.id)}>
                    {k.label}
                  </button>
                ))}
              </div>
              <p className="qrng-alpha-note">{KERNEL_LIST.find((k) => k.id === kernelId).note}</p>
              {quantumDevice && (
                <>
                  <OverlapCircuit reps={reps} entangle={kernelId !== 'product'} />
                  <p className="qrng-alpha-note">
                    The circuit loads point x, then runs the loading of point y backwards, and
                    counts how often every qubit reads 0. If x and y are the same point the second
                    half undoes the first and the answer is always 00. The share of 00 results is
                    the kernel entry |⟨φ(x)|φ(y)⟩|². One circuit gives one entry.
                  </p>
                </>
              )}
              <div className="lab-sliders">
                {quantumDevice && (
                  <label className="qaoa-slider">
                    <span>Times the loading circuit repeats <strong>{reps}</strong></span>
                    <input type="range" min="1" max="4" step="1" value={reps} onChange={(e) => changeReps(Number(e.target.value))} aria-label="Feature-map repetitions" aria-valuetext={`${reps} ${reps === 1 ? 'repetition' : 'repetitions'}`} />
                  </label>
                )}
                {kernelId === 'rbf' && (
                  <label className="qaoa-slider">
                    <span>RBF width γ <strong>{gamma.toFixed(2)}</strong></span>
                    <input type="range" min="0.05" max="2" step="0.05" value={gamma} onChange={fresh((e) => setGamma(Number(e.target.value)))} aria-label="RBF width γ" aria-valuetext={`gamma ${gamma.toFixed(2)}`} />
                  </label>
                )}
              </div>
              {exact && (
                <div className="qk-charts">
                  <KernelMatrix K={exact.Ktr} labels={labels} title="Exact kernel matrix"
                    note="Each square is how alike two training points are. Two dark blocks on the diagonal mean the kernel can tell the classes apart." />
                  {run && <KernelMatrix K={run.Ktr} labels={labels} title={`Estimated from ${run.shots.toLocaleString()} shots`}
                    note="Shots blur the blocks. Noise pulls every square toward the middle value." />}
                </div>
              )}
              <table className="lab-facts">
                <tbody>
                  <tr><th scope="row">Fit to the labels (alignment)</th><td>{exact ? exact.align.toFixed(3) : '--'}</td></tr>
                  <tr><th scope="row">Right on unseen points</th><td>{exact ? pct(exact.testAcc) : '--'}</td></tr>
                  <tr><th scope="row">Entangling blocks per repetition</th><td>{kernelId === 'product' ? '0, so the kernel factorises into one-qubit parts' : '1, the only part an ordinary computer finds hard'}</td></tr>
                </tbody>
              </table>
              <p className="qrng-alpha-note">
                Alignment compares the kernel matrix with the perfect one, where two points
                score 1 if they share a class and −1 if not. It is 1 when the kernel already
                knows the labels and 0 when it sees nothing of them. As a formula it is y·K·y
                divided by N times the size of K. It needs no training, so it is the cheapest
                way to tell whether a feature map suits a dataset.
              </p>
              <p className="qrng-alpha-note">
                Without the entangling block the kernel is just one-qubit kernels multiplied
                together, which a laptop computes directly. Drop the block, watch the alignment,
                and be honest about the answer.
              </p>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What the kernel costs to measure</span>
                <span className="qrng-stage-note">Every pair of points needs its own circuit.</span>
              </header>
              <div className="lab-sliders">
                <label className="qaoa-slider">
                  <span>CX error rate <strong>{pct(device.eps2, 1)}</strong></span>
                  <input type="range" min="0" max="0.04" step="0.002" value={device.eps2} onChange={(e) => changeDevice({ eps2: Number(e.target.value) })} aria-label="CX error rate" aria-valuetext={`${pct(device.eps2, 1)} CX error`} />
                </label>
                <label className="qaoa-slider">
                  <span>Readout error <strong>{pct(device.readout, 1)}</strong></span>
                  <input type="range" min="0" max="0.08" step="0.005" value={device.readout} onChange={(e) => changeDevice({ readout: Number(e.target.value) })} aria-label="Readout error" aria-valuetext={`${pct(device.readout, 1)} readout error`} />
                </label>
              </div>
              <div className="qrng-control-btns">
                <button type="button" aria-pressed={mitigate} className={mitigate ? 'qrng-btn-primary qrng-btn-sm' : 'qrng-btn-ghost qrng-btn-sm'} onClick={() => changeMitigate(!mitigate)} disabled={!quantumDevice}>
                  <FlaskConical size={13} /> Undo the squashing
                </button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => changeDevice(IDEAL)} disabled={ideal}>
                  <RotateCcw size={13} /> Perfect device
                </button>
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th scope="row">Circuits for one kernel matrix</th><td>{cost.pairs.toLocaleString()} ({train.length} train and {test.length} test points)</td></tr>
                  <tr><th scope="row">Shots in total</th><td>{cost.totalShots.toLocaleString()}</td></tr>
                  <tr><th scope="row">CX gates per circuit</th><td>{cost.cx} as written, {cost.cx2} once the two in the middle cancel</td></tr>
                  <tr><th scope="row">Chance a circuit runs with no fault</th><td>{pct(cost.F, 1)}</td></tr>
                  <tr><th scope="row">A true entry of 0.9 is measured as</th><td>{quantumDevice ? noisyKernel(0.9, 2, { fidelity: cost.F, readout: device.readout }).toFixed(3) : 'not applicable'}</td></tr>
                  {run && <tr><th scope="row">Smallest eigenvalue of the measured matrix</th><td>{run.minEig.toFixed(4)}</td></tr>}
                  {run && <tr><th scope="row">Measured score against exact</th><td>{pct(run.testAcc)} against {pct(exact.testAcc)}</td></tr>}
                </tbody>
              </table>
              {run && (
                <p className={`qrng-attack-verdict is-${run.minEig < -0.02 ? 'broken' : 'safe'}`}>
                  {run.minEig < -0.02
                    ? `Estimating every entry from ${run.shots.toLocaleString()} shots left the matrix with an eigenvalue of ${run.minEig.toFixed(3)}. A true kernel matrix never has a negative one. So the training is now fitting a matrix that no circuit could have produced. The usual repair is to set the negative eigenvalues to zero.`
                    : `With ${run.shots.toLocaleString()} shots per entry the matrix is still close to a true kernel. Its smallest eigenvalue is ${run.minEig.toFixed(3)}.`}
                </p>
              )}
              <div className="qk-charts">
                <table className="lab-facts qk-conc">
                  <caption>Two random points, as the circuit gets more qubits: the average entry, how much entries differ, and the shots needed to tell two entries apart.</caption>
                  <thead>
                    <tr><th scope="col">Qubits</th><th scope="col">Average entry</th><th scope="col">Spread</th><th scope="col">Shots needed</th></tr>
                  </thead>
                  <tbody>
                    {conc.map((c) => (
                      <tr key={c.n}><td>{c.n}</td><td>{c.mean.toFixed(4)}</td><td>{c.sd.toFixed(4)}</td><td>{c.shotsNeeded.toLocaleString()}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="qrng-alpha-note">
                <Cpu size={13} style={{ verticalAlign: '-2px' }} /> Two things limit this method, and
                only one of them is a hardware problem. The first is noise. It squashes every
                entry toward 0.25, which is how often two random bits both read 0. More shots
                cannot remove that. But the squashing follows a straight-line rule, so it can be
                undone once the error rates of the device are known.
              </p>
              <p className="qrng-alpha-note">
                The second is worse, and it is called concentration. With n qubits, two unrelated
                points give an entry of about 1/2ⁿ, and the entries differ from each other by
                about as little. So the shots needed to tell two entries apart grow roughly as
                4ⁿ. This happens on a perfect device too. It is why nobody runs a quantum kernel
                on a large circuit by measuring every pair.
              </p>
              {log.length > 0 && (
                <div className="qk-log">
                  <div className="qk-log-row qk-log-head">
                    <span>Data</span><span>Kernel</span><span>Shots</span><span>Device</span><span>Exact</span><span>Measured</span>
                  </div>
                  {log.map((e) => (
                    <div className="qk-log-row" key={e.id}>
                      <span>{e.dataset}</span><span>{e.kernel}</span><span>{e.shots.toLocaleString()}</span>
                      <span>{e.device}</span><span>{pct(e.exact)}</span>
                      <span className={e.sampled >= 0.85 ? 'qk-log-good' : undefined}>{pct(e.sampled)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count"><Grid3x3 size={12} style={{ verticalAlign: '-2px' }} /> {stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
