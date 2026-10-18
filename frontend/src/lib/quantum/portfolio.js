// Portfolio selection as a QUBO, an Ising Hamiltonian and a QAOA circuit.
//
// The project this serves claimed QAOA "found the budgeted optimum" when the
// optimum came out with probability 0.124, and picking one of the six baskets
// that meet the budget at random gives 0.167. Its last step could not pass at
// all. Everything here is measured against that random-feasible baseline and
// against brute force, which for these sizes is instant.
//
// Conventions, shared with the code track
// (backend/content/projects/portfolio-optimization-quantum-finance.json):
//   - x_i = 1 means asset i is held; basis index k has x_i = (k >> i) & 1, so
//     asset 0 is qubit 0, Qiskit's little-endian order;
//   - E(x) = q x^T S x - mu^T x + lam (sum x - B)^2, minimised;
//   - x_i = (1 - Z_i)/2 gives E = c + sum_i h_i Z_i + sum_{i<j} J_ij Z_i Z_j;
//   - QAOA applies exp(-i gamma H / s) then exp(-i beta sum X), with
//     s = sum|h| + sum|J| so gamma lives in [0, pi] whatever the market;
//     in gates that is RZ(2 gamma h_i / s) and RZZ(2 gamma J_ij / s), then
//     RX(2 beta), exactly as Qiskit defines them.
//   - The XY mixer is exp(-i beta (X_i X_j + Y_i Y_j)/2) around a ring, which
//     swaps a held asset for an unheld one and so never leaves the budget.

/* ── The market ─────────────────────────────────────────── */

// Annual expected return and volatility; correlations below. Gold and bonds
// hedge the rest, which is what makes the risk term interesting.
export const MARKET = [
  { name: 'TECH', mu: 0.12, sigma: 0.20 },
  { name: 'BANK', mu: 0.09, sigma: 0.15 },
  { name: 'ENRG', mu: 0.10, sigma: 0.25 },
  { name: 'GOLD', mu: 0.05, sigma: 0.12 },
  { name: 'BOND', mu: 0.03, sigma: 0.05 },
  { name: 'REIT', mu: 0.07, sigma: 0.14 },
]

export const CORR = [
  [1.00, 0.50, 0.40, -0.20, -0.30, 0.40],
  [0.50, 1.00, 0.40, -0.10, -0.20, 0.45],
  [0.40, 0.40, 1.00, 0.00, -0.15, 0.30],
  [-0.20, -0.10, 0.00, 1.00, 0.25, 0.00],
  [-0.30, -0.20, -0.15, 0.25, 1.00, -0.05],
  [0.40, 0.45, 0.30, 0.00, -0.05, 1.00],
]

/** Returns and covariance for a subset of the market, by index. */
export function marketOf(indices) {
  const mu = indices.map((i) => MARKET[i].mu)
  const cov = indices.map((i) => indices.map((j) => CORR[i][j] * MARKET[i].sigma * MARKET[j].sigma))
  return { mu, cov, names: indices.map((i) => MARKET[i].name) }
}

export const bitsOf = (k, n) => Array.from({ length: n }, (_, i) => (k >> i) & 1)
export const weight = (k) => { let c = 0; for (let x = k; x; x >>= 1) c += x & 1; return c }

export function stats(k, { mu, cov }) {
  const x = bitsOf(k, mu.length)
  let ret = 0
  let variance = 0
  for (let i = 0; i < x.length; i += 1) {
    if (!x[i]) continue
    ret += mu[i]
    for (let j = 0; j < x.length; j += 1) if (x[j]) variance += cov[i][j]
  }
  return { ret, variance, risk: Math.sqrt(Math.max(0, variance)), held: weight(k) }
}

/** The QUBO energy of basket k. */
export function energy(k, market, { q, lam, B }) {
  const { ret, variance, held } = stats(k, market)
  return q * variance - ret + lam * (held - B) ** 2
}

export function energies(market, params) {
  const n = market.mu.length
  return Float64Array.from({ length: 2 ** n }, (_, k) => energy(k, market, params))
}

export function binomial(n, k) {
  let r = 1
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i
  return Math.round(r)
}

/**
 * Brute force: the exact optimum, and the optimum among baskets that meet the
 * budget. They differ exactly when the penalty is too weak to do its job.
 */
