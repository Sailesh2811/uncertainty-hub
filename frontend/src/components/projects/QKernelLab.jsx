import { useMemo, useState } from 'react'
import {
  Sparkles, Atom, Minus, Plus, Eraser, Crosshair, Shuffle,
  FlaskConical, Trash2, Cpu,
} from 'lucide-react'

// Interactive quantum-kernel SVM workbench.
//
// The student PERFORMS the project: they build their own dataset (click to add
// points of either class, erase, or load a preset pattern), choose the kernel
// (classical linear vs a real 2-qubit ZZ quantum feature map with adjustable
// reps), set the regularization and train/test split, then RUN experiments and
// collect multiple results in a log to compare.
//
// Every number is computed live in the browser from an exact 2-qubit
// statevector simulation of the ZZ feature map:
//   |phi(x)> =  [ (H⊗H) · U_enc(x) ]^reps |00>
//   U_enc(x): RZ(2 x0) on q0, RZ(2 x1) on q1, then CX·RZ(2(pi-x0)(pi-x1))·CX.
// The quantum kernel is the squared overlap k(x,y) = |<phi(x)|phi(y)>|^2.
// We train a closed-form least-squares SVM ((K + lambda I) alpha = y) and
// classify the plane by the sign of sum_i alpha_i k(x, x_i).

const TAU = 2 * Math.PI
const MAX_POINTS = 44
const GRID = 22 // decision-region resolution

// --- exact 2-qubit statevector feature map ----------------------------------
// amplitude index: bit for q0 = (idx>>1)&1, q1 = idx&1.
function applyH(re, im, q) {
  const mask = q === 0 ? 2 : 1
  const inv = 1 / Math.SQRT2
  for (let idx = 0; idx < 4; idx++) {
    if (idx & mask) continue
    const p = idx | mask
    const ar = re[idx], ai = im[idx], br = re[p], bi = im[p]
    re[idx] = (ar + br) * inv; im[idx] = (ai + bi) * inv
    re[p] = (ar - br) * inv; im[p] = (ai - bi) * inv
  }
}
function applyRZ(re, im, q, theta) {
  const mask = q === 0 ? 2 : 1
  for (let idx = 0; idx < 4; idx++) {
    const ph = idx & mask ? theta / 2 : -theta / 2
    const c = Math.cos(ph), s = Math.sin(ph)
    const r = re[idx], i = im[idx]
    re[idx] = r * c - i * s
    im[idx] = r * s + i * c
  }
}
function applyCX(re, im, ctrl, tgt) {
  const cmask = ctrl === 0 ? 2 : 1
  const tmask = tgt === 0 ? 2 : 1
  for (let idx = 0; idx < 4; idx++) {
    if (!(idx & cmask)) continue
    const p = idx ^ tmask
    if (idx < p) {
      const tr = re[idx], ti = im[idx]
      re[idx] = re[p]; im[idx] = im[p]
      re[p] = tr; im[p] = ti
    }
  }
}
function featureState(x0, x1, reps) {
  const re = [1, 0, 0, 0]
  const im = [0, 0, 0, 0]
  for (let r = 0; r < reps; r++) {
    applyH(re, im, 0); applyH(re, im, 1)
    applyRZ(re, im, 0, 2 * x0)
    applyRZ(re, im, 1, 2 * x1)
    applyCX(re, im, 0, 1)
    applyRZ(re, im, 1, 2 * (Math.PI - x0) * (Math.PI - x1))
    applyCX(re, im, 0, 1)
  }
  return { re, im }
}
function overlap(A, B) {
  let r = 0, i = 0
  for (let k = 0; k < 4; k++) {
    r += A.re[k] * B.re[k] + A.im[k] * B.im[k]
    i += A.re[k] * B.im[k] - A.im[k] * B.re[k]
  }
  return r * r + i * i
}
// Centered linear kernel (cannot solve XOR).
function linearKernel(ax, ay, bx, by) {
  const p = Math.PI
  return ((ax - p) * (bx - p) + (ay - p) * (by - p)) / (p * p) + 1
}

