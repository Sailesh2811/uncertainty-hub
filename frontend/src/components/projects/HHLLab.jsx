import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, RotateCcw, Wand2, Gauge, Sparkles, Grid3x3 } from 'lucide-react'

// Interactive HHL (Harrow–Hassidim–Lloyd) lab.
//
// Everything here is REAL linear algebra, computed exactly in the browser for a
// 2x2 Hermitian system A x = b. HHL never touches x directly: it phase-estimates
// the eigenvalues of A, rotates an ancilla by an angle whose sine is C/lambda so
// the amplitude of each eigencomponent is scaled by 1/lambda, uncomputes the
// phase estimation, and post-selects the ancilla in |1>. What is left is a state
// proportional to A^{-1} b = x.
//
// The two honest "catches" the paper warns about show up live here:
//   * The success probability of the ancilla post-selection falls as the
//     condition number kappa = lambda_max / lambda_min grows (~ 1/kappa^2).
//   * Finite clock (phase-estimation) qubits quantise the eigenvalues, so the
//     1/lambda inversion uses lambda-hat instead of lambda and the recovered
//     state loses fidelity. Add clock qubits to sharpen it.

const TWO_PI = Math.PI * 2

// --- exact 2x2 symmetric eigen-decomposition --------------------------------

function eig2(a, c, d) {
  const tr = a + d
  const disc = Math.sqrt(((a - d) / 2) ** 2 + c * c)
  const l1 = tr / 2 + disc // larger eigenvalue
  const l2 = tr / 2 - disc // smaller eigenvalue
  const theta = 0.5 * Math.atan2(2 * c, a - d)
  const u1 = [Math.cos(theta), Math.sin(theta)]
  const u2 = [-Math.sin(theta), Math.cos(theta)]
  return { l1, l2, u1, u2 }
}

const dot = (p, q) => p[0] * q[0] + p[1] * q[1]
const norm = (p) => Math.hypot(p[0], p[1])

// --- presets ----------------------------------------------------------------

const PRESETS = {
  textbook: { label: 'Textbook', sub: 'κ = 2', a: 1, c: -1 / 3, d: 1, beta: 0 },
  ill: { label: 'Ill-conditioned', sub: 'κ ≈ 19', a: 1, c: 0.9, d: 1, beta: Math.PI / 5 },
  well: { label: 'Well-conditioned', sub: 'κ ≈ 1.6', a: 1.5, c: 0.2, d: 1.2, beta: Math.PI / 4 },
}

