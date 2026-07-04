import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, RotateCcw, Wand2, Activity, TrendingDown, Sparkles, Layers } from 'lucide-react'

// Interactive barren-plateau lab.
//
// Everything here is REAL: a tiny state-vector simulator builds random
// hardware-efficient ansätze in the browser, and the gradient of the cost with
// respect to one parameter is computed EXACTLY with the parameter-shift rule
//   dC/dθ = ½ [ C(θ + π/2) − C(θ − π/2) ].
// Sampling many random circuits and taking the variance of that gradient
// reproduces the McClean et al. result: for a GLOBAL cost the gradient variance
// vanishes exponentially with the number of qubits — the landscape flattens into
// a "barren plateau" — while a LOCAL cost on a shallow circuit stays trainable.
//
// Two mitigations are live:
//   * switch the observable from global (Z⊗Z⊗…⊗Z) to local (Z on one qubit);
//   * switch initialisation from a random 2-design to small-angle
//     "identity-block" init that keeps the circuit near identity.

const popcount = (x) => {
  let c = 0
  while (x) { x &= x - 1; c++ }
  return c
}

// --- state-vector primitives ------------------------------------------------

// single-qubit rotation about axis (0=X,1=Y,2=Z) by `angle`
function applyRot(re, im, q, axis, angle) {
  const N = re.length
  const mask = 1 << q
  const c = Math.cos(angle / 2)
  const s = Math.sin(angle / 2)
  for (let i = 0; i < N; i++) {
    if (i & mask) continue
    const j = i | mask
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    if (axis === 1) { // RY  [[c,-s],[s,c]]
      re[i] = c * ar - s * br; im[i] = c * ai - s * bi
      re[j] = s * ar + c * br; im[j] = s * ai + c * bi
    } else if (axis === 0) { // RX  [[c,-i s],[-i s,c]]
      re[i] = c * ar + s * bi; im[i] = c * ai - s * br
      re[j] = c * br + s * ai; im[j] = c * bi - s * ar
    } else { // RZ  diag(e^{-iθ/2}, e^{+iθ/2})
      re[i] = ar * c + ai * s; im[i] = ai * c - ar * s
      re[j] = br * c - bi * s; im[j] = bi * c + br * s
    }
  }
}

function applyCZ(re, im, a, b) {
  const ma = 1 << a, mb = 1 << b
  for (let i = 0; i < re.length; i++) {
    if ((i & ma) && (i & mb)) { re[i] = -re[i]; im[i] = -im[i] }
  }
}

// build |0…0>, apply an initial RY(π/4) spread + `layers`, return <cost>.
// The target parameter (layer 0, qubit 0) is shifted by `shift` for param-shift.
function evalCost(n, layers, costType, shift) {
  const N = 1 << n
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  re[0] = 1
  for (let q = 0; q < n; q++) applyRot(re, im, q, 1, Math.PI / 4)
  for (let l = 0; l < layers.length; l++) {
    const lay = layers[l]
    for (let q = 0; q < n; q++) {
      let ang = lay.angles[q]
      if (l === 0 && q === 0) ang += shift
      applyRot(re, im, q, lay.axes[q], ang)
    }
    for (let q = 0; q < n - 1; q++) applyCZ(re, im, q, q + 1)
  }
  const maskS = costType === 'global' ? N - 1 : 1 // Z on all qubits, or Z on qubit 0
  let E = 0
  for (let i = 0; i < N; i++) {
    const sign = popcount(i & maskS) & 1 ? -1 : 1
    E += sign * (re[i] * re[i] + im[i] * im[i])
  }
  return E
}