// --- closed-form least-squares SVM ------------------------------------------
function solve(M, b) {
  const n = b.length
  const A = M.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    if (p !== c) { const t = A[c]; A[c] = A[p]; A[p] = t }
    const piv = A[c][c] || 1e-12
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = A[r][c] / piv
      if (f === 0) continue
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]
    }
  }
  return A.map((row, i) => row[n] / (A[i][i] || 1e-12))
}

// --- preset datasets (deterministic) ----------------------------------------
function seeded(seed) {
  let s = seed
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
}
// parity expectation <phi(x)| Z⊗Z |phi(x)> from the reps-2 feature state
function zzExpectation(x, y) {
  const st = featureState(x, y, 2)
  let v = 0
  for (let k = 0; k < 4; k++) {
    const z0 = (k >> 1) & 1
    const z1 = k & 1
    const p = st.re[k] ** 2 + st.im[k] ** 2
    v += p * (1 - 2 * z0) * (1 - 2 * z1)
  }
  return v
}

const PRESETS = {
  'Ad hoc ⚛': () => {
    // Havlicek "ad hoc" data: labels from the ZZ parity of the feature state,
    // so the quantum kernel separates it by construction (linear cannot).
    const rnd = seeded(123)
    const pos = []
    const neg = []
    let tries = 0
    while ((pos.length < 11 || neg.length < 11) && tries < 9000) {
      const x = rnd() * TAU
      const y = rnd() * TAU
      const v = zzExpectation(x, y)
      if (v > 0.3 && pos.length < 11) pos.push({ x, y, label: 1 })
      else if (v < -0.3 && neg.length < 11) neg.push({ x, y, label: -1 })
      tries++
    }
    return [...pos, ...neg]
  },
  Rings: () => {
    const rnd = seeded(7)
    const pts = []
    for (let i = 0; i < 22; i++) {
      const a = rnd() * TAU
      const inner = i % 2 === 0
      const r = (inner ? 0.55 : 1.5) + (rnd() - 0.5) * 0.35
      pts.push({
        x: Math.PI + r * Math.cos(a),
        y: Math.PI + r * Math.sin(a),
        label: inner ? 1 : -1,
      })
    }
    return pts.map((p) => ({ x: clampC(p.x), y: clampC(p.y), label: p.label }))
  },
  Blobs: () => {
    const rnd = seeded(99)
    const pts = []
    for (let i = 0; i < 20; i++) {
      const left = i % 2 === 0
      const cx = left ? Math.PI - 1.4 : Math.PI + 1.4
      pts.push({
        x: clampC(cx + (rnd() - 0.5) * 1.4),
        y: clampC(Math.PI + (rnd() - 0.5) * 3.2),
        label: left ? 1 : -1,
      })
    }
    return pts
  },
}
const clampC = (v) => Math.max(0.15, Math.min(TAU - 0.15, v))

