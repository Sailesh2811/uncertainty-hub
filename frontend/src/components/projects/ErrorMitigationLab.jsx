import { useMemo, useState } from 'react'
import { Activity, TrendingUp, Dices, Play, RotateCcw, Sigma, Scale } from 'lucide-react'

// Interactive error-mitigation instrument for the ZNE + PEC project.
//
// Two live sub-labs, both driven entirely by the student's choices:
//
//  1. Zero-Noise Extrapolation — a noisy device measures an observable that
//     decays as E(lambda) = E0 * exp(-Gamma*lambda). Gate folding lets us
//     *amplify* the noise to lambda = 3, 5, 7, sample the decayed values, and
//     fit a curve back to the zero-noise axis (lambda -> 0). The student picks
//     the noise strength, which fold factors to include, and whether to fit a
//     straight line or an exponential (Richardson-style) — and watches the
//     extrapolated estimate land on (or miss) the true value.
//
//  2. Probabilistic Error Cancellation — the single-qubit depolarizing channel
//     is inverted with a *quasi-probability* decomposition over {I, X, Y, Z}.
//     Two of the four weights go negative, so we can only sample the inverse
//     with a signed Monte-Carlo estimator. The overhead gamma = sum|q| (and its
//     square, the shot cost) blow up as noise grows. The student runs the
//     sampler and watches the signed average crawl back to the ideal value while
//     the naive noisy value stays biased.
//
// All the math here is exact for these channels (see derivation in the panels),
// so the numbers on screen are the real thing, not a mock-up.

const E0 = 0.8 // noise-free expectation value <Z> of the target observable

// ---- ZNE ------------------------------------------------------------------

// True noisy device response at noise-scale lambda (deterministic, so the
// extrapolation is clean and reproducible).
function measure(gamma, lambda) {
  return E0 * Math.exp(-gamma * lambda)
}

// Ordinary least-squares straight line through (x_i, y_i). Returns intercept a
// and slope b for y = a + b x. The mitigated value is the intercept (x -> 0).
function linearFit(xs, ys) {
  const n = xs.length
  const mx = xs.reduce((s, v) => s + v, 0) / n
  const my = ys.reduce((s, v) => s + v, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my)
    den += (xs[i] - mx) ** 2
  }
  const b = den === 0 ? 0 : num / den
  const a = my - b * mx
  return { a, b }
}

// Exponential fit y = A exp(B x) via a straight line through (x, ln y). The
// mitigated value is A = exp(intercept). This matches the true decay model, so
// it recovers E0 almost exactly — the payoff the student should notice.
function expFit(xs, ys) {
  const logy = ys.map((v) => Math.log(Math.max(v, 1e-9)))
  const { a, b } = linearFit(xs, logy)
  return { A: Math.exp(a), B: b }
}

