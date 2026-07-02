import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Pause, StepForward, RotateCcw, TrendingUp, Swords, LineChart } from 'lucide-react'

// Interactive quantum-GAN instrument for the "load a financial distribution"
// project.
//
// A parameterized quantum GENERATOR circuit (RY layers + ring CZ entanglement)
// produces a probability distribution over 2^n price bins. A classical
// DISCRIMINATOR scores each bin, trying to tell the real distribution from the
// generator's. They train adversarially: the discriminator sharpens its verdict,
// the generator shifts probability mass to fool it — and over the rounds the
// generated distribution collapses onto the target. The whole loop runs live in
// the browser on an exact 3-qubit state-vector simulation, so every bar on
// screen is the real output of the student's circuit.

const N = 3 // qubits -> 8 price bins
const DIM = 1 << N

// --- exact state-vector generator -----------------------------------------

function applyRY(re, im, q, ang) {
  const c = Math.cos(ang / 2)
  const s = Math.sin(ang / 2)
  const step = 1 << q
  for (let i = 0; i < DIM; i++) {
    if ((i & step) === 0) {
      const j = i | step
      const r0 = re[i], i0 = im[i], r1 = re[j], i1 = im[j]
      re[i] = c * r0 - s * r1
      im[i] = c * i0 - s * i1
      re[j] = s * r0 + c * r1
      im[j] = s * i0 + c * i1
    }
  }
}

function applyCZ(re, im, q1, q2) {
  for (let i = 0; i < DIM; i++) {
    if (((i >> q1) & 1) && ((i >> q2) & 1)) { re[i] = -re[i]; im[i] = -im[i] }
  }
}

// Probability distribution the generator circuit produces for its parameters.
function generatorProbs(theta, layers) {
  const re = new Float64Array(DIM)
  const im = new Float64Array(DIM)
  re[0] = 1
  let p = 0
  for (let l = 0; l <= layers; l++) {
    for (let q = 0; q < N; q++) applyRY(re, im, q, theta[p++])
    if (l < layers) for (let q = 0; q < N; q++) applyCZ(re, im, q, (q + 1) % N)
  }
  const probs = new Array(DIM)
  for (let i = 0; i < DIM; i++) probs[i] = re[i] * re[i] + im[i] * im[i]
  return probs
}

// --- target financial distributions ---------------------------------------

const TARGETS = {
  lognormal: { label: 'Log-normal', sub: 'asset prices' },
  bimodal: { label: 'Bimodal', sub: 'two regimes' },
  bell: { label: 'Bell', sub: 'symmetric' },
}

function targetDist(kind) {
  const x = [...Array(DIM).keys()]
  let v
  if (kind === 'bimodal') {
    v = x.map((k) => Math.exp(-((k - 1.3) ** 2) / (2 * 0.7 ** 2)) + 0.85 * Math.exp(-((k - 5.2) ** 2) / (2 * 0.9 ** 2)))
  } else if (kind === 'bell') {
    v = x.map((k) => Math.exp(-((k - 3.5) ** 2) / (2 * 1.1 ** 2)))
  } else {
    v = x.map((k) => Math.exp(-((Math.log(k + 1) - 1.0) ** 2) / (2 * 0.5 ** 2)) / (k + 1))
  }
  const s = v.reduce((a, b) => a + b, 0)
  return v.map((z) => z / s)
}

// --- one adversarial epoch (mutates theta and w in place) ------------------

function sigmoid(z) { return 1 / (1 + Math.exp(-z)) }

function trainEpoch(theta, w, pr, layers) {
  const pg = generatorProbs(theta, layers)
  // discriminator ascends its objective: D(real) -> 1, D(gen) -> 0
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < DIM; i++) {
      const d = sigmoid(w[i])
      w[i] += 0.5 * (pr[i] * (1 - d) - pg[i] * d)
    }
  }
  const D = w.map((z) => sigmoid(z))
  const logD = D.map((d) => Math.log(d + 1e-9))
  // generator descends its non-saturating loss L_G = -sum pg * log D
  const base = -pg.reduce((a, p, i) => a + p * logD[i], 0)
  const eps = 1e-3
  const grad = new Array(theta.length)
  for (let i = 0; i < theta.length; i++) {
    const old = theta[i]
    theta[i] = old + eps
    const pg2 = generatorProbs(theta, layers)
    theta[i] = old
    const l2 = -pg2.reduce((a, p, k) => a + p * logD[k], 0)
    grad[i] = (l2 - base) / eps
  }
  for (let i = 0; i < theta.length; i++) theta[i] -= 0.5 * grad[i]
  return { pg, D }
}

function totalVariation(pr, pg) {
  let s = 0
  for (let i = 0; i < DIM; i++) s += Math.abs(pr[i] - pg[i])
  return 0.5 * s
}
function expectedValue(p) { return p.reduce((a, v, i) => a + i * v, 0) }