// --- main component ----------------------------------------------------------
export default function QKernelLab() {
  const [points, setPoints] = useState(PRESETS['Ad hoc ⚛'])
  const [datasetName, setDatasetName] = useState('Ad hoc ⚛')
  const [tool, setTool] = useState('p1') // p1 | m1 | erase | probe
  const [kind, setKind] = useState('quantum') // quantum | linear
  const [reps, setReps] = useState(2)
  const [lambda, setLambda] = useState(0.01)
  const [testFrac, setTestFrac] = useState(0.3)
  const [probe, setProbe] = useState(null)
  const [log, setLog] = useState([])

  // train/test split (stable as points are appended: every k-th point is test).
  const { train, test } = useMemo(() => {
    const cycle = testFrac <= 0 ? Infinity : Math.max(2, Math.round(1 / testFrac))
    const tr = [], te = []
    points.forEach((p, i) => ((i % cycle === cycle - 1 ? te : tr).push(p)))
    return { train: tr, test: te }
  }, [points, testFrac])

  // cache quantum feature states for the training points.
  const trainStates = useMemo(
    () => (kind === 'quantum' ? train.map((p) => featureState(p.x, p.y, reps)) : null),
    [train, reps, kind],
  )

  const kBetween = useMemo(() => {
    if (kind === 'quantum') return (i, j) => overlap(trainStates[i], trainStates[j])
    return (i, j) => linearKernel(train[i].x, train[i].y, train[j].x, train[j].y)
  }, [kind, trainStates, train])

  const classes = new Set(train.map((p) => p.label))
  const trainable = train.length >= 2 && classes.size === 2

  // train the SVM.
  const alpha = useMemo(() => {
    if (!trainable) return null
    const n = train.length
    const K = []
    for (let i = 0; i < n; i++) {
      const row = new Array(n)
      for (let j = 0; j < n; j++) row[j] = kBetween(i, j)
      K.push(row)
    }
    for (let i = 0; i < n; i++) K[i][i] += lambda
    return solve(K, train.map((p) => p.label))
  }, [trainable, train, kBetween, lambda])

  // decision value at an arbitrary point.
  const decideAt = useMemo(() => {
    if (!alpha) return null
    if (kind === 'quantum') {
      return (x, y) => {
        const st = featureState(x, y, reps)
        let s = 0
        for (let i = 0; i < train.length; i++) s += alpha[i] * overlap(st, trainStates[i])
        return s
      }
    }
    return (x, y) => {
      let s = 0
      for (let i = 0; i < train.length; i++) s += alpha[i] * linearKernel(x, y, train[i].x, train[i].y)
      return s
    }
  }, [alpha, kind, reps, train, trainStates])

  const acc = (set) => {
    if (!decideAt || set.length === 0) return null
    let ok = 0
    for (const p of set) if (Math.sign(decideAt(p.x, p.y)) === p.label) ok++
    return ok / set.length
  }
  const trainAcc = acc(train)
  const testAcc = acc(test)

  // decision field.
  const field = useMemo(() => {
    if (!decideAt) return []
    const cells = []
    for (let gy = 0; gy < GRID; gy++) {
      for (let gx = 0; gx < GRID; gx++) {
        const x = ((gx + 0.5) / GRID) * TAU
        const y = ((gy + 0.5) / GRID) * TAU
        cells.push({ gx, gy, v: decideAt(x, y) })
      }
    }
    return cells
  }, [decideAt])

  // --- plane interactions ----
  function handlePlane(x, y) {
    if (tool === 'probe') {
      setProbe({ x, y, v: decideAt ? decideAt(x, y) : 0 })
      return
    }
    if (tool === 'erase') {
      let best = -1, bestD = 0.4 * 0.4
      points.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2
        if (d < bestD) { bestD = d; best = i }
      })
      if (best >= 0) setPoints(points.filter((_, i) => i !== best))
      setDatasetName('custom')
      return
    }
    if (points.length >= MAX_POINTS) return
    setPoints([...points, { x, y, label: tool === 'p1' ? 1 : -1 }])
    setDatasetName('custom')
  }

  function loadPreset(name) {
    setPoints(PRESETS[name]())
    setDatasetName(name)
    setProbe(null)
  }

  function runExperiment() {
    setLog([
      {
        id: Date.now(),
        dataset: datasetName,
        kernel: kind === 'quantum' ? `Quantum ×${reps}` : 'Linear',
        n: train.length + test.length,
        lambda,
        trainAcc,
        testAcc,
      },
      ...log,
    ].slice(0, 8))
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Build a dataset, pick a kernel, and run the support vector machine yourself. The{' '}
        <strong>quantum kernel</strong> <em>k(x, y) = |⟨φ(x)|φ(y)⟩|²</em> comes from a real 2-qubit ZZ
        feature map; the <strong>linear kernel</strong> is the straight-line baseline. Place points,{' '}
        <strong>probe</strong> the classifier, then <strong>run experiments</strong> and collect
        results to compare.
      </p>

      {/* Toolbar: what a click does */}
      <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
        <button type="button" className={tool === 'p1' ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => setTool('p1')}>
          <Plus size={14} /> Add class A
        </button>
        <button type="button" className={tool === 'm1' ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => setTool('m1')}>
          <Minus size={14} /> Add class B
        </button>
        <button type="button" className={tool === 'erase' ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => setTool('erase')}>
          <Eraser size={14} /> Erase
        </button>
        <button type="button" className={tool === 'probe' ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => setTool('probe')}>
          <Crosshair size={14} /> Probe
        </button>
        <span className="pw-tag-chip" style={{ marginLeft: 'auto' }}>{points.length} points</span>
      </div>

      {/* Presets */}
      <div className="qrng-control-btns" style={{ marginTop: 'var(--space-xs)', flexWrap: 'wrap' }}>
        {Object.keys(PRESETS).map((name) => (
          <button
            key={name}
            type="button"
            className={datasetName === name ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
            onClick={() => loadPreset(name)}
          >
            <Shuffle size={13} /> {name}
          </button>
        ))}
        <button type="button" className="qrng-btn-ghost" onClick={() => { setPoints([]); setDatasetName('custom'); setProbe(null) }}>
          <Trash2 size={13} /> Clear points
        </button>
      </div>

      {/* Kernel switch */}
      <div className="qrng-control-btns" style={{ marginTop: 'var(--space-xs)' }}>
        <button type="button" className={kind === 'quantum' ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => setKind('quantum')}>
          <Atom size={15} /> Quantum kernel
        </button>
        <button type="button" className={kind === 'linear' ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => setKind('linear')}>
          <Minus size={15} /> Linear kernel
        </button>
      </div>

      {/* Scoreboard */}
      <div className="qaoa-scoreboard">
        <div className={`qaoa-stat${testAcc != null && testAcc >= 0.85 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Test accuracy</span>
          <span className="qaoa-stat-value">{testAcc == null ? '—' : `${(testAcc * 100).toFixed(0)}%`}</span>
          <span className="qaoa-stat-sub">held-out · {test.length} points</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Train accuracy</span>
          <span className="qaoa-stat-value">{trainAcc == null ? '—' : `${(trainAcc * 100).toFixed(0)}%`}</span>
          <span className="qaoa-stat-sub">{train.length} points</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Kernel</span>
          <span className="qaoa-stat-value">{kind === 'quantum' ? `ZZ ×${reps}` : 'Linear'}</span>
          <span className="qaoa-stat-sub">{kind === 'quantum' ? '2-qubit feature map' : 'straight line'}</span>
        </div>
      </div>

      {/* Plane + kernel matrix */}
      <div className="vqe-charts">
        <DecisionPlane
          train={train}
          test={test}
          field={field}
          kind={kind}
          probe={probe}
          onPlane={handlePlane}
          trainable={trainable}
        />
        <KernelMatrix train={train} kBetween={kBetween} trainable={trainable} />
      </div>

      {/* Sliders */}
      <div className="qrng-register">
        <div className="qaoa-layer">
          {kind === 'quantum' && (
            <label className="qaoa-slider">
              <span>Feature-map reps <strong>{reps}</strong></span>
              <input type="range" min="1" max="3" step="1" value={reps} onChange={(e) => setReps(Number(e.target.value))} />
            </label>
          )}
          <label className="qaoa-slider">
            <span>Regularization λ <strong>{lambda.toFixed(3)}</strong></span>
            <input type="range" min="0.001" max="0.5" step="0.001" value={lambda} onChange={(e) => setLambda(Number(e.target.value))} />
          </label>
          <label className="qaoa-slider">
            <span>Test split <strong>{(testFrac * 100).toFixed(0)}%</strong></span>
            <input type="range" min="0" max="0.5" step="0.1" value={testFrac} onChange={(e) => setTestFrac(Number(e.target.value))} />
          </label>
        </div>
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={runExperiment} disabled={!trainable}>
            <FlaskConical size={15} /> Run experiment &amp; log
          </button>
          {log.length > 0 && (
            <button type="button" className="qrng-btn-ghost" onClick={() => setLog([])}>
              <Trash2 size={13} /> Clear log
            </button>
          )}
        </div>
      </div>

      {/* Probe readout */}
      {probe && (
        <p className="qrng-empty" style={{ marginTop: 'var(--space-xs)' }}>
          <Crosshair size={13} style={{ verticalAlign: '-1px' }} /> Probed ({probe.x.toFixed(2)},{' '}
          {probe.y.toFixed(2)}): decision score <strong>{probe.v.toFixed(3)}</strong> →{' '}
          <strong>{probe.v >= 0 ? 'class A' : 'class B'}</strong>. The score is{' '}
          <em>Σ αᵢ k(x, xᵢ)</em> — the kernel-weighted vote of every training point.
        </p>
      )}

      {/* Experiment log */}
      {log.length > 0 && (
        <div className="qrng-register" style={{ marginTop: 'var(--space-sm)' }}>
          <div className="qrng-register-head">
            <span className="qrng-register-title"><FlaskConical size={13} style={{ verticalAlign: '-2px' }} /> Experiment log</span>
            <span className="vqe-bond-readout">{log.length} run{log.length > 1 ? 's' : ''}</span>
          </div>
          <div className="qk-log">
            <div className="qk-log-row qk-log-head">
              <span>Dataset</span><span>Kernel</span><span>Points</span><span>λ</span><span>Train</span><span>Test</span>
            </div>
            {log.map((e) => (
              <div className="qk-log-row" key={e.id}>
                <span>{e.dataset}</span>
                <span>{e.kernel}</span>
                <span>{e.n}</span>
                <span>{e.lambda.toFixed(3)}</span>
                <span>{e.trainAcc == null ? '—' : `${(e.trainAcc * 100).toFixed(0)}%`}</span>
                <span className={e.testAcc != null && e.testAcc >= 0.85 ? 'qk-log-good' : undefined}>
                  {e.testAcc == null ? '—' : `${(e.testAcc * 100).toFixed(0)}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="qrng-empty">
        <Sparkles size={13} style={{ verticalAlign: '-1px' }} /> Try this: on the{' '}
        <strong>Ad hoc ⚛</strong> data (labels engineered from the feature map&apos;s own parity), run
        the <strong>linear</strong> kernel (stuck near 50%), then switch to the{' '}
        <strong>quantum</strong> kernel and run again — it should jump to ~100%. Compare the two rows in
        the log. The quantum kernel only wins when the data matches its structure, so on hand-drawn or{' '}
        <strong>Blobs</strong> data the gap may shrink — that honesty is the real lesson of quantum ML.
      </p>
    </div>
  )
}

// --- the decision plane ------------------------------------------------------
function DecisionPlane({ train, test, field, kind, probe, onPlane, trainable }) {
  const W = 300, H = 300, pad = 6
  const span = W - 2 * pad
  const cell = span / GRID
  const px = (x) => pad + (x / TAU) * span
  const py = (y) => H - pad - (y / TAU) * span

  const fill = (v) => {
    const t = Math.max(-1, Math.min(1, v))
    if (t >= 0) return `rgba(99, 102, 241, ${0.10 + 0.34 * t})`
    return `rgba(244, 114, 122, ${0.10 + 0.34 * -t})`
  }

  function onClick(ev) {
    const rect = ev.currentTarget.getBoundingClientRect()
    const sx = ((ev.clientX - rect.left) / rect.width) * W
    const sy = ((ev.clientY - rect.top) / rect.height) * H
    const x = ((sx - pad) / span) * TAU
    const y = ((H - pad - sy) / span) * TAU
    if (x < 0 || x > TAU || y < 0 || y > TAU) return
    onPlane(x, y)
  }

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">
        Decision regions · {kind === 'quantum' ? 'quantum kernel' : 'linear kernel'} · click to edit
      </span>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Classifier decision regions; click to add or probe points"
        style={{ cursor: 'crosshair' }}
        onClick={onClick}
      >
        {trainable
          ? field.map((c) => (
              <rect
                key={`${c.gx}-${c.gy}`}
                x={pad + c.gx * cell}
                y={H - pad - (c.gy + 1) * cell}
                width={cell + 0.5}
                height={cell + 0.5}
                fill={fill(c.v)}
              />
            ))
          : <rect x={pad} y={pad} width={span} height={span} fill="rgba(148,163,184,0.08)" />}

        <line x1={px(Math.PI)} y1={pad} x2={px(Math.PI)} y2={H - pad} className="vqe-marker-line" />
        <line x1={pad} y1={py(Math.PI)} x2={W - pad} y2={py(Math.PI)} className="vqe-marker-line" />

        {/* test points drawn as hollow rings, train as filled dots */}
        {test.map((d, i) => (
          <rect
            key={`t${i}`}
            x={px(d.x) - 4}
            y={py(d.y) - 4}
            width={8}
            height={8}
            fill="none"
            stroke={d.label === 1 ? '#6366f1' : '#f4727a'}
            strokeWidth="2"
          />
        ))}
        {train.map((d, i) => (
          <circle key={i} cx={px(d.x)} cy={py(d.y)} r={5} fill={d.label === 1 ? '#6366f1' : '#f4727a'} stroke="#fff" strokeWidth="1.4" />
        ))}

        {probe && (
          <g>
            <line x1={px(probe.x) - 8} y1={py(probe.y)} x2={px(probe.x) + 8} y2={py(probe.y)} stroke="#F472B6" strokeWidth="2" />
            <line x1={px(probe.x)} y1={py(probe.y) - 8} x2={px(probe.x)} y2={py(probe.y) + 8} stroke="#F472B6" strokeWidth="2" />
          </g>
        )}

        {!trainable && (
          <text x={W / 2} y={H / 2} textAnchor="middle" className="vqe-axis">
            add both classes (A and B) to train
          </text>
        )}
        <text x={pad + 2} y={H - pad - 4} className="vqe-axis">0</text>
        <text x={px(Math.PI)} y={H - pad - 4} className="vqe-axis" textAnchor="middle">π</text>
        <text x={W - pad} y={H - pad - 4} className="vqe-axis" textAnchor="end">2π</text>
      </svg>
    </div>
  )
}