export function bruteForce(market, params) {
  const E = energies(market, params)
  let best = 0
  let bestFeasible = -1
  for (let k = 0; k < E.length; k += 1) {
    if (E[k] < E[best]) best = k
    if (weight(k) === params.B && (bestFeasible < 0 || E[k] < E[bestFeasible])) bestFeasible = k
  }
  return { best, bestFeasible, E, feasibleCount: binomial(market.mu.length, params.B) }
}

/**
 * A classical baseline anyone would try first: add assets one at a time,
 * each time the one that lowers the mean-variance objective most, until the
 * budget is met. Not guaranteed optimal; often is.
 */
export function greedy(market, { q, B }) {
  let k = 0
  for (let step = 0; step < B; step += 1) {
    let choice = -1
    let value = Infinity
    for (let i = 0; i < market.mu.length; i += 1) {
      if ((k >> i) & 1) continue
      const trial = k | (1 << i)
      const { ret, variance } = stats(trial, market)
      const v = q * variance - ret
      if (v < value) { value = v; choice = i }
    }
    k |= 1 << choice
  }
  return k
}

/**
 * The smallest penalty for which the unconstrained optimum meets the budget.
 * Raising lam only lifts the baskets that break the budget, so feasibility is
 * monotone in lam and bisection finds the threshold exactly. Below it the
 * QUBO's answer is a basket you are not allowed to hold; far above it the
 * penalty dwarfs the returns and risks the optimiser is meant to trade.
 */
export function minimalPenalty(market, { q, B }, hi = 10) {
  const ok = (lam) => weight(bruteForce(market, { q, lam, B }).best) === B
  if (ok(0)) return 0
  let lo = 0
  for (let it = 0; it < 50; it += 1) {
    const mid = (lo + hi) / 2
    if (ok(mid)) hi = mid
    else lo = mid
  }
  return hi
}

/* ── QUBO to Ising ──────────────────────────────────────── */

/**
 * Substitute x_i = (1 - Z_i)/2. Returns the constant, the fields h and the
 * couplings J (upper triangle), such that for every basket
 *   E(k) = c + sum_i h_i z_i + sum_{i<j} J_ij z_i z_j,  z_i = 1 - 2 x_i.
 */
export function ising(market, { q, lam, B }) {
  const n = market.mu.length
  // QUBO as E = sum_{ij} Q_ij x_i x_j + sum_i L_i x_i + const, Q symmetric.
  const Q = market.cov.map((row) => row.map((v) => q * v))
  const L = market.mu.map((m) => -m)
  // lam (sum x - B)^2 = lam sum_{ij} x_i x_j - 2 lam B sum x + lam B^2
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) Q[i][j] += lam
    L[i] -= 2 * lam * B
  }
  let c = lam * B * B
  const h = new Array(n).fill(0)
  const J = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n; i += 1) {
    // x_i^2 = x_i
    const d = Q[i][i]
    c += (d + L[i]) / 2
    h[i] -= (d + L[i]) / 2
    for (let j = i + 1; j < n; j += 1) {
      const w = Q[i][j] + Q[j][i]   // x_i x_j = (1 - z_i - z_j + z_i z_j) / 4
      c += w / 4
      h[i] -= w / 4
      h[j] -= w / 4
      J[i][j] += w / 4
    }
  }
  return { c, h, J }
}

export function isingEnergy({ c, h, J }, k) {
  const n = h.length
  const z = bitsOf(k, n).map((x) => 1 - 2 * x)
  let e = c
  for (let i = 0; i < n; i += 1) {
    e += h[i] * z[i]
    for (let j = i + 1; j < n; j += 1) e += J[i][j] * z[i] * z[j]
  }
  return e
}

/** The norm bound used to put gamma on a fixed scale. */
export function scaleOf({ h, J }) {
  let s = 0
  for (let i = 0; i < h.length; i += 1) {
    s += Math.abs(h[i])
    for (let j = i + 1; j < h.length; j += 1) s += Math.abs(J[i][j])
  }
  return s || 1
}

/* ── QAOA ───────────────────────────────────────────────── */