const MAX_EPOCHS = 400
const randTheta = (layers) =>
  Array.from({ length: N * (layers + 1) }, () => (Math.random() - 0.5) * 0.6)

export default function QGANLab() {
  const [kind, setKind] = useState('lognormal')
  const [layers, setLayers] = useState(2)
  const [running, setRunning] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [pg, setPg] = useState(() => generatorProbs(randTheta(2), 2))
  const [dvals, setDvals] = useState(() => new Array(DIM).fill(0.5))
  const [tvHist, setTvHist] = useState([])

  const thetaRef = useRef(randTheta(layers))
  const wRef = useRef(new Array(DIM).fill(0))
  const rafRef = useRef(null)
  const runningRef = useRef(false)

  const pr = useMemo(() => targetDist(kind), [kind])
  const prRef = useRef(pr)
  useEffect(() => { prRef.current = pr }, [pr])

  const tv = totalVariation(pr, pg)

  function reset(nextLayers = layers) {
    stop()
    thetaRef.current = randTheta(nextLayers)
    wRef.current = new Array(DIM).fill(0)
    setEpoch(0)
    setTvHist([])
    setDvals(new Array(DIM).fill(0.5))
    setPg(generatorProbs(thetaRef.current, nextLayers))
  }

  // re-initialise whenever the target or depth changes
  useEffect(() => { reset(layers) }, [kind]) // eslint-disable-line react-hooks/exhaustive-deps

  function stop() {
    runningRef.current = false
    setRunning(false)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
  }

  function stepOnce() {
    const { pg: newPg, D } = trainEpoch(thetaRef.current, wRef.current, prRef.current, layers)
    const after = generatorProbs(thetaRef.current, layers)
    setPg(after)
    setDvals(D)
    setEpoch((e) => e + 1)
    setTvHist((h) => [...h, totalVariation(prRef.current, after)])
    return newPg
  }

  function loop() {
    if (!runningRef.current) return
    let localEpoch = 0
    for (let k = 0; k < 4; k++) { // 4 epochs per frame for a smooth animation
      trainEpoch(thetaRef.current, wRef.current, prRef.current, layers)
      localEpoch++
    }
    const after = generatorProbs(thetaRef.current, layers)
    const D = wRef.current.map((z) => sigmoid(z))
    setPg(after)
    setDvals(D)
    setEpoch((e) => {
      const ne = e + localEpoch
      if (ne >= MAX_EPOCHS) stop()
      return ne
    })
    setTvHist((h) => [...h, totalVariation(prRef.current, after)])
    if (runningRef.current) rafRef.current = requestAnimationFrame(loop)
  }

  function toggleRun() {
    if (runningRef.current) { stop(); return }
    if (epoch >= MAX_EPOCHS) reset(layers)
    runningRef.current = true
    setRunning(true)
    rafRef.current = requestAnimationFrame(loop)
  }

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }, [])

  function changeLayers(nl) {
    setLayers(nl)
    reset(nl)
  }

  const eTarget = expectedValue(pr)
  const eGen = expectedValue(pg)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A <strong>quantum GAN</strong> teaches a small circuit to <em>load</em> a probability
        distribution — the expensive first step of quantum Monte-Carlo pricing. A parameterized{' '}
        <strong>generator</strong> proposes a distribution over 8 price bins; a{' '}
        <strong>discriminator</strong> tries to spot which bins look fake. Press play and watch them
        fight: the generator bends its bars until they match the target and the discriminator can no
        longer tell the difference.
      </p>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Target distribution</span>
          <span className="vqe-bond-readout">{DIM} price bins</span>
        </div>
        <div className="bell-gate-row">
          {Object.entries(TARGETS).map(([k, t]) => (
            <button
              key={k}
              type="button"
              className={`bell-toggle${kind === k ? ' is-on' : ''}`}
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
            >
              <span className="bell-toggle-label">{t.label}</span>
              <span className="bell-toggle-sub">{t.sub}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Generator depth (ansatz layers)</span>
          <span className="vqe-bond-readout">{N * (layers + 1)} parameters</span>
        </div>
        <div className="bell-gate-row">
          {[1, 2, 3].map((nl) => (
            <button
              key={nl}
              type="button"
              className={`bell-toggle${layers === nl ? ' is-on' : ''}`}
              onClick={() => changeLayers(nl)}
              aria-pressed={layers === nl}
            >
              <span className="bell-toggle-label">{nl} layer{nl > 1 ? 's' : ''}</span>
              <span className="bell-toggle-sub">{nl === 1 ? 'shallow' : nl === 3 ? 'expressive' : 'balanced'}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Swords size={13} style={{ verticalAlign: '-2px' }} /> Adversarial game
          </span>
          <span className={`qrng-uniformity${tv < 0.05 ? ' is-good' : ' is-biased'}`}>
            epoch {epoch} · TV {tv.toFixed(3)}
          </span>
        </div>

        <QGANChart pr={pr} pg={pg} dvals={dvals} />

        <div className="qgan-legend">
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-target" /> target</span>
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-gen" /> generator</span>
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-disc" /> discriminator D(x)</span>
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={toggleRun}>
            {running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Train</>}
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={stepOnce} disabled={running}>
            <StepForward size={14} /> Step
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={() => reset(layers)} title="Re-initialise the generator">
            <RotateCcw size={14} />
          </button>
        </div>

        <div className="em-stats">
          <div className="em-stat">
            <span className="em-stat-label">Distance (TV)</span>
            <span className={`em-stat-val${tv < 0.05 ? ' is-good' : ' is-noisy'}`}>{tv.toFixed(3)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Target E[X]</span>
            <span className="em-stat-val is-ideal">{eTarget.toFixed(2)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Generated E[X]</span>
            <span className="em-stat-val is-mit">{eGen.toFixed(2)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Epoch</span>
            <span className="em-stat-val is-noisy">{epoch}</span>
          </div>
        </div>
        <p className="em-note">
          {tv < 0.03
            ? 'Converged — the generator circuit now loads the target distribution, and its expected price matches. This trained circuit is exactly the state-preparation step quantum Monte-Carlo needs.'
            : running
              ? 'The discriminator (dotted line) rides high where the generator is still missing mass; the generator chases it down each round.'
              : 'Press Train. Try a deeper ansatz for the bimodal target — one layer cannot express two separated peaks.'}
        </p>
      </div>

      {tvHist.length > 1 && (
        <div className="qrng-register">
          <div className="qrng-register-head">
            <span className="qrng-register-title">
              <LineChart size={13} style={{ verticalAlign: '-2px' }} /> Training progress
            </span>
            <span className="vqe-bond-readout">TV distance vs epoch</span>
          </div>
          <TVChart hist={tvHist} />
        </div>
      )}
    </div>
  )
}

function QGANChart({ pr, pg, dvals }) {
  const W = 620, H = 250, padL = 40, padB = 30, padT = 16, padR = 14
  const yMax = Math.max(0.05, ...pr, ...pg) * 1.1
  const bw = (W - padL - padR) / DIM
  const yOf = (p) => padT + (1 - p / yMax) * (H - padT - padB)
  const dOf = (d) => padT + (1 - d) * (H - padT - padB) // D in [0,1]

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <span className="vqe-chart-title">Generator vs target distribution</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Quantum GAN distribution plot">
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />

        {pr.map((p, i) => {
          const x0 = padL + i * bw
          const tH = (H - padB) - yOf(p)
          const gH = (H - padB) - yOf(pg[i])
          return (
            <g key={i}>
              {/* target bar (wide, faint) */}
              <rect x={x0 + bw * 0.14} y={yOf(p)} width={bw * 0.72} height={Math.max(0, tH)} className="qgan-bar-target" />
              {/* generator bar (narrow, solid, in front) */}
              <rect x={x0 + bw * 0.3} y={yOf(pg[i])} width={bw * 0.4} height={Math.max(0, gH)} className="qgan-bar-gen" />
              <text x={x0 + bw / 2} y={H - padB + 13} textAnchor="middle" className="vqe-axis">{i}</text>
            </g>
          )
        })}

        {/* discriminator verdict curve */}
        <polyline
          points={dvals.map((d, i) => `${(padL + (i + 0.5) * bw).toFixed(1)},${dOf(d).toFixed(1)}`).join(' ')}
          className="qgan-disc-line"
        />
        {dvals.map((d, i) => (
          <circle key={i} cx={padL + (i + 0.5) * bw} cy={dOf(d)} r={2.6} className="qgan-disc-dot" />
        ))}
        <text x={W - padR} y={dOf(1) + 10} textAnchor="end" className="qgan-disc-label">D=1 (looks real)</text>
      </svg>
    </div>
  )
}

function TVChart({ hist }) {
  const W = 620, H = 150, padL = 40, padB = 26, padT = 14, padR = 14
  const n = hist.length
  const yMax = Math.max(0.1, hist[0])
  const xOf = (i) => padL + (i / Math.max(1, n - 1)) * (W - padL - padR)
  const yOf = (v) => padT + (1 - v / yMax) * (H - padT - padB)
  const path = 'M' + hist.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' L')

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Training progress plot">
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <path d={path} className="em-mc-curve" />
        <text x={padL - 6} y={yOf(yMax) + 4} textAnchor="end" className="vqe-axis">{yMax.toFixed(2)}</text>
        <text x={padL - 6} y={H - padB} textAnchor="end" className="vqe-axis">0</text>
        <text x={W - padR} y={H - padB + 13} textAnchor="end" className="vqe-axis">{n} epochs</text>
      </svg>
    </div>
  )
}
