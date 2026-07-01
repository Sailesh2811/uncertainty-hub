import { useMemo, useState } from 'react'
import { Sparkles, RotateCcw, Wand2, TrendingUp, Coins, Scale, Target } from 'lucide-react'

// Interactive quantum portfolio optimizer (QAOA / VQE).
//
// Mean-variance portfolio selection as a QUBO. For a binary selection
// x_i ∈ {0,1} (asset i in or out) we MINIMIZE the energy
//   E(x) = q · xᵀΣx  −  μᵀx  +  λ (Σ x_i − B)²
// where μ = expected returns, Σ = covariance, q = risk aversion, B = budget
// (how many assets to hold) and λ enforces the budget. This is exactly the
// Ising/QUBO form solved by QAOA and VQE; here every number is recomputed live
// from a real (exact, complex) state-vector simulation of whichever ansatz the
// student picks, and benchmarked against the brute-force optimum (the "exact
// classical eigensolver").

// --- a small synthetic market (decimal returns / volatilities) ----------------
const MARKET = [
  { name: 'TECH', mu: 0.12, sigma: 0.20 },
  { name: 'BANK', mu: 0.09, sigma: 0.15 },
  { name: 'ENRG', mu: 0.10, sigma: 0.25 },
  { name: 'GOLD', mu: 0.05, sigma: 0.12 },
  { name: 'BOND', mu: 0.03, sigma: 0.05 },
  { name: 'REIT', mu: 0.07, sigma: 0.14 },
]

// correlation matrix (symmetric, unit diagonal) — gold/bonds hedge the rest
const CORR = [
  [1.00, 0.55, 0.45, -0.20, -0.30, 0.40],
  [0.55, 1.00, 0.40, -0.10, -0.20, 0.45],
  [0.45, 0.40, 1.00, 0.05, -0.15, 0.30],
  [-0.20, -0.10, 0.05, 1.00, 0.25, 0.00],
  [-0.30, -0.20, -0.15, 0.25, 1.00, -0.05],
  [0.40, 0.45, 0.30, 0.00, -0.05, 1.00],
]

const covOf = (i, j) => CORR[i][j] * MARKET[i].sigma * MARKET[j].sigma

// portfolio statistics for a bitmask x over the active asset indices
function portfolioStats(x, active) {
  let ret = 0
  let variance = 0
  let held = 0
  for (let a = 0; a < active.length; a++) {
    if ((x >> a) & 1) {
      const i = active[a]
      ret += MARKET[i].mu
      held++
      for (let b = 0; b < active.length; b++) {
        if ((x >> b) & 1) variance += covOf(i, active[b])
      }
    }
  }
  return { ret, variance, risk: Math.sqrt(Math.max(variance, 0)), held }
}

// the QUBO energy we minimize
function energyOf(x, active, q, lambda, B) {
  const { ret, variance, held } = portfolioStats(x, active)
  return q * variance - ret + lambda * (held - B) ** 2
}

// --- generic diagonal-cost state-vector engines ------------------------------
// QAOA: start in uniform superposition, alternate cost-phase + RX mixer.
function runQAOA(n, F, gammas, betas) {
  const dim = 1 << n
  const re = new Array(dim)
  const im = new Array(dim)
  const amp0 = 1 / Math.sqrt(dim)
  for (let x = 0; x < dim; x++) { re[x] = amp0; im[x] = 0 }
  for (let layer = 0; layer < gammas.length; layer++) {
    const g = gammas[layer]
    for (let x = 0; x < dim; x++) {
      const ph = g * F[x] // maximize F  →  phase = +gamma * F
      const c = Math.cos(ph), s = Math.sin(ph)
      const r = re[x], ii = im[x]
      re[x] = r * c - ii * s
      im[x] = r * s + ii * c
    }
    const b = betas[layer], cb = Math.cos(b), sb = Math.sin(b)
    for (let q = 0; q < n; q++) {
      const mask = 1 << q
      for (let x = 0; x < dim; x++) {
        if ((x & mask) === 0) {
          const y = x | mask
          const r0 = re[x], i0 = im[x], r1 = re[y], i1 = im[y]
          re[x] = cb * r0 + sb * i1
          im[x] = cb * i0 - sb * r1
          re[y] = cb * r1 + sb * i0
          im[y] = cb * i1 - sb * r0
        }
      }
    }
  }
  const probs = new Array(dim)
  for (let x = 0; x < dim; x++) probs[x] = re[x] * re[x] + im[x] * im[x]
  return probs
}