// Box–Muller normal
function randn() {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function makeSample(n, depth, initType) {
  const layers = []
  for (let l = 0; l < depth; l++) {
    const axes = new Int8Array(n)
    const angles = new Float64Array(n)
    for (let q = 0; q < n; q++) {
      axes[q] = Math.floor(Math.random() * 3)
      // identity-block init keeps every angle tiny → circuit starts near identity
      angles[q] = initType === 'identity' ? randn() * 0.1 : Math.random() * 2 * Math.PI
    }
    layers.push({ axes, angles })
  }
  return layers
}

const SHIFT = Math.PI / 2
const N_MIN = 2
const N_MAX = 8
const SWEEP_SAMPLES = 90

// variance of dC/dθ over `samples` random circuits at n qubits
function gradientStats(n, depth, costType, initType, samples, keepGrads) {
  let sum = 0, sumSq = 0
  const grads = keepGrads ? [] : null
  for (let s = 0; s < samples; s++) {
    const layers = makeSample(n, depth, initType)
    const g = 0.5 * (evalCost(n, layers, costType, SHIFT) - evalCost(n, layers, costType, -SHIFT))
    sum += g
    sumSq += g * g
    if (grads) grads.push(g)
  }
  const mean = sum / samples
  const variance = Math.max(1e-9, sumSq / samples - mean * mean)
  return { n, mean, variance, grads }
}

function computeStudy({ nQubits, depth, costType, initType }) {
  const sweep = []
  let hist = null
  for (let n = N_MIN; n <= N_MAX; n++) {
    const keep = n === nQubits
    const st = gradientStats(n, depth, costType, initType, SWEEP_SAMPLES, keep)
    sweep.push({ n: st.n, variance: st.variance, mean: st.mean })
    if (keep) hist = st.grads
  }
  const cur = sweep.find((p) => p.n === nQubits)
  const base = sweep[0].variance
  return { sweep, hist, current: cur, decay: cur.variance / base }
}

// --- component --------------------------------------------------------------

const STAGE_LABEL = {
  sampling: 'Sampling random circuits',
  shift: 'Applying parameter-shift',
  variance: 'Measuring gradient variance',
  done: 'Done',
}

export default function BarrenPlateauLab() {
  const [nQubits, setNQubits] = useState(6)
  const [depth, setDepth] = useState(20)
  const [costType, setCostType] = useState('global') // global | local
  const [initType, setInitType] = useState('random') // random | identity
  const [stage, setStage] = useState('idle')
  const [study, setStudy] = useState(null)
  const timers = useRef([])

  function clearTimers() {
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []
  }
  useEffect(() => () => clearTimers(), [])

  function reset() {
    clearTimers()
    setStage('idle')
    setStudy(null)
  }

  function run() {
    clearTimers()
    const push = (fn, ms) => timers.current.push(setTimeout(fn, ms))
    setStage('sampling')
    push(() => setStage('shift'), 500)
    push(() => setStage('variance'), 1050)
    push(() => {
      setStudy(computeStudy({ nQubits, depth, costType, initType }))
      setStage('done')
    }, 1650)
  }

  const busy = stage !== 'idle' && stage !== 'done'

  // verdict: is the current setting trainable?
  const verdict = useMemo(() => {
    if (!study) return null
    const v = study.current.variance
    const trainable = v > 1e-3
    return { trainable, variance: v }
  }, [study])

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A <strong>barren plateau</strong> is a cost landscape so flat that gradients are
        exponentially small almost everywhere — so a classical optimizer has nothing to follow. This
        lab builds <strong>random parameterized circuits</strong> in your browser and computes the
        gradient of the cost with the exact <em>parameter-shift rule</em>, then takes its{' '}
        <strong>variance</strong> over many random circuits. Watch{' '}
        <em>Var(∂C/∂θ)</em> collapse as you add qubits for a <strong>global</strong> cost — and see
        it survive when you switch to a <strong>local</strong> cost or <strong>identity-block</strong>{' '}
        initialisation.
      </p>

      {/* cost + init toggles */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Activity size={13} style={{ verticalAlign: '-2px' }} /> Cost observable
          </span>
          <span className="vqe-bond-readout">what you measure sets the landscape</span>
        </div>
        <div className="bell-gate-row">
          <button
            type="button"
            className={`bell-toggle${costType === 'global' ? ' is-on' : ''}`}
            onClick={() => { reset(); setCostType('global') }}
          >
            <span className="bell-toggle-label">Global cost</span>
            <span className="bell-toggle-sub">Z₀Z₁…Z₍ₙ₋₁₎ — barren</span>
          </button>
          <button
            type="button"
            className={`bell-toggle${costType === 'local' ? ' is-on' : ''}`}
            onClick={() => { reset(); setCostType('local') }}
          >
            <span className="bell-toggle-label">Local cost</span>
            <span className="bell-toggle-sub">Z₀ only — trainable if shallow</span>
          </button>
        </div>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Layers size={13} style={{ verticalAlign: '-2px' }} /> Initialisation
          </span>
          <span className="vqe-bond-readout">how the parameters start</span>
        </div>
        <div className="bell-gate-row">
          <button
            type="button"
            className={`bell-toggle${initType === 'random' ? ' is-on' : ''}`}
            onClick={() => { reset(); setInitType('random') }}
          >
            <span className="bell-toggle-label">Random (2-design)</span>
            <span className="bell-toggle-sub">angles ∈ [0, 2π)</span>
          </button>
          <button
            type="button"
            className={`bell-toggle${initType === 'identity' ? ' is-on' : ''}`}
            onClick={() => { reset(); setInitType('identity') }}
          >
            <span className="bell-toggle-label">Identity-block</span>
            <span className="bell-toggle-sub">small angles, θ ≈ 0</span>
          </button>
        </div>
      </div>

      {/* qubit + depth sliders */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Ansatz size</span>
          <span className="vqe-bond-readout">{nQubits} qubits · depth {depth} · linear CZ entangler</span>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>qubits n <strong>{nQubits}</strong></span>
            <input type="range" min={N_MIN} max={N_MAX} step="1" value={nQubits}
              onChange={(e) => { reset(); setNQubits(Number(e.target.value)) }} />
          </label>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>circuit depth L <strong>{depth}</strong></span>
            <input type="range" min="1" max="30" step="1" value={depth}
              onChange={(e) => { reset(); setDepth(Number(e.target.value)) }} />
          </label>
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={run} disabled={busy}>
            {busy
              ? <><Play size={16} className="animate-spin" /> {STAGE_LABEL[stage]}…</>
              : <><Wand2 size={16} /> Sample gradients</>}
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {study && (
        <>
          {/* scoreboard */}
          <div className="qaoa-scoreboard">
            <div className={`qaoa-stat${verdict.trainable ? ' is-good' : ''}`}>
              <span className="qaoa-stat-label">Var(∂C/∂θ) at n={nQubits}</span>
              <span className="qaoa-stat-value">{fmtSci(study.current.variance)}</span>
              <span className="qaoa-stat-sub">over {SWEEP_SAMPLES} circuits</span>
            </div>
            <div className="qaoa-stat">
              <span className="qaoa-stat-label">Mean ∂C/∂θ</span>
              <span className="qaoa-stat-value">{study.current.mean.toFixed(4)}</span>
              <span className="qaoa-stat-sub">≈ 0 (symmetric)</span>
            </div>
            <div className="qaoa-stat">
              <span className="qaoa-stat-label">Decay vs n=2</span>
              <span className="qaoa-stat-value">{fmtSci(study.decay)}×</span>
              <span className="qaoa-stat-sub">variance ratio</span>
            </div>
            <div className={`qaoa-stat${verdict.trainable ? ' is-good' : ''}`}>
              <span className="qaoa-stat-label">Verdict</span>
              <span className="qaoa-stat-value">{verdict.trainable ? 'Trainable' : 'Barren'}</span>
              <span className="qaoa-stat-sub">{verdict.trainable ? 'gradients survive' : 'plateau'}</span>
            </div>
          </div>

          <VarianceChart sweep={study.sweep} nQubits={nQubits} costType={costType} />
          <GradientHistogram grads={study.hist} nQubits={nQubits} />

          <p className="qrng-empty">
            <Sparkles size={13} style={{ verticalAlign: '-1px' }} />{' '}
            {costType === 'global' && initType === 'random' ? (
              <>The global-cost variance drops almost perfectly along the dashed <em>2⁻ⁿ</em> line — a
                textbook barren plateau. Every extra qubit roughly halves the gradient. Switch the
                cost to <strong>local</strong> and re-sample to see the plateau lift.</>
            ) : verdict.trainable ? (
              <>Gradients here are healthy: the variance stays well above the exponential floor, so an
                optimizer has a real slope to descend. This is exactly why {costType === 'local'
                  ? 'local cost functions'
                  : 'identity-block initialisation'}{' '}
                is a standard barren-plateau mitigation.</>
            ) : (
              <>Even with this mitigation the variance is shrinking — deep circuits and global
                information can still flatten the landscape. Try reducing the depth or using a{' '}
                <strong>local</strong> cost together with <strong>identity-block</strong> init.</>
            )}
          </p>
        </>
      )}

      {!study && (
        <p className="qrng-empty">
          <TrendingDown size={13} style={{ verticalAlign: '-1px' }} /> Pick a cost, an
          initialisation, and a circuit size, then press <em>Sample gradients</em> to measure how the
          gradient variance scales from {N_MIN} to {N_MAX} qubits.
        </p>
      )}
    </div>
  )
}

// --- charts -----------------------------------------------------------------

// Var(∂C) vs qubit count on a log axis, with a 2^-n reference line.
function VarianceChart({ sweep, nQubits, costType }) {
  const W = 620, H = 240, padL = 54, padR = 18, padT = 22, padB = 40
  const logs = sweep.map((p) => Math.log10(p.variance))
  const yMax = Math.max(...logs, -1)
  const yMin = Math.min(...logs, -6)
  const xOf = (n) => padL + ((n - N_MIN) / (N_MAX - N_MIN)) * (W - padL - padR)
  const yOf = (v) => padT + (1 - (Math.log10(v) - yMin) / (yMax - yMin)) * (H - padT - padB)

  const path = 'M' + sweep.map((p) => `${xOf(p.n).toFixed(1)},${yOf(p.variance).toFixed(1)}`).join(' L')

  // 2^-n reference anchored to the first point
  const ref = sweep.map((p) => ({ n: p.n, v: sweep[0].variance * Math.pow(2, -(p.n - N_MIN)) }))
  const refPath = 'M' + ref.map((p) => `${xOf(p.n).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' L')

  // horizontal gridlines at each decade
  const decades = []
  for (let e = Math.ceil(yMin); e <= Math.floor(yMax); e++) decades.push(e)

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Gradient variance vs number of qubits</span>
        <span className="vqe-bond-readout">log scale · {costType} cost</span>
      </div>
      <div className="vqe-chart" style={{ width: '100%' }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gradient variance versus qubit count">
          {decades.map((e) => (
            <g key={e}>
              <line x1={padL} y1={yOf(10 ** e)} x2={W - padR} y2={yOf(10 ** e)} className="qpe-axis-line" opacity="0.35" />
              <text x={padL - 8} y={yOf(10 ** e) + 4} textAnchor="end" className="vqe-axis">1e{e}</text>
            </g>
          ))}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />

          <path d={refPath} className="vqe-ref-exact" strokeDasharray="5 4" fill="none" />
          <path d={path} className="vqe-curve" fill="none" />

          {sweep.map((p) => (
            <g key={p.n}>
              <circle cx={xOf(p.n)} cy={yOf(p.variance)} r={p.n === nQubits ? 6 : 3.4}
                className={p.n === nQubits ? 'vqe-marker-dot' : 'vqe-converge-dot'} />
              <text x={xOf(p.n)} y={H - 20} textAnchor="middle" className="vqe-axis">{p.n}</text>
            </g>
          ))}
          <text x={(W + padL) / 2} y={H - 4} textAnchor="middle" className="vqe-axis">qubits n</text>
        </svg>
        <div className="qgan-legend">
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-gen" /> measured variance</span>
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-target" /> 2⁻ⁿ reference</span>
        </div>
      </div>
    </div>
  )
}

// distribution of the sampled gradients at the current qubit count
function GradientHistogram({ grads, nQubits }) {
  const W = 620, H = 170, padL = 40, padR = 16, padT = 18, padB = 34
  const maxAbs = Math.max(1e-4, ...grads.map((g) => Math.abs(g)))
  const BINS = 25
  const bins = new Array(BINS).fill(0)
  for (const g of grads) {
    let idx = Math.floor(((g + maxAbs) / (2 * maxAbs)) * BINS)
    if (idx < 0) idx = 0
    if (idx >= BINS) idx = BINS - 1
    bins[idx]++
  }
  const maxCount = Math.max(...bins, 1)
  const bw = (W - padL - padR) / BINS
  const yOf = (c) => padT + (1 - c / maxCount) * (H - padT - padB)
  const midX = padL + (W - padL - padR) / 2

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Distribution of ∂C/∂θ at n={nQubits}</span>
        <span className="vqe-bond-readout">gradients concentrate around 0</span>
      </div>
      <div className="vqe-chart" style={{ width: '100%' }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gradient distribution">
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
          <line x1={midX} y1={padT} x2={midX} y2={H - padB} className="qpe-axis-line" opacity="0.5" strokeDasharray="3 3" />
          {bins.map((c, i) => (
            <rect key={i} x={padL + i * bw + 1} y={yOf(c)} width={Math.max(1, bw - 2)}
              height={(H - padB) - yOf(c)} className="qgan-bar-gen" />
          ))}
          <text x={padL} y={H - 12} textAnchor="start" className="vqe-axis">{(-maxAbs).toFixed(3)}</text>
          <text x={midX} y={H - 12} textAnchor="middle" className="vqe-axis">0</text>
          <text x={W - padR} y={H - 12} textAnchor="end" className="vqe-axis">{maxAbs.toFixed(3)}</text>
        </svg>
      </div>
    </div>
  )
}

function fmtSci(v) {
  if (v === 0) return '0'
  if (v >= 0.01 && v < 1000) return v.toFixed(v >= 1 ? 2 : 4)
  const e = Math.floor(Math.log10(Math.abs(v)))
  const m = v / 10 ** e
  return `${m.toFixed(1)}e${e}`
}