function mixX(re, im, n, beta) {
  const c = Math.cos(beta)
  const s = Math.sin(beta)
  for (let q = 0; q < n; q += 1) {
    const bit = 1 << q
    for (let x = 0; x < re.length; x += 1) {
      if (x & bit) continue
      const y = x | bit
      const r0 = re[x]; const i0 = im[x]; const r1 = re[y]; const i1 = im[y]
      // RX(2 beta) = cos(beta) I - i sin(beta) X
      re[x] = c * r0 + s * i1; im[x] = c * i0 - s * r1
      re[y] = c * r1 + s * i0; im[y] = c * i1 - s * r0
    }
  }
}

// exp(-i beta (XX + YY)/2) on one pair: rotates |01> into |10> and back.
function mixXYPair(re, im, a, b, beta) {
  const ab = 1 << a
  const bb = 1 << b
  const c = Math.cos(beta)
  const s = Math.sin(beta)
  for (let x = 0; x < re.length; x += 1) {
    if (!(x & ab) || (x & bb)) continue
    const y = (x & ~ab) | bb
    const r0 = re[x]; const i0 = im[x]; const r1 = re[y]; const i1 = im[y]
    re[x] = c * r0 + s * i1; im[x] = c * i0 - s * r1
    re[y] = c * r1 + s * i0; im[y] = c * i1 - s * r0
  }
}

function mixXY(re, im, n, beta) {
  // Odd then even pairs round the ring, the usual way to Trotterise it.
  const pairs = []
  for (let i = 0; i < n; i += 2) if (i + 1 < n) pairs.push([i, i + 1])
  for (let i = 1; i < n; i += 2) pairs.push([i, (i + 1) % n])
  if (n > 2 && n % 2 === 1) pairs.push([n - 1, 0])
  for (const [a, b] of pairs) mixXYPair(re, im, a, b, beta)
}

/** The ring pairs the XY mixer touches, so its gate count can be taken. */
export function xyPairs(n) {
  const pairs = []
  for (let i = 0; i < n; i += 2) if (i + 1 < n) pairs.push([i, i + 1])
  for (let i = 1; i < n; i += 2) pairs.push([i, (i + 1) % n])
  if (n > 2 && n % 2 === 1) pairs.push([n - 1, 0])
  return pairs.filter(([a, b]) => a !== b)
}

/**
 * QAOA's output distribution.
 *
 * mixer 'x': start in |+>^n, cost then RX mixer, budget enforced only by the
 * penalty. mixer 'xy': start in the Dicke state and use the XY mixer, which
 * conserves the number held, so every shot meets the budget and the penalty
 * is not needed at all. Starting instead from one feasible basket does not
 * work: one round of ring swaps from |0011> reaches only four of the six
 * feasible baskets, and the optimum for the code track's market is not one.
 */
export function qaoaProbs(model, gammas, betas, { mixer = 'x', B = 0 } = {}) {
  const { h, J } = model
  const n = h.length
  const dim = 2 ** n
  const s = scaleOf(model)
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  if (mixer === 'xy') {
    // The Dicke state: every basket that meets the budget, equally weighted.
    // It starts exactly at the random-feasible baseline, so anything QAOA
    // adds is visible as a rise above it.
    const amp = 1 / Math.sqrt(binomial(n, B))
    for (let k = 0; k < dim; k += 1) if (weight(k) === B) re[k] = amp
  } else re.fill(1 / Math.sqrt(dim))
  const phase = Float64Array.from({ length: dim }, (_, k) => isingEnergy({ c: 0, h, J }, k) / s)
  for (let l = 0; l < gammas.length; l += 1) {
    for (let k = 0; k < dim; k += 1) {
      const a = -gammas[l] * phase[k]
      const c = Math.cos(a); const sn = Math.sin(a)
      const r = re[k]; const i = im[k]
      re[k] = r * c - i * sn; im[k] = r * sn + i * c
    }
    if (mixer === 'xy') mixXY(re, im, n, betas[l])
    else mixX(re, im, n, betas[l])
  }
  return Float64Array.from({ length: dim }, (_, k) => re[k] * re[k] + im[k] * im[k])
}

export const expectation = (probs, E) => probs.reduce((acc, p, k) => acc + p * E[k], 0)