// VQE: hardware-efficient ansatz RY(θ) · CZ-ring · RY(φ) on |0…0>.
function runVQE(n, thetas, phis) {
  const dim = 1 << n
  const re = new Array(dim).fill(0)
  const im = new Array(dim).fill(0)
  re[0] = 1
  const applyRY = (angles) => {
    for (let q = 0; q < n; q++) {
      const mask = 1 << q
      const c = Math.cos(angles[q] / 2), s = Math.sin(angles[q] / 2)
      for (let x = 0; x < dim; x++) {
        if ((x & mask) === 0) {
          const y = x | mask
          const r0 = re[x], i0 = im[x], r1 = re[y], i1 = im[y]
          re[x] = c * r0 - s * r1
          im[x] = c * i0 - s * i1
          re[y] = s * r0 + c * r1
          im[y] = s * i0 + c * i1
        }
      }
    }
  }
  applyRY(thetas)
  for (let q = 0; q < n; q++) {
    const a = 1 << q, b = 1 << ((q + 1) % n)
    for (let x = 0; x < dim; x++) {
      if ((x & a) && (x & b)) { re[x] = -re[x]; im[x] = -im[x] } // CZ phase
    }
  }
  applyRY(phis)
  const probs = new Array(dim)
  for (let x = 0; x < dim; x++) probs[x] = re[x] * re[x] + im[x] * im[x]
  return probs
}

const expectation = (probs, F) => probs.reduce((s, p, x) => s + p * F[x], 0)

// coordinate-ascent auto-tuner shared by both ansätze
function tuneParams(evalFn, params, ranges) {
  const p = params.slice()
  const GRID = 32
  for (let pass = 0; pass < 5; pass++) {
    for (let k = 0; k < p.length; k++) {
      let best = -Infinity, bestv = p[k]
      for (let t = 0; t < GRID; t++) {
        p[k] = (ranges[k] * t) / GRID
        const v = evalFn(p)
        if (v > best) { best = v; bestv = p[k] }
      }
      p[k] = bestv
    }
  }
  return p
}