function ZNEPanel() {
  const [gamma, setGamma] = useState(0.28) // noise strength Gamma
  const [folds, setFolds] = useState({ 1: true, 3: true, 5: true, 7: false })
  const [model, setModel] = useState('exp') // 'linear' | 'exp'

  const lambdas = [1, 3, 5, 7].filter((l) => folds[l])
  const points = lambdas.map((l) => ({ l, e: measure(gamma, l) }))

  const fit = useMemo(() => {
    if (points.length < 2) return null
    const xs = points.map((p) => p.l)
    const ys = points.map((p) => p.e)
    if (model === 'linear') {
      const { a, b } = linearFit(xs, ys)
      return { at: (x) => a + b * x, mitigated: a }
    }
    const { A, B } = expFit(xs, ys)
    return { at: (x) => A * Math.exp(B * x), mitigated: A }
  }, [points, model])

  const noisy = measure(gamma, 1)
  const mitigated = fit ? fit.mitigated : noisy
  const errBefore = Math.abs(noisy - E0)
  const errAfter = Math.abs(mitigated - E0)
  const improvement = errBefore > 1e-6 ? (1 - errAfter / errBefore) * 100 : 0

  function toggleFold(l) {
    if (l === 1) return // lambda = 1 (the real run) is always included
    setFolds((prev) => ({ ...prev, [l]: !prev[l] }))
  }

  return (
    <>
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Device noise</span>
          <span className="vqe-bond-readout">Γ = {gamma.toFixed(2)}</span>
        </div>
        <label className="qaoa-slider">
          <span>
            Noise strength Γ
            <strong>{gamma.toFixed(2)}</strong>
          </span>
          <input
            type="range" min="0.05" max="0.6" step="0.01"
            value={gamma} onChange={(e) => setGamma(Number(e.target.value))}
          />
        </label>
        <p className="em-note">
          The observable decays as <code>E(λ) = E₀·e^(−Γλ)</code>. At the real device (λ = 1) the
          noise has already pulled <code>{E0}</code> down to <strong>{noisy.toFixed(3)}</strong>.
        </p>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Noise-scale factors (gate folding)</span>
          <span className="vqe-bond-readout">{lambdas.length} points</span>
        </div>
        <div className="bell-gate-row">
          {[1, 3, 5, 7].map((l) => (
            <button
              key={l}
              type="button"
              className={`bell-toggle${folds[l] ? ' is-on' : ''}`}
              onClick={() => toggleFold(l)}
              aria-pressed={folds[l]}
              disabled={l === 1}
              title={l === 1 ? 'The real run — always measured' : 'Fold gates to amplify noise ×' + l}
            >
              <span className="bell-toggle-label">λ = {l}</span>
              <span className="bell-toggle-sub">{l === 1 ? 'real run' : `fold ×${l}`}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Extrapolation model</span>
        </div>
        <div className="bell-gate-row">
          {[
            { k: 'linear', label: 'Linear', sub: 'straight line' },
            { k: 'exp', label: 'Exponential', sub: 'Richardson-style' },
          ].map((m) => (
            <button
              key={m.k}
              type="button"
              className={`bell-toggle${model === m.k ? ' is-on' : ''}`}
              onClick={() => setModel(m.k)}
              aria-pressed={model === m.k}
            >
              <span className="bell-toggle-label">{m.label}</span>
              <span className="bell-toggle-sub">{m.sub}</span>
            </button>
          ))}
        </div>

        {fit && <ZNEChart points={points} fit={fit} mitigated={mitigated} />}

        <div className="em-stats">
          <div className="em-stat">
            <span className="em-stat-label">True (λ → 0)</span>
            <span className="em-stat-val is-ideal">{E0.toFixed(3)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Noisy (λ = 1)</span>
            <span className="em-stat-val is-noisy">{noisy.toFixed(3)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Mitigated</span>
            <span className="em-stat-val is-mit">{mitigated.toFixed(3)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Error removed</span>
            <span className={`em-stat-val${improvement > 0 ? ' is-good' : ' is-bad'}`}>
              {improvement > 0 ? improvement.toFixed(0) : 0}%
            </span>
          </div>
        </div>
        <p className="em-note">
          {model === 'exp'
            ? 'The exponential fit matches the true decay, so it lands almost exactly on E₀. Try Linear to see it over-shoot.'
            : 'A straight line over-corrects — the real decay is curved, so extrapolating a line past λ = 0 overshoots E₀. Switch to Exponential.'}
          {' '}Add the λ = 7 point or push Γ up and watch the estimate shift.
        </p>
      </div>
    </>
  )
}

function ZNEChart({ points, fit, mitigated }) {
  const W = 620, H = 250, padL = 46, padB = 34, padT = 18, padR = 16
  const xMax = 7.4
  const yMax = 1
  const xOf = (l) => padL + (l / xMax) * (W - padL - padR)
  const yOf = (e) => padT + (1 - e / yMax) * (H - padT - padB)

  // sampled fit curve from lambda = 0 to the last point
  const lastL = Math.max(...points.map((p) => p.l))
  const curve = []
  for (let i = 0; i <= 40; i++) {
    const l = (i / 40) * lastL
    curve.push(`${xOf(l).toFixed(1)},${yOf(fit.at(l)).toFixed(1)}`)
  }
  // dashed continuation back to the axis
  const toAxis = `M${xOf(0)},${yOf(mitigated)} L${xOf(points[0].l)},${yOf(fit.at(points[0].l))}`

  return (
    <div className="vqe-chart" style={{ width: '100%', marginTop: 'var(--space-sm)' }}>
      <span className="vqe-chart-title">Extrapolating the noise back to zero</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Zero-noise extrapolation plot">
        {/* axes */}
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />

        {/* true value reference */}
        <line x1={padL} y1={yOf(E0)} x2={W - padR} y2={yOf(E0)} className="em-ideal-line" />
        <text x={W - padR} y={yOf(E0) - 5} textAnchor="end" className="em-ideal-label">true E₀ = {E0}</text>

        {/* fit curve + dashed extrapolation to the axis */}
        <polyline points={curve.join(' ')} className="em-fit-curve" />
        <path d={toAxis} className="em-fit-dashed" />

        {/* extrapolated point at lambda = 0 */}
        <circle cx={xOf(0)} cy={yOf(mitigated)} r={6} className="em-mit-point" />
        <text x={xOf(0) + 10} y={yOf(mitigated) - 8} className="em-mit-label">{mitigated.toFixed(3)}</text>

        {/* measured points */}
        {points.map((p) => (
          <g key={p.l}>
            <circle cx={xOf(p.l)} cy={yOf(p.e)} r={5} className="em-data-point" />
            <text x={xOf(p.l)} y={H - padB + 15} textAnchor="middle" className="vqe-axis">λ={p.l}</text>
          </g>
        ))}

        {/* y ticks */}
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={padL - 8} y={yOf(v) + 4} textAnchor="end" className="vqe-axis">{v}</text>
        ))}
        <text x={xOf(0)} y={H - padB + 15} textAnchor="middle" className="vqe-axis em-axis-hi">λ=0</text>
      </svg>
    </div>
  )
}

// ---- PEC ------------------------------------------------------------------

// Exact quasi-probability inverse of the single-qubit depolarizing channel with
// error probability p, written over the Pauli operations {I, X, Y, Z}:
//   q_I = (1 + 3/(1-p)) / 4     q_X = q_Y = q_Z = (1 - 1/(1-p)) / 4
// q_X..q_Z are negative — that is the whole reason PEC needs signed sampling.
function pecWeights(p) {
  const inv = 1 / (1 - p)
  const qI = (1 + 3 * inv) / 4
  const qX = (1 - inv) / 4
  return [
    { pauli: 'I', q: qI, sign: qI < 0 ? -1 : 1, flipsZ: false },
    { pauli: 'X', q: qX, sign: qX < 0 ? -1 : 1, flipsZ: true },
    { pauli: 'Y', q: qX, sign: qX < 0 ? -1 : 1, flipsZ: true },
    { pauli: 'Z', q: qX, sign: qX < 0 ? -1 : 1, flipsZ: false },
  ]
}

function PECPanel() {
  const [p, setP] = useState(0.15)
  const [shots, setShots] = useState(2000)
  const [run, setRun] = useState(null) // { trace: number[], estimate, stderr }

  const weights = useMemo(() => pecWeights(p), [p])
  const gamma = weights.reduce((s, w) => s + Math.abs(w.q), 0) // sampling overhead
  const noisy = (1 - p) * E0 // depolarizing shrinks <Z> by (1-p)
  const maxAbs = Math.max(...weights.map((w) => Math.abs(w.q)))

  function sample() {
    const cum = []
    let acc = 0
    for (const w of weights) { acc += Math.abs(w.q) / gamma; cum.push(acc) }
    const pPlus = (1 + noisy) / 2 // P(Z = +1) on the noisy device
    const trace = []
    let sum = 0
    let sumSq = 0
    for (let k = 1; k <= shots; k++) {
      // pick a recovery Pauli with probability |q_j| / gamma
      const r = Math.random()
      let j = 0
      while (j < cum.length - 1 && r > cum[j]) j++
      const w = weights[j]
      let z = Math.random() < pPlus ? 1 : -1 // single noisy Z shot
      if (w.flipsZ) z = -z // X, Y anticommute with Z -> flip the outcome
      const val = gamma * w.sign * z // signed, overhead-scaled estimator
      sum += val
      sumSq += val * val
      if (k % Math.max(1, Math.floor(shots / 120)) === 0 || k === shots) {
        trace.push({ k, est: sum / k })
      }
    }
    const mean = sum / shots
    const variance = Math.max(0, sumSq / shots - mean * mean)
    setRun({ trace, estimate: mean, stderr: Math.sqrt(variance / shots) })
  }

  return (
    <>
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Depolarizing noise</span>
          <span className="vqe-bond-readout">p = {p.toFixed(2)}</span>
        </div>
        <label className="qaoa-slider">
          <span>Error probability p<strong>{p.toFixed(2)}</strong></span>
          <input
            type="range" min="0.02" max="0.45" step="0.01"
            value={p} onChange={(e) => { setP(Number(e.target.value)); setRun(null) }}
          />
        </label>
        <p className="em-note">
          The channel <code>D_p(ρ) = (1−p)ρ + p·I/2</code> shrinks <code>⟨Z⟩</code> from{' '}
          <code>{E0}</code> to <strong>{noisy.toFixed(3)}</strong>. To undo it we apply the
          <em> inverse</em> channel — which is not physical, so we sample it with signs.
        </p>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Sigma size={13} style={{ verticalAlign: '-2px' }} /> Quasi-probability decomposition
          </span>
          <span className="vqe-bond-readout">Σ q = 1</span>
        </div>
        <div className="em-bars">
          {weights.map((w) => {
            const h = (Math.abs(w.q) / maxAbs) * 100
            return (
              <div key={w.pauli} className="em-bar-col">
                <div className="em-bar-track">
                  <div
                    className={`em-bar${w.q < 0 ? ' is-neg' : ' is-pos'}`}
                    style={{ height: `${h}%` }}
                  />
                </div>
                <span className="em-bar-val">{w.q >= 0 ? '+' : ''}{w.q.toFixed(2)}</span>
                <span className="em-bar-label">{w.pauli}</span>
              </div>
            )
          })}
        </div>
        <p className="em-note">
          <strong>X, Y and Z weights turn negative</strong> — a physical device cannot apply a
          negative-probability operation, so PEC applies each Pauli with probability{' '}
          <code>|q|/γ</code> and keeps its sign in the average.
        </p>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Scale size={13} style={{ verticalAlign: '-2px' }} /> Sampling overhead
          </span>
        </div>
        <div className="em-stats">
          <div className="em-stat">
            <span className="em-stat-label">Overhead γ = Σ|q|</span>
            <span className="em-stat-val is-mit">{gamma.toFixed(2)}</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Shot cost γ²</span>
            <span className={`em-stat-val${gamma * gamma > 4 ? ' is-bad' : ' is-noisy'}`}>{(gamma * gamma).toFixed(1)}×</span>
          </div>
          <div className="em-stat">
            <span className="em-stat-label">Target ⟨Z⟩</span>
            <span className="em-stat-val is-ideal">{E0.toFixed(3)}</span>
          </div>
        </div>
        <p className="em-note">
          Every extra unit of γ multiplies the shots needed by γ² to hold the same precision. That
          exploding cost is the price of mitigation — and why it only stretches, never replaces,
          fault tolerance.
        </p>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Signed Monte-Carlo estimator</span>
          <span className="vqe-bond-readout">{shots.toLocaleString()} shots</span>
        </div>
        <label className="qaoa-slider">
          <span>Shots<strong>{shots.toLocaleString()}</strong></span>
          <input
            type="range" min="200" max="8000" step="200"
            value={shots} onChange={(e) => setShots(Number(e.target.value))}
          />
        </label>
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={sample}>
            <Play size={16} /> Run the sampler
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={() => setRun(null)} disabled={!run}>
            <RotateCcw size={14} />
          </button>
        </div>

        {run && <PECChart trace={run.trace} noisy={noisy} />}

        {run && (
          <div className="em-stats">
            <div className="em-stat">
              <span className="em-stat-label">Naive noisy</span>
              <span className="em-stat-val is-noisy">{noisy.toFixed(3)}</span>
            </div>
            <div className="em-stat">
              <span className="em-stat-label">PEC estimate</span>
              <span className="em-stat-val is-mit">{run.estimate.toFixed(3)} ± {run.stderr.toFixed(3)}</span>
            </div>
            <div className="em-stat">
              <span className="em-stat-label">True ⟨Z⟩</span>
              <span className="em-stat-val is-ideal">{E0.toFixed(3)}</span>
            </div>
          </div>
        )}
        {run && (
          <p className="em-note">
            The signed average is <strong>unbiased</strong>: it converges to the true {E0}, while the
            naive noisy value stays stuck at {noisy.toFixed(3)}. Raise p and the same shot count gives
            a noisier estimate — that is the γ² overhead biting.
          </p>
        )}
        {!run && (
          <p className="qrng-empty">
            <Activity size={13} style={{ verticalAlign: '-1px' }} /> Press <strong>Run the sampler</strong>{' '}
            to watch the signed estimate crawl back to the ideal value.
          </p>
        )}
      </div>
    </>
  )
}

function PECChart({ trace, noisy }) {
  const W = 620, H = 240, padL = 46, padB = 30, padT = 18, padR = 16
  const kMax = trace[trace.length - 1].k
  const yLo = Math.min(0, noisy, ...trace.map((t) => t.est)) - 0.05
  const yHi = Math.max(1, E0, ...trace.map((t) => t.est)) + 0.05
  const xOf = (k) => padL + (k / kMax) * (W - padL - padR)
  const yOf = (e) => padT + (1 - (e - yLo) / (yHi - yLo)) * (H - padT - padB)
  const path = 'M' + trace.map((t) => `${xOf(t.k).toFixed(1)},${yOf(t.est).toFixed(1)}`).join(' L')

  return (
    <div className="vqe-chart" style={{ width: '100%', marginTop: 'var(--space-sm)' }}>
      <span className="vqe-chart-title">Running signed estimate vs shots</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="PEC convergence plot">
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />

        {/* reference lines */}
        <line x1={padL} y1={yOf(E0)} x2={W - padR} y2={yOf(E0)} className="em-ideal-line" />
        <text x={W - padR} y={yOf(E0) - 5} textAnchor="end" className="em-ideal-label">true {E0}</text>
        <line x1={padL} y1={yOf(noisy)} x2={W - padR} y2={yOf(noisy)} className="em-noisy-line" />
        <text x={W - padR} y={yOf(noisy) + 13} textAnchor="end" className="em-noisy-label">noisy {noisy.toFixed(3)}</text>

        <path d={path} className="em-mc-curve" />

        {/* ticks */}
        <text x={padL - 8} y={yOf(E0) + 4} textAnchor="end" className="vqe-axis">{E0}</text>
        <text x={xOf(kMax)} y={H - padB + 14} textAnchor="middle" className="vqe-axis">{kMax.toLocaleString()}</text>
        <text x={padL} y={H - padB + 14} textAnchor="middle" className="vqe-axis">0</text>
      </svg>
    </div>
  )
}

// ---- shell ----------------------------------------------------------------

export default function ErrorMitigationLab() {
  const [mode, setMode] = useState('zne')

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Today's quantum chips are noisy, so a raw measurement is always biased away from the true
        answer. <strong>Error mitigation</strong> doesn't fix the qubits — it does clever
        post-processing to estimate what a clean device <em>would</em> have said. Explore the two
        workhorse methods below: amplify-and-extrapolate (<strong>ZNE</strong>) and
        invert-the-noise-by-sampling (<strong>PEC</strong>).
      </p>

      <div className="bell-gate-row">
        {[
          { k: 'zne', icon: TrendingUp, label: 'Zero-Noise Extrapolation', sub: 'amplify → extrapolate' },
          { k: 'pec', icon: Dices, label: 'Probabilistic Error Cancellation', sub: 'invert → sample' },
        ].map((m) => {
          const Icon = m.icon
          return (
            <button
              key={m.k}
              type="button"
              className={`bell-toggle${mode === m.k ? ' is-on' : ''}`}
              onClick={() => setMode(m.k)}
              aria-pressed={mode === m.k}
            >
              <span className="bell-toggle-label"><Icon size={13} style={{ verticalAlign: '-2px' }} /> {m.label}</span>
              <span className="bell-toggle-sub">{m.sub}</span>
            </button>
          )
        })}
      </div>

      {mode === 'zne' ? <ZNEPanel /> : <PECPanel />}
    </div>
  )
}