export default function HHLLab() {
  const [a, setA] = useState(1)
  const [c, setC] = useState(-1 / 3)
  const [d, setD] = useState(1)
  const [beta, setBeta] = useState(0) // b = [cos beta, sin beta]
  const [nl, setNl] = useState(4) // clock (phase-estimation) qubits
  const [stage, setStage] = useState('idle') // idle | prep | qpe | rot | unqpe | done
  const timers = useRef([])

  // keep the matrix positive-definite so every eigenvalue is invertible
  const cMax = Math.sqrt(Math.max(a * d, 1e-6)) * 0.97
  const cClamped = Math.max(-cMax, Math.min(cMax, c))

  const { l1, l2, u1, u2 } = useMemo(() => eig2(a, cClamped, d), [a, cClamped, d])
  const bVec = useMemo(() => [Math.cos(beta), Math.sin(beta)], [beta])

  const model = useMemo(
    () => solveHHL({ l1, l2, u1, u2, bVec, nl }),
    [l1, l2, u1, u2, bVec, nl]
  )

  const kappa = l1 / l2

  function clearTimers() {
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []
  }
  useEffect(() => () => clearTimers(), [])

  function reset() {
    clearTimers()
    setStage('idle')
  }

  function applyPreset(p) {
    reset()
    setA(p.a)
    setC(p.c)
    setD(p.d)
    setBeta(p.beta)
  }

  function run() {
    clearTimers()
    const push = (fn, ms) => timers.current.push(setTimeout(fn, ms))
    setStage('prep')
    push(() => setStage('qpe'), 550)
    push(() => setStage('rot'), 1250)
    push(() => setStage('unqpe'), 1950)
    push(() => setStage('done'), 2600)
  }

  const busy = stage !== 'idle' && stage !== 'done'

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        <strong>HHL</strong> solves a linear system <em>A x = b</em> without ever computing{' '}
        <em>x</em> directly. It phase-estimates the <strong>eigenvalues</strong> of <em>A</em>, tilts
        an ancilla by an angle whose sine is <em>C/λ</em> so every eigencomponent is scaled by{' '}
        <em>1/λ</em>, uncomputes the estimation, and keeps only the runs where the ancilla lands in{' '}
        |1⟩. What survives is proportional to <em>A⁻¹b = x</em>. Build a system below and watch the
        two things the paper is honest about: post-selection gets rarer as the matrix becomes{' '}
        <strong>ill-conditioned</strong>, and too few <strong>clock qubits</strong> blur the answer.
      </p>

      {/* preset systems */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Grid3x3 size={13} style={{ verticalAlign: '-2px' }} /> Choose a linear system
          </span>
          <span className="vqe-bond-readout">2×2 Hermitian A</span>
        </div>
        <div className="bell-gate-row">
          {Object.entries(PRESETS).map(([k, p]) => (
            <button
              key={k}
              type="button"
              className={`bell-toggle${matchesPreset({ a, c, d }, p) ? ' is-on' : ''}`}
              onClick={() => applyPreset(p)}
            >
              <span className="bell-toggle-label">{p.label}</span>
              <span className="bell-toggle-sub">{p.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* the equation + editable entries */}
      <SystemPanel a={a} c={cClamped} d={d} bVec={bVec} model={model} />

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Tune the matrix and the vector b</span>
          <span className="vqe-bond-readout">A must stay positive-definite</span>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>A₀₀ = a <strong>{a.toFixed(2)}</strong></span>
            <input type="range" min="0.3" max="2" step="0.01" value={a}
              onChange={(e) => { reset(); setA(Number(e.target.value)) }} />
          </label>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>A₀₁ = A₁₀ = c <strong>{cClamped.toFixed(2)}</strong></span>
            <input type="range" min="-0.95" max="0.95" step="0.01" value={c}
              onChange={(e) => { reset(); setC(Number(e.target.value)) }} />
          </label>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>A₁₁ = d <strong>{d.toFixed(2)}</strong></span>
            <input type="range" min="0.3" max="2" step="0.01" value={d}
              onChange={(e) => { reset(); setD(Number(e.target.value)) }} />
          </label>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>direction of b <strong>{(beta * 180 / Math.PI).toFixed(0)}°</strong></span>
            <input type="range" min="0" max="6.2" step="0.02" value={beta}
              onChange={(e) => { reset(); setBeta(Number(e.target.value)) }} />
          </label>
        </div>
      </div>

      {/* clock qubits + run */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Gauge size={13} style={{ verticalAlign: '-2px' }} /> Clock (phase-estimation) qubits
          </span>
          <span className="vqe-bond-readout">{nl} qubits · {2 ** nl} eigenvalue levels</span>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>clock qubits n <strong>{nl}</strong></span>
            <input type="range" min="2" max="6" step="1" value={nl}
              onChange={(e) => { reset(); setNl(Number(e.target.value)) }} />
          </label>
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={run} disabled={busy}>
            {busy
              ? <><Play size={16} className="animate-spin" /> {STAGE_LABEL[stage]}…</>
              : <><Wand2 size={16} /> Run HHL</>}
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        {/* pipeline indicator */}
        <div className="qpe-pipeline" aria-hidden="true">
          {PIPELINE.map((s, i) => (
            <div
              key={s.key}
              className={`qpe-pipe-step${stageReached(stage, s.key) ? ' is-on' : ''}${stage === s.key ? ' is-active' : ''}`}
            >
              <span className="qpe-pipe-dot">{i + 1}</span>
              <span className="qpe-pipe-label">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* scoreboard */}
      <div className="qaoa-scoreboard">
        <div className={`qaoa-stat${kappa > 10 ? '' : ' is-good'}`}>
          <span className="qaoa-stat-label">Condition number κ</span>
          <span className="qaoa-stat-value">{kappa.toFixed(2)}</span>
          <span className="qaoa-stat-sub">λ_max / λ_min</span>
        </div>
        <div className={`qaoa-stat${model.success > 0.1 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Ancilla success P(|1⟩)</span>
          <span className="qaoa-stat-value">{(model.success * 100).toFixed(1)}%</span>
          <span className="qaoa-stat-sub">post-selection rate</span>
        </div>
        <div className={`qaoa-stat${model.fidelity > 0.99 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Solution fidelity</span>
          <span className="qaoa-stat-value">{(model.fidelity * 100).toFixed(2)}%</span>
          <span className="qaoa-stat-sub">|⟨x_HHL|x⟩|²</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Eigenvalues</span>
          <span className="qaoa-stat-value">{l2.toFixed(2)}, {l1.toFixed(2)}</span>
          <span className="qaoa-stat-sub">λ_min , λ_max</span>
        </div>
      </div>

      {/* eigenvalue quantisation chart */}
      <SpectrumChart model={model} l1={l1} l2={l2} nl={nl} />

      {/* solution comparison */}
      <SolutionChart model={model} reveal={stage === 'done' || stage === 'idle'} />

      {/* scaling charts */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">The two honest catches of HHL</span>
          <span className="vqe-bond-readout">why the speedup has fine print</span>
        </div>
        <div className="hhl-dual-chart">
          <SuccessVsKappa a={a} d={d} beta={beta} kappa={kappa} success={model.success} />
          <FidelityVsClock l1={l1} l2={l2} u1={u1} u2={u2} bVec={bVec} nl={nl} />
        </div>
      </div>

      <p className="qrng-empty">
        <Sparkles size={13} style={{ verticalAlign: '-1px' }} />{' '}
        {model.fidelity > 0.995 ? (
          <>The recovered state is almost exactly the true solution. Now drag <em>c</em> toward ±1 to
            raise the condition number and watch the ancilla success rate collapse — that scarcity is
            the real cost hiding behind HHL&apos;s exponential speedup.</>
        ) : (
          <>Only {model.fidelity < 0.9 ? 'about' : 'roughly'} {(model.fidelity * 100).toFixed(0)}% fidelity:
            with {nl} clock qubits the eigenvalues snap to the nearest grid level, so the 1/λ inversion
            is slightly off. Add clock qubits to sharpen the eigenvalue estimate and the answer.</>
        )}
      </p>
    </div>
  )
}

// --- HHL math (exact, browser-side) -----------------------------------------

// Snap eigenvalues onto the 2^nl phase-estimation grid, then invert with the
// estimated eigenvalues (this is what a finite clock register actually does).
function solveHHL({ l1, l2, u1, u2, bVec, nl }) {
  const N = 2 ** nl
  // scale so the largest eigenvalue sits near the top of the readable window
  const range = l1 * (N / (N - 1))
  const snap = (lam) => {
    let k = Math.round((lam / range) * N)
    if (k < 1) k = 1
    if (k > N - 1) k = N - 1
    return { k, est: (k / N) * range }
  }
  const s1 = snap(l1)
  const s2 = snap(l2)

  // components of b in the eigenbasis
  const b1 = dot(u1, bVec)
  const b2 = dot(u2, bVec)

  // rotation constant C = smallest invertible eigenvalue estimate (sin<=1)
  const C = Math.min(s1.est, s2.est)

  // post-selected (ancilla=1) amplitudes, in the eigenbasis
  const c1 = b1 * (C / s1.est)
  const c2 = b2 * (C / s2.est)
  const success = c1 * c1 + c2 * c2

  // HHL solution in the standard basis (unnormalised, ancilla-1 branch)
  const xh = [c1 * u1[0] + c2 * u2[0], c1 * u1[1] + c2 * u2[1]]

  // exact classical solution x = A^{-1} b  = sum (b_j/lambda_j) u_j
  const xc = [
    (b1 / l1) * u1[0] + (b2 / l2) * u2[0],
    (b1 / l1) * u1[1] + (b2 / l2) * u2[1],
  ]

  const nh = norm(xh) || 1
  const nc = norm(xc) || 1
  const overlap = dot(xh, xc) / (nh * nc)
  const fidelity = Math.min(1, overlap * overlap)

  return {
    b1, b2, C, range,
    est: [s2.est, s1.est], // [min, max] estimated eigenvalues
    level: [s2.k, s1.k],
    success,
    fidelity,
    xhNorm: [xh[0] / nh, xh[1] / nh],
    xcNorm: [xc[0] / nc, xc[1] / nc],
    xc, // raw classical solution (for the equation panel)
  }
}

// --- small components -------------------------------------------------------

const STAGE_LABEL = {
  prep: 'Loading |b⟩',
  qpe: 'Phase-estimating eigenvalues',
  rot: 'Rotating ancilla by C/λ',
  unqpe: 'Uncomputing the clock',
  done: 'Measured',
}

const PIPELINE = [
  { key: 'prep', label: '|b⟩' },
  { key: 'qpe', label: 'QPE' },
  { key: 'rot', label: 'RY(C/λ)' },
  { key: 'unqpe', label: 'QPE†' },
  { key: 'done', label: '↻ |1⟩' },
]

function stageReached(current, target) {
  const order = ['idle', 'prep', 'qpe', 'rot', 'unqpe', 'done']
  return order.indexOf(current) >= order.indexOf(target)
}

function matchesPreset(m, p) {
  return Math.abs(m.a - p.a) < 1e-3 && Math.abs(m.c - p.c) < 1e-3 && Math.abs(m.d - p.d) < 1e-3
}

function SystemPanel({ a, c, d, bVec, model }) {
  const xc = model.xc
  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">The system A x = b</span>
        <span className="vqe-bond-readout">exact solution shown for reference</span>
      </div>
      <div className="hhl-equation">
        <Matrix2 rows={[[a, c], [c, d]]} />
        <span className="hhl-eq-vec-label">x</span>
        <span className="hhl-eq-sym">=</span>
        <Vector2 vals={bVec} />
        <span className="hhl-eq-sym">→</span>
        <span className="hhl-eq-vec-label">x =</span>
        <Vector2 vals={xc} accent />
      </div>
    </div>
  )
}

function Matrix2({ rows }) {
  return (
    <span className="hhl-matrix">
      <span className="hhl-bracket">[</span>
      <span className="hhl-matrix-grid">
        {rows.flat().map((v, i) => (
          <span key={i} className="hhl-cell">{fmt(v)}</span>
        ))}
      </span>
      <span className="hhl-bracket">]</span>
    </span>
  )
}

function Vector2({ vals, accent }) {
  return (
    <span className={`hhl-matrix${accent ? ' is-accent' : ''}`}>
      <span className="hhl-bracket">[</span>
      <span className="hhl-vec-grid">
        {vals.map((v, i) => <span key={i} className="hhl-cell">{fmt(v)}</span>)}
      </span>
      <span className="hhl-bracket">]</span>
    </span>
  )
}

const fmt = (v) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2))

// eigenvalue spectrum + the phase-estimation grid it snaps to
function SpectrumChart({ model, l1, l2, nl }) {
  const W = 620, H = 130, padL = 20, padR = 20, padT = 26, padB = 34
  const N = 2 ** nl
  const range = model.range
  const xOf = (lam) => padL + (lam / range) * (W - padL - padR)
  const baseY = H - padB

  const grid = []
  for (let k = 0; k <= N; k++) grid.push((k / N) * range)

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Eigenvalues snapped to the clock grid</span>
        <span className="vqe-bond-readout">{N} levels · C = {model.C.toFixed(2)}</span>
      </div>
      <div className="vqe-chart" style={{ width: '100%' }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Eigenvalue quantisation">
          <line x1={padL} y1={baseY} x2={W - padR} y2={baseY} className="qpe-axis-line" />
          {grid.map((g, i) => (
            <line key={i} x1={xOf(g)} y1={baseY} x2={xOf(g)} y2={baseY + (i % 2 ? 4 : 7)} className="qpe-axis-line" />
          ))}
          {/* true eigenvalues */}
          {[[l2, 'λ_min'], [l1, 'λ_max']].map(([lam, lbl], i) => (
            <g key={`t${i}`}>
              <line x1={xOf(lam)} y1={padT} x2={xOf(lam)} y2={baseY} className="hhl-true-line" />
              <circle cx={xOf(lam)} cy={padT} r={5} className="vqe-marker-dot" />
              <text x={xOf(lam)} y={padT - 8} textAnchor="middle" className="qpe-peak-label">{lbl} {lam.toFixed(2)}</text>
            </g>
          ))}
          {/* snapped estimates */}
          {model.est.map((e, i) => (
            <g key={`e${i}`}>
              <circle cx={xOf(e)} cy={baseY} r={5} className="hhl-est-dot" />
              <text x={xOf(e)} y={baseY + 20} textAnchor="middle" className="vqe-axis">λ̂={e.toFixed(2)}</text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}

// classical vs HHL solution, component by component
function SolutionChart({ model, reveal }) {
  const W = 620, H = 210, padL = 40, padR = 16, padT = 20, padB = 34
  const comps = [0, 1]
  const maxV = Math.max(0.2, ...model.xcNorm.map(Math.abs), ...model.xhNorm.map(Math.abs)) * 1.15
  const midY = padT + (H - padT - padB) / 2
  const half = (H - padT - padB) / 2
  const yOf = (v) => midY - (v / maxV) * half
  const groupW = (W - padL - padR) / comps.length
  const bw = groupW * 0.24

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Recovered solution vs the true x (normalised)</span>
        <span className="vqe-bond-readout">component amplitudes</span>
      </div>
      <div className="vqe-chart" style={{ width: '100%' }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Solution comparison">
          <line x1={padL} y1={midY} x2={W - padR} y2={midY} className="qpe-axis-line" />
          {comps.map((i) => {
            const gx = padL + i * groupW + groupW / 2
            const hc = yOf(model.xcNorm[i])
            const hh = yOf(reveal ? model.xhNorm[i] : 0)
            return (
              <g key={i}>
                <rect x={gx - bw - 3} y={Math.min(midY, hc)} width={bw} height={Math.abs(hc - midY)} className="qgan-bar-target" />
                <rect x={gx + 3} y={Math.min(midY, hh)} width={bw} height={Math.abs(hh - midY)} className="qgan-bar-gen" />
                <text x={gx} y={H - 12} textAnchor="middle" className="vqe-axis">x[{i}]</text>
              </g>
            )
          })}
        </svg>
        <div className="qgan-legend">
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-target" /> true A⁻¹b</span>
          <span className="qgan-legend-item"><span className="qgan-swatch qgan-swatch-gen" /> HHL output</span>
        </div>
      </div>
    </div>
  )
}

// success probability vs condition number (sweep the off-diagonal)
function SuccessVsKappa({ a, d, beta, kappa, success }) {
  const W = 300, H = 150, padL = 34, padR = 12, padT = 14, padB = 28
  const bVec = [Math.cos(beta), Math.sin(beta)]
  const pts = []
  const cMax = Math.sqrt(a * d) * 0.97
  for (let i = 0; i <= 40; i++) {
    const cc = -cMax + (2 * cMax * i) / 40
    const { l1, l2, u1, u2 } = eig2(a, cc, d)
    const m = solveHHL({ l1, l2, u1, u2, bVec, nl: 8 })
    pts.push({ k: l1 / l2, p: m.success })
  }
  pts.sort((x, y) => x.k - y.k)
  const kMax = Math.max(...pts.map((p) => p.k), kappa) * 1.05
  const xOf = (k) => padL + (Math.log(k) / Math.log(kMax)) * (W - padL - padR)
  const yOf = (p) => padT + (1 - p) * (H - padT - padB)
  const path = 'M' + pts.map((p) => `${xOf(p.k).toFixed(1)},${yOf(p.p).toFixed(1)}`).join(' L')

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Success rate falls with κ</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Success probability versus condition number">
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <path d={path} className="vqe-curve" />
        <circle cx={xOf(kappa)} cy={yOf(success)} r={5} className="vqe-marker-dot" />
        <text x={padL - 6} y={yOf(1) + 4} textAnchor="end" className="vqe-axis">1</text>
        <text x={padL - 6} y={H - padB} textAnchor="end" className="vqe-axis">0</text>
        <text x={W - padR} y={H - 8} textAnchor="end" className="vqe-axis">κ (log)</text>
      </svg>
    </div>
  )
}

// fidelity vs number of clock qubits
function FidelityVsClock({ l1, l2, u1, u2, bVec, nl }) {
  const W = 300, H = 150, padL = 34, padR = 12, padT = 14, padB = 28
  const ns = [2, 3, 4, 5, 6, 7, 8]
  const pts = ns.map((n) => ({ n, f: solveHHL({ l1, l2, u1, u2, bVec, nl: n }).fidelity }))
  const xOf = (i) => padL + (i / (ns.length - 1)) * (W - padL - padR)
  const yOf = (f) => padT + (1 - f) * (H - padT - padB)
  const path = 'M' + pts.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.f).toFixed(1)}`).join(' L')

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Fidelity rises with clock qubits</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Fidelity versus clock qubits">
        <line x1={padL} y1={yOf(1)} x2={W - padR} y2={yOf(1)} className="vqe-ref-exact" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <path d={path} className="vqe-curve" />
        {pts.map((p, i) => (
          <g key={p.n}>
            <circle cx={xOf(i)} cy={yOf(p.f)} r={p.n === nl ? 6 : 3.2}
              className={p.n === nl ? 'vqe-marker-dot' : 'vqe-converge-dot'} />
            <text x={xOf(i)} y={H - 8} textAnchor="middle" className="vqe-axis">{p.n}</text>
          </g>
        ))}
        <text x={padL - 6} y={yOf(1) + 4} textAnchor="end" className="vqe-axis">1</text>
      </svg>
    </div>
  )
}