export default function QPFinanceLab() {
  const [activeMask, setActiveMask] = useState(0b011111) // which assets are tradable
  const [q, setQ] = useState(2.5) // risk aversion
  const [lambda, setLambda] = useState(1.0) // budget penalty
  const [B, setB] = useState(3) // budget (target # of holdings)
  const [solver, setSolver] = useState('qaoa')
  const [p, setP] = useState(1)
  const [gammas, setGammas] = useState([0.9])
  const [betas, setBetas] = useState([0.5])
  const [vqeParams, setVqeParams] = useState(null) // {thetas, phis}

  const active = useMemo(
    () => MARKET.map((_, i) => i).filter((i) => (activeMask >> i) & 1),
    [activeMask]
  )
  const n = active.length
  const dim = 1 << n

  // energies and the maximize-target F (normalized so QAOA angles behave)
  const { F, energies, eMin, eMax } = useMemo(() => {
    const energies = new Array(dim)
    for (let x = 0; x < dim; x++) energies[x] = energyOf(x, active, q, lambda, B)
    const eMin = Math.min(...energies)
    const eMax = Math.max(...energies)
    const span = Math.max(1e-9, eMax - eMin)
    const F = energies.map((e) => -(e - eMin) / span) // in [-1, 0]
    return { F, energies, eMin, eMax }
  }, [active, q, lambda, B, dim])

  // run the chosen ansatz
  const probs = useMemo(() => {
    if (solver === 'vqe') {
      const tp = vqeParams || { thetas: new Array(n).fill(Math.PI / 2), phis: new Array(n).fill(0) }
      return runVQE(n, tp.thetas.slice(0, n), tp.phis.slice(0, n))
    }
    return runQAOA(n, F, gammas.slice(0, p), betas.slice(0, p))
  }, [solver, vqeParams, n, F, gammas, betas, p])

  // analysis: optimum (exact eigensolver), most-likely portfolio, success prob
  const analysis = useMemo(() => {
    let optX = 0
    for (let x = 1; x < dim; x++) if (energies[x] < energies[optX]) optX = x
    let bestX = 0
    for (let x = 1; x < dim; x++) if (probs[x] > probs[bestX]) bestX = x
    const order = [...Array(dim).keys()].sort((a, c) => probs[c] - probs[a])
    const top = order.slice(0, Math.min(7, dim))
    let probOpt = 0
    for (let x = 0; x < dim; x++) if (Math.abs(energies[x] - energies[optX]) < 1e-9) probOpt += probs[x]
    const expE = probs.reduce((s, pr, x) => s + pr * energies[x], 0)
    return { optX, bestX, top, probOpt, expE }
  }, [dim, energies, probs])

  const optStats = portfolioStats(analysis.optX, active)
  const bestStats = portfolioStats(analysis.bestX, active)
  // approximation ratio in energy terms (1 = matched the exact optimum)
  const ratio = eMax === eMin ? 1 : (eMax - analysis.expE) / (eMax - energies[analysis.optX])

  function setLayers(np) {
    setP(np)
    setGammas((prev) => { const o = prev.slice(0, np); while (o.length < np) o.push(0.9); return o })
    setBetas((prev) => { const o = prev.slice(0, np); while (o.length < np) o.push(0.5); return o })
  }

  function toggleAsset(i) {
    setVqeParams(null)
    setActiveMask((m) => m ^ (1 << i))
  }

  function tune() {
    if (solver === 'vqe') {
      const start = [...new Array(n).fill(Math.PI / 2), ...new Array(n).fill(0)]
      const ranges = new Array(2 * n).fill(2 * Math.PI)
      const best = tuneParams(
        (pp) => expectation(runVQE(n, pp.slice(0, n), pp.slice(n)), F),
        start, ranges
      )
      setVqeParams({ thetas: best.slice(0, n), phis: best.slice(n) })
    } else {
      const start = [...gammas.slice(0, p), ...betas.slice(0, p)]
      const ranges = [...new Array(p).fill(2 * Math.PI), ...new Array(p).fill(Math.PI)]
      const best = tuneParams(
        (pp) => expectation(runQAOA(n, F, pp.slice(0, p), pp.slice(p)), F),
        start, ranges
      )
      setGammas(best.slice(0, p))
      setBetas(best.slice(p))
    }
  }

  function reset() {
    setVqeParams(null)
    setGammas(new Array(p).fill(0.9))
    setBetas(new Array(p).fill(0.5))
  }

  const bitsOf = (x) => active.map((_, a) => (x >> a) & 1)
  const maxProb = Math.max(1e-9, ...analysis.top.map((x) => probs[x]))

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Pick a basket of assets that earns the most return for the least risk — the classic
        <strong> mean-variance</strong> problem, written as a QUBO and solved on a quantum circuit.
        Toggle which assets can trade, set your <strong>risk aversion q</strong>, your{' '}
        <strong>budget B</strong> (how many to hold) and the budget <strong>penalty λ</strong>, then
        let <strong>QAOA</strong> or <strong>VQE</strong> search for the best portfolio and benchmark
        it against the exact classical answer.
      </p>

      {/* Asset universe */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Coins size={13} style={{ verticalAlign: '-2px' }} /> Asset universe — tap to add or remove
          </span>
          <span className="vqe-bond-readout">{n} tradable · {dim} portfolios</span>
        </div>
        <div className="qpf-assets">
          {MARKET.map((asset, i) => {
            const on = (activeMask >> i) & 1
            const held = on && active.length <= 6 && ((analysis.bestX >> active.indexOf(i)) & 1)
            return (
              <button
                key={asset.name}
                type="button"
                className={`qpf-asset${on ? ' is-on' : ''}${held ? ' is-held' : ''}`}
                onClick={() => toggleAsset(i)}
                disabled={!on && n >= 6}
              >
                <span className="qpf-asset-name">{asset.name}</span>
                <span className="qpf-asset-stat">μ {(asset.mu * 100).toFixed(0)}% · σ {(asset.sigma * 100).toFixed(0)}%</span>
                {held ? <span className="qpf-asset-badge">held</span> : null}
              </button>
            )
          })}
        </div>
      </div>

      {/* Live scoreboard */}
      <div className="qaoa-scoreboard">
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Chosen return</span>
          <span className="qaoa-stat-value">{(bestStats.ret * 100).toFixed(1)}%</span>
          <span className="qaoa-stat-sub">{bestStats.held} assets held</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Chosen risk σ</span>
          <span className="qaoa-stat-value">{(bestStats.risk * 100).toFixed(1)}%</span>
          <span className="qaoa-stat-sub">Sharpe {bestStats.risk ? (bestStats.ret / bestStats.risk).toFixed(2) : '—'}</span>
        </div>
        <div className={`qaoa-stat${ratio >= 0.99 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Approximation</span>
          <span className="qaoa-stat-value">{(Math.max(0, ratio) * 100).toFixed(0)}%</span>
          <span className="qaoa-stat-sub">vs exact optimum</span>
        </div>
        <div className={`qaoa-stat${analysis.probOpt >= 0.5 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">P(optimal)</span>
          <span className="qaoa-stat-value">{(analysis.probOpt * 100).toFixed(0)}%</span>
          <span className="qaoa-stat-sub">chance of best basket</span>
        </div>
      </div>

      {/* Risk/return frontier */}
      <FrontierChart
        active={active}
        energies={energies}
        bestX={analysis.bestX}
        optX={analysis.optX}
        B={B}
      />

      {/* Constraint controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Scale size={13} style={{ verticalAlign: '-2px' }} /> Objective &amp; budget
          </span>
          <span className="vqe-bond-readout">E = q·σ² − μ·x + λ(Σx − B)²</span>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>Risk aversion q <strong>{q.toFixed(1)}</strong></span>
            <input type="range" min="0" max="6" step="0.1" value={q}
              onChange={(e) => { setVqeParams(null); setQ(Number(e.target.value)) }} />
          </label>
          <label className="qaoa-slider">
            <span>Budget B (hold) <strong>{B}</strong></span>
            <input type="range" min="1" max={Math.max(1, n)} step="1" value={Math.min(B, n)}
              onChange={(e) => { setVqeParams(null); setB(Number(e.target.value)) }} />
          </label>
          <label className="qaoa-slider">
            <span>Budget penalty λ <strong>{lambda.toFixed(1)}</strong></span>
            <input type="range" min="0" max="4" step="0.1" value={lambda}
              onChange={(e) => { setVqeParams(null); setLambda(Number(e.target.value)) }} />
          </label>
        </div>
      </div>

      {/* Solver controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Quantum solver</span>
          <span className="qaoa-layer-pick">
            <button type="button" className={`qaoa-pill${solver === 'qaoa' ? ' is-on' : ''}`} onClick={() => setSolver('qaoa')}>QAOA</button>
            <button type="button" className={`qaoa-pill${solver === 'vqe' ? ' is-on' : ''}`} onClick={() => setSolver('vqe')}>VQE</button>
          </span>
        </div>

        {solver === 'qaoa' ? (
          <>
            <div className="qaoa-layer">
              <span className="qaoa-layer-tag">Depth</span>
              <span className="qaoa-layer-pick">
                {[1, 2, 3].map((np) => (
                  <button key={np} type="button" className={`qaoa-pill${p === np ? ' is-on' : ''}`} onClick={() => setLayers(np)}>p = {np}</button>
                ))}
              </span>
            </div>
            {Array.from({ length: p }, (_, layer) => (
              <div key={layer} className="qaoa-layer">
                <span className="qaoa-layer-tag">Layer {layer + 1}</span>
                <label className="qaoa-slider">
                  <span>γ<sub>{layer + 1}</sub> <strong>{gammas[layer].toFixed(2)}</strong></span>
                  <input type="range" min="0" max={(2 * Math.PI).toFixed(3)} step="0.01" value={gammas[layer]}
                    onChange={(e) => setGammas((prev) => prev.map((g, i) => (i === layer ? Number(e.target.value) : g)))} />
                </label>
                <label className="qaoa-slider">
                  <span>β<sub>{layer + 1}</sub> <strong>{betas[layer].toFixed(2)}</strong></span>
                  <input type="range" min="0" max={Math.PI.toFixed(3)} step="0.01" value={betas[layer]}
                    onChange={(e) => setBetas((prev) => prev.map((b, i) => (i === layer ? Number(e.target.value) : b)))} />
                </label>
              </div>
            ))}
          </>
        ) : (
          <p className="qrng-empty" style={{ marginTop: 0 }}>
            VQE uses a hardware-efficient ansatz (R<sub>y</sub> · CZ-ring · R<sub>y</sub>) with{' '}
            {2 * n} trainable angles. Press <strong>Auto-tune</strong> to optimize them with a
            classical minimizer — the quantum-classical loop at the heart of VQE.
          </p>
        )}

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={tune}>
            <Wand2 size={16} /> Auto-tune {solver.toUpperCase()}
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* Most-likely portfolios */}
      <div className="qrng-histogram">
        <div className="qrng-hist-head">
          <span className="qrng-stream-label">Most likely portfolios</span>
          <span className={`qrng-uniformity${analysis.bestX === analysis.optX ? ' is-good' : ' is-biased'}`}>
            <Target size={12} style={{ verticalAlign: '-1px' }} />{' '}
            {analysis.bestX === analysis.optX ? 'Found the optimal basket' : 'Not optimal yet — tune more'}
          </span>
        </div>
        <div className="bell-amps">
          {analysis.top.map((x) => {
            const isOpt = Math.abs(energies[x] - energies[analysis.optX]) < 1e-9
            const st = portfolioStats(x, active)
            const names = active.filter((_, a) => (x >> a) & 1).map((i) => MARKET[i].name).join(' ') || '∅'
            return (
              <div key={x} className="bell-amp-row">
                <span className="bell-amp-ket" style={isOpt ? { color: 'var(--_level-color)' } : undefined}>
                  {bitsOf(x).join('')}
                </span>
                <span className="bell-amp-track">
                  <span className="bell-amp-fill" style={{ width: `${(probs[x] / maxProb) * 100}%`, ...(isOpt ? { background: 'var(--_level-color)' } : {}) }} />
                </span>
                <span className="bell-amp-val">{names} · {(probs[x] * 100).toFixed(1)}%</span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="qrng-empty">
        <Sparkles size={13} style={{ verticalAlign: '-1px' }} /> The <strong>exact optimum</strong> here
        holds <strong>{active.filter((_, a) => (analysis.optX >> a) & 1).map((i) => MARKET[i].name).join(', ') || 'nothing'}</strong>{' '}
        ({(optStats.ret * 100).toFixed(1)}% return, {(optStats.risk * 100).toFixed(1)}% risk). Raise{' '}
        <strong>q</strong> and watch the optimizer flee to GOLD/BOND; lower it and it chases TECH/ENRG.
        Then compare how close QAOA and VQE get to that optimum.
      </p>
    </div>
  )
}

// ---- risk/return scatter with the efficient frontier --------------------------
function FrontierChart({ active, energies, bestX, optX, B }) {
  const n = active.length
  const dim = 1 << n
  const W = 620, H = 230, padL = 44, padB = 34, padT = 14
  const pts = []
  for (let x = 1; x < dim; x++) {
    const st = portfolioStats(x, active)
    pts.push({ x, risk: st.risk, ret: st.ret, held: st.held })
  }
  const risks = pts.map((p) => p.risk)
  const rets = pts.map((p) => p.ret)
  const rMin = 0, rMax = Math.max(...risks) * 1.08 || 1
  const yMin = 0, yMax = Math.max(...rets) * 1.08 || 1
  const xOf = (r) => padL + ((r - rMin) / (rMax - rMin)) * (W - padL - 12)
  const yOf = (v) => H - padB - ((v - yMin) / (yMax - yMin)) * (H - padT - padB)

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <span className="vqe-chart-title"><TrendingUp size={12} style={{ verticalAlign: '-1px' }} /> Risk vs return — every portfolio</span>
      <svg viewBox={`0 0 ${W} ${H}`} className="qpf-frontier" role="img" aria-label="Risk versus return scatter">
        <line x1={padL} y1={H - padB} x2={W - 8} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        {pts.map((p) => {
          const isOpt = p.x === optX
          const isBest = p.x === bestX
          const feasible = p.held === B
          return (
            <circle
              key={p.x}
              cx={xOf(p.risk)} cy={yOf(p.ret)}
              r={isOpt ? 7 : isBest ? 6 : 3}
              className={`qpf-pt${isOpt ? ' is-opt' : ''}${isBest ? ' is-best' : ''}${feasible ? ' is-feasible' : ''}`}
            />
          )
        })}
        <text x={W - 8} y={H - 8} className="vqe-axis" textAnchor="end">risk σ →</text>
        <text x={padL + 4} y={padT + 6} className="vqe-axis">return μ ↑</text>
      </svg>
      <div className="qaoa-legend" style={{ paddingLeft: 4 }}>
        <span><span className="qpf-key is-opt" /> Exact optimum</span>
        <span><span className="qpf-key is-best" /> Quantum pick</span>
        <span><span className="qpf-key is-feasible" /> On budget (B = {B})</span>
      </div>
    </div>
  )
}