// --- kernel matrix heatmap ---------------------------------------------------
function KernelMatrix({ train, kBetween, trainable }) {
  const order = useMemo(
    () => train.map((d, i) => ({ i, label: d.label })).sort((a, b) => b.label - a.label).map((o) => o.i),
    [train],
  )
  const n = order.length
  const W = 300, H = 300, pad = 6
  const cell = (W - 2 * pad) / Math.max(1, n)

  const ramp = (t) => {
    const stops = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]]
    const x = Math.max(0, Math.min(1, t)) * (stops.length - 1)
    const i = Math.floor(x), f = x - i
    const c0 = stops[i], c1 = stops[Math.min(stops.length - 1, i + 1)]
    return `rgb(${Math.round(c0[0] + f * (c1[0] - c0[0]))}, ${Math.round(c0[1] + f * (c1[1] - c0[1]))}, ${Math.round(c0[2] + f * (c1[2] - c0[2]))})`
  }

  const cells = []
  if (trainable && n > 0) {
    let vmin = Infinity, vmax = -Infinity
    const vals = []
    for (let a = 0; a < n; a++) {
      vals.push([])
      for (let b = 0; b < n; b++) {
        const v = kBetween(order[a], order[b])
        vals[a].push(v)
        if (v < vmin) vmin = v
        if (v > vmax) vmax = v
      }
    }
    const range = vmax - vmin || 1
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) cells.push({ a, b, c: ramp((vals[a][b] - vmin) / range) })
  }

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Kernel matrix (rows grouped by class)</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kernel matrix heatmap">
        {trainable
          ? cells.map((c) => (
              <rect key={`${c.a}-${c.b}`} x={pad + c.b * cell} y={pad + c.a * cell} width={cell + 0.5} height={cell + 0.5} fill={c.c} />
            ))
          : <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} fill="rgba(148,163,184,0.08)" />}
      </svg>
      <span className="vqe-axis" style={{ display: 'block', marginTop: '4px', opacity: 0.7 }}>
        <Cpu size={11} style={{ verticalAlign: '-1px' }} /> bright blocks on the diagonal = high
        same-class overlap (good separation)
      </span>
    </div>
  )
}