/**
 * Tune the angles, building up one layer at a time.
 *
 * Depth p starts from the tuned depth p - 1 plus a new layer, whose angles are
 * chosen on a grid with the earlier layers held; then every angle is refined
 * by coordinate search. Setting the new layer to zero reproduces depth p - 1
 * exactly, so the expected energy can only go down as layers are added. The
 * chance of the optimum can still go down: the tuner minimises the average
 * energy, which is not the same target. Deterministic, so a test and the lab
 * agree on what tuned means.
 */
export function tune(model, E, p, { mixer = 'x', B = 0, grid = 24, passes = 4 } = {}) {
  const f = (gs, bs) => expectation(qaoaProbs(model, gs, bs, { mixer, B }), E)
  const gs = []
  const bs = []
  let best = f(gs, bs)
  for (let layer = 0; layer < p; layer += 1) {
    let g0 = 0
    let b0 = 0
    let layerBest = best
    for (let a = 0; a <= grid; a += 1) {
      for (let b = 0; b <= grid; b += 1) {
        const g = (Math.PI * a) / grid
        const bb = (Math.PI * b) / (2 * grid)
        const v = f([...gs, g], [...bs, bb])
        if (v < layerBest - 1e-12) { layerBest = v; g0 = g; b0 = bb }
      }
    }
    gs.push(g0)
    bs.push(b0)
    best = layerBest
    let step = Math.PI / grid
    for (let pass = 0; pass < passes; pass += 1) {
      for (let l = 0; l < gs.length; l += 1) {
        for (const arr of [gs, bs]) {
          for (const d of [-2, -1, 1, 2]) {
            const old = arr[l]
            arr[l] = old + d * step
            const v = f(gs, bs)
            if (v < best - 1e-12) best = v
            else arr[l] = old
          }
        }
      }
      step /= 2
    }
  }
  return { gammas: gs, betas: bs, value: best }
}

/* ── What it costs ──────────────────────────────────────── */

// Measured with Qiskit 2.4 (basis cx, rz, sx, x; optimisation level 1):
// one all-to-all layer of RZZ routed onto a line of n qubits by the SABRE
// router, and generic StatePreparation of the Dicke state. Routing is a
// heuristic, not a formula, so these are data and the lab says so.
export const MEASURED = {
  lineLayerCx: { 4: 17, 5: 30, 6: 59 },
  dickeCx: { 4: 11, 5: 26, 6: 57 },
}

/**
 * Two-qubit gates for p layers, before routing. Every coupled pair needs an
 * RZZ, two CNOTs, and the budget penalty couples every pair. The XY mixer is
 * one XX+YY gate per ring pair, two CNOTs each, plus the Dicke preparation.
 * Checked against Qiskit: 24 CNOTs for two penalty layers on four assets, and
 * 51 for two XY layers with the Dicke state.
 */
export function circuitCost(model, { mixer = 'x', p = 1 } = {}) {
  const n = model.h.length
  let couplings = 0
  for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) if (Math.abs(model.J[i][j]) > 1e-12) couplings += 1
  const costCx = 2 * couplings
  const mixCx = mixer === 'xy' ? 2 * xyPairs(n).length : 0
  const prepCx = mixer === 'xy' ? (MEASURED.dickeCx[n] ?? null) : 0
  const line = MEASURED.lineLayerCx[n] ?? null
  return {
    couplings,
    costCx,
    mixCx,
    prepCx,
    cx: p * (costCx + mixCx) + (prepCx || 0),
    lineLayerCx: line,
  }
}

/**
 * The noisy distribution, as a global depolarising model: with probability F
 * no two-qubit gate failed and the ideal distribution comes out, otherwise
 * the register is uniformly random. F = (1 - 15p/16)^cx, Qiskit's convention.
 * For the XY mixer the random outcome is not confined to the budget, because
 * a real error breaks the conservation the mixer relies on.
 *
 * Which way it errs: pessimistic. An error late in the circuit, or one that
 * lands on a qubit already in its final state, often leaves the outcome
 * right, and this model counts every error as a total loss. The code track
 * measures how pessimistic against Aer.
 */
export function noisyProbs(ideal, cx, p2) {
  const F = (1 - (15 * p2) / 16) ** cx
  const flat = (1 - F) / ideal.length
  return { probs: Float64Array.from(ideal, (v) => F * v + flat), fidelity: F }
}

/** mulberry32, so tests can seed. */
export function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let x = t
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
