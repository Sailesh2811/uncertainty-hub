/**
 * Optimisation in Practice: the module behind the last lesson of the
 * Optimization Problems elective (AICTE: "Applications: portfolio
 * optimisation, TSP, capacity planning").
 *
 * Four problems, each solved exactly first so every other solver can be
 * judged against the true answer:
 *
 *  - Portfolio, continuous: Markowitz mean-variance with a budget, solved by
 *    its KKT linear system, and the efficient frontier in closed form.
 *  - Portfolio, binary: hold exactly B assets. The QUBO, its penalty, and the
 *    QAOA runs all come from lib/quantum/portfolio.js, the module the
 *    portfolio-optimization-quantum-finance project uses, so the lesson and
 *    the capstone quote one market and one set of conventions.
 *  - TSP: a handful of cities, exact by enumeration, the 2-opt heuristic, and
 *    the n² binary-variable QUBO with its two penalty terms, sampled by
 *    simulated annealing to show how the penalty weight decides feasibility.
 *  - Capacity planning: which facilities to open and which customer each
 *    serves, a small mixed-integer model solved exactly by enumeration.
 *
 * Simulated annealing is the classical baseline throughout: seeded with
 * mulberry32 so a test, a figure and the lab draw the same runs.
 */
import {
  marketOf, energies, bruteForce, greedy, minimalPenalty, ising, isingEnergy, qaoaProbs, tune, expectation,
  bitsOf, weight, stats, mulberry32,
} from '../quantum/portfolio.js'

export { mulberry32 }

// ── small linear algebra ──────────────────────────────────────────────────

/** Solve A x = b by Gaussian elimination with partial pivoting. */
export function solve(A, b) {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let r = c + 1; r < n; r += 1) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r += 1) {
      if (r === c) continue
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k += 1) M[r][k] -= f * M[c][k]
    }
  }
  return M.map((row, i) => row[n] / row[i])
}

const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const matVec = (M, v) => M.map((row) => dot(row, v))

// ── portfolio, continuous ─────────────────────────────────────────────────

/** The four assets of the continuous problem: TECH, BANK, GOLD, BOND. */
export const CONT_ASSETS = [0, 1, 3, 4]
export const CONT = marketOf(CONT_ASSETS)

/** Variance and return of weights w. */
export function portfolioStats(w, { mu, cov }) {
  const variance = dot(w, matVec(cov, w))
  return { ret: dot(w, mu), variance, risk: Math.sqrt(Math.max(0, variance)) }
}

/**
 * Markowitz with a budget: minimise q wᵀΣw − μᵀw subject to Σw = 1.
 * KKT: 2qΣw − μ + ν1 = 0 and 1ᵀw = 1, one linear system of n + 1 equations.
 * Short positions (negative weights) are allowed; the text says so.
 */
export function markowitz(q, { mu, cov } = CONT) {
  const n = mu.length
  const A = []
  for (let i = 0; i < n; i += 1) A.push([...cov[i].map((v) => 2 * q * v), 1])
  A.push([...new Array(n).fill(1), 0])
  const x = solve(A, [...mu, 1])
  const w = x.slice(0, n)
  return { w, nu: x[n], ...portfolioStats(w, { mu, cov }) }
}

/**
 * The frontier constants: with S = Σ⁻¹, a = 1ᵀS1, b = 1ᵀSμ, c = μᵀSμ and
 * d = ac − b², the least variance at target return r is (a r² − 2 b r + c)/d.
 * The global minimum variance portfolio has return b/a and variance 1/a.
 */
export function frontierConstants({ mu, cov } = CONT) {
  const n = mu.length
  const ones = new Array(n).fill(1)
  const S1 = solve(cov, ones)
  const Smu = solve(cov, mu)
  const a = dot(ones, S1)
  const b = dot(ones, Smu)
  const c = dot(mu, Smu)
  return { a, b, c, d: a * c - b * b, minVarWeights: S1.map((v) => v / a) }
}

/** Least risk (standard deviation) at target return r. */
export function frontierRisk(r, market = CONT) {
  const { a, b, c, d } = frontierConstants(market)
  return Math.sqrt((a * r * r - 2 * b * r + c) / d)
}

/** Weights of the frontier portfolio at target return r. */
export function frontierWeights(r, { mu, cov } = CONT) {
  const n = mu.length
  // rows: 2Σw − λ1 − ρμ = 0 written as [2Σ | −1 | −μ]
  const M = []
  for (let i = 0; i < n; i += 1) M.push([...cov[i].map((v) => 2 * v), -1, -mu[i]])
  M.push([...new Array(n).fill(1), 0, 0])
  M.push([...mu, 0, 0])
  const x = solve(M, [...new Array(n).fill(0), 1, r])
  return x.slice(0, n)
}

// ── portfolio, binary: hold exactly B of five ─────────────────────────────

export const FIVE = marketOf([0, 1, 2, 3, 4])
export const CARD = { q: 2.5, B: 2 }
export const PENALTIES = [0.01, 0.03, 0.1, 1]

/** Names of the assets in basket k. */
export const basketNames = (k, market = FIVE) => market.names.filter((_, i) => (k >> i) & 1)

/** Exact answer, the smallest working penalty, and the greedy baseline. */
export function cardinalitySolve(lam, { q, B } = CARD, market = FIVE) {
  const bf = bruteForce(market, { q, lam, B })
  return {
    ...bf,
    feasibleBest: weight(bf.best) === B,
    minimalLam: minimalPenalty(market, { q, B }),
    greedy: greedy(market, { q, B }),
  }
}

/**
 * Approximation ratio for a minimisation: (Emax − ⟨E⟩)/(Emax − Emin), so 1
 * means always the optimum and 0 means always the worst bitstring. Taken
 * over all 2ⁿ bitstrings, budget breakers included.
 */
export function approxRatio(meanE, E) {
  let lo = Infinity
  let hi = -Infinity
  for (const e of E) { if (e < lo) lo = e; if (e > hi) hi = e }
  return (hi - meanE) / (hi - lo)
}

const qaoaCache = new Map()

/**
 * QAOA at depth p on the cardinality QUBO, tuned with the portfolio
 * module's own tuner. mixer 'x' keeps the penalty; 'xy' starts in the Dicke
 * state and never leaves the budget. Returns the chance of the optimum, the
 * chance of a basket that meets the budget, the mean energy and the ratio.
 */
export function qaoaRun(lam, p, mixer = 'x', { q, B } = CARD, market = FIVE) {
  const key = `${lam}|${p}|${mixer}|${q}|${B}`
  if (qaoaCache.has(key)) return qaoaCache.get(key)
  const bf = bruteForce(market, { q, lam, B })
  const model = ising(market, { q, lam, B })
  const t = tune(model, bf.E, p, { mixer, B })
  const probs = qaoaProbs(model, t.gammas, t.betas, { mixer, B })
  let feasible = 0
  for (let k = 0; k < probs.length; k += 1) if (weight(k) === B) feasible += probs[k]
  const mean = expectation(probs, bf.E)
  const out = {
    probs,
    pBest: probs[bf.bestFeasible],
    feasible,
    mean,
    ratio: approxRatio(mean, bf.E),
    gammas: t.gammas,
    betas: t.betas,
  }
  qaoaCache.set(key, out)
  return out
}

/** Chance that at least one of `shots` samples is the optimum. */
export const hitWithin = (pBest, shots) => 1 - (1 - pBest) ** shots

/** Shots needed to see the optimum at least once with probability `target`. */
export function shotsFor(pBest, target = 0.99) {
  if (pBest >= 1) return 1
  if (pBest <= 0) return Infinity
  return Math.ceil(Math.log(1 - target) / Math.log(1 - pBest))
}

/** Chance a uniformly random basket of the right size is the optimum. */
export const randomFeasibleChance = (n, B) => 1 / binom(n, B)

function binom(n, k) {
  let r = 1
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i
  return Math.round(r)
}

// ── QUBO, Ising, and simulated annealing ──────────────────────────────────

/** E(x) = Σ_i Σ_j Q[i][j] x_i x_j + offset, for a bit array. */
export function quboValue(Q, x, offset = 0) {
  let e = offset
  for (let i = 0; i < x.length; i += 1) {
    if (!x[i]) continue
    for (let j = 0; j < x.length; j += 1) if (x[j]) e += Q[i][j]
  }
  return e
}

/**
 * x_i = (1 − z_i)/2 turns a QUBO into an Ising energy c + Σ h_i z_i +
 * Σ_{i<j} J_ij z_i z_j, with z_i = ±1.
 */
export function quboToIsing(Q, offset = 0) {
  const n = Q.length
  let c = offset
  const h = new Array(n).fill(0)
  const J = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n; i += 1) {
    c += Q[i][i] / 2
    h[i] -= Q[i][i] / 2
    for (let j = i + 1; j < n; j += 1) {
      const w = Q[i][j] + Q[j][i]
      c += w / 4
      h[i] -= w / 4
      h[j] -= w / 4
      J[i][j] += w / 4
    }
  }
  return { c, h, J }
}

export function isingValue({ c, h, J }, z) {
  let e = c
  for (let i = 0; i < z.length; i += 1) {
    e += h[i] * z[i]
    for (let j = i + 1; j < z.length; j += 1) e += J[i][j] * z[i] * z[j]
  }
  return e
}

/**
 * Simulated annealing on a QUBO: single bit flips, Metropolis acceptance,
 * temperature falling geometrically from T0 to T1 over `sweeps` sweeps.
 * Returns the last state and its energy.
 */
export function anneal(Q, { sweeps = 200, T0 = 10, T1 = 0.05, rng }) {
  const n = Q.length
  const x = Array.from({ length: n }, () => (rng() < 0.5 ? 1 : 0))
  // local field f_k = Σ_{j≠k} (Q_kj + Q_jk) x_j
  const sym = Q.map((row, i) => row.map((v, j) => (i === j ? 0 : v + Q[j][i])))
  const field = sym.map((row) => dot(row, x))
  for (let s = 0; s < sweeps; s += 1) {
    const T = T0 * (T1 / T0) ** (s / Math.max(1, sweeps - 1))
    for (let k = 0; k < n; k += 1) {
      const d = (1 - 2 * x[k]) * (Q[k][k] + field[k])
      if (d <= 0 || rng() < Math.exp(-d / T)) {
        const delta = 1 - 2 * x[k]
        x[k] ^= 1
        for (let j = 0; j < n; j += 1) field[j] += sym[j][k] * delta
      }
    }
  }
  return { x, energy: quboValue(Q, x) }
}

/** The cardinality QUBO as a matrix, offset λB² left out. */
export function cardinalityQubo(lam, { q, B } = CARD, market = FIVE) {
  const n = market.mu.length
  const Q = market.cov.map((row) => row.map((v) => q * v + lam))
  for (let i = 0; i < n; i += 1) Q[i][i] += -market.mu[i] - 2 * lam * B
  return { Q, offset: lam * B * B }
}

/** Annealing runs on the cardinality QUBO: how often each lands on the optimum. */
const portfolioCache = new Map()

export function annealPortfolio(lam, runs = 100, seed = 1, opts = {}) {
  const key = `${lam}|${runs}|${seed}|${JSON.stringify(opts)}`
  if (!portfolioCache.has(key)) portfolioCache.set(key, annealPortfolioRaw(lam, runs, seed, opts))
  return portfolioCache.get(key)
}

function annealPortfolioRaw(lam, runs, seed, opts) {
  const { Q } = cardinalityQubo(lam)
  const bf = bruteForce(FIVE, { ...CARD, lam })
  const rng = mulberry32(seed)
  let hits = 0
  let feasible = 0
  for (let r = 0; r < runs; r += 1) {
    const { x } = anneal(Q, { sweeps: 60, T0: 0.5, T1: 0.002, rng, ...opts })
    const k = x.reduce((acc, b, i) => acc | (b << i), 0)
    if (k === bf.bestFeasible) hits += 1
    if (weight(k) === CARD.B) feasible += 1
  }
  return { runs, hits, feasible }
}

// ── TSP ───────────────────────────────────────────────────────────────────

/** n cities in a 10 × 10 square, placed by a seeded generator. */
export function cities(n, seed = 1) {
  const rng = mulberry32(seed * 7919 + n)
  return Array.from({ length: n }, () => [Math.round(rng() * 100) / 10, Math.round(rng() * 100) / 10])
}

export function distances(pts) {
  return pts.map((a) => pts.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))
}

export function tourLength(tour, D) {
  let s = 0
  for (let i = 0; i < tour.length; i += 1) s += D[tour[i]][tour[(i + 1) % tour.length]]
  return s
}

function permutations(xs) {
  if (xs.length <= 1) return [xs]
  const out = []
  xs.forEach((x, i) => {
    for (const rest of permutations([...xs.slice(0, i), ...xs.slice(i + 1)])) out.push([x, ...rest])
  })
  return out
}

/**
 * Exact TSP by enumeration with city 0 fixed first: (n − 1)! orders, each
 * tour counted twice (once per direction), so (n − 1)!/2 distinct tours.
 */
export function tspExact(D) {
  const n = D.length
  let best = null
  let bestLen = Infinity
  let worstLen = 0
  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1)
  const perms = permutations(rest)
  for (const p of perms) {
    const tour = [0, ...p]
    const L = tourLength(tour, D)
    if (L < bestLen - 1e-12) { bestLen = L; best = tour }
    if (L > worstLen) worstLen = L
  }
  return { tour: best, length: bestLen, worst: worstLen, orders: perms.length, distinct: perms.length / 2 }
}

/** 2-opt: reverse a stretch of the tour whenever that shortens it, until no move helps. */
export function twoOpt(tour, D) {
  const t = [...tour]
  const n = t.length
  let moves = 0
  let improved = true
  while (improved) {
    improved = false
    for (let i = 0; i < n - 1; i += 1) {
      for (let j = i + 2; j < n; j += 1) {
        if (i === 0 && j === n - 1) continue
        const a = t[i]; const b = t[i + 1]; const c = t[j]; const d = t[(j + 1) % n]
        const delta = D[a][c] + D[b][d] - D[a][b] - D[c][d]
        if (delta < -1e-12) {
          let lo = i + 1
          let hi = j
          while (lo < hi) { [t[lo], t[hi]] = [t[hi], t[lo]]; lo += 1; hi -= 1 }
          moves += 1
          improved = true
        }
      }
    }
  }
  return { tour: t, length: tourLength(t, D), moves }
}

/** The tours 2-opt ends on from each of `starts` seeded random starting tours. */
export function twoOptRuns(D, starts = 20, seed = 1) {
  const rng = mulberry32(seed)
  const n = D.length
  const out = []
  for (let s = 0; s < starts; s += 1) {
    const t = Array.from({ length: n }, (_, i) => i)
    for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [t[i], t[j]] = [t[j], t[i]] }
    out.push(twoOpt(t, D).length)
  }
  return out
}

/**
 * The TSP QUBO of Lucas (2014), variables x[i][t] = city i at stop t,
 * index i·n + t:
 *   A Σ_i (1 − Σ_t x_it)² + A Σ_t (1 − Σ_i x_it)² + Σ_{i≠j} d_ij Σ_t x_it x_j,t+1.
 * Returns the matrix and the constant 2nA, so quboValue gives the energy.
 */
export function tspQubo(D, A) {
  const n = D.length
  const N = n * n
  const Q = Array.from({ length: N }, () => new Array(N).fill(0))
  const id = (i, t) => i * n + t
  for (let i = 0; i < n; i += 1) {
    for (let t = 0; t < n; t += 1) {
      Q[id(i, t)][id(i, t)] += -2 * A   // both one-hot penalties: −A each on the diagonal
      for (let u = t + 1; u < n; u += 1) Q[id(i, t)][id(i, u)] += 2 * A
      for (let j = i + 1; j < n; j += 1) Q[id(i, t)][id(j, t)] += 2 * A
    }
  }
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue
      for (let t = 0; t < n; t += 1) Q[id(i, t)][id(j, (t + 1) % n)] += D[i][j]
    }
  }
  return { Q, offset: 2 * n * A, vars: N }
}

/** Read a QUBO sample back: a tour if every city and every stop is used once, else null. */
export function decodeTour(x, n) {
  const tour = new Array(n).fill(-1)
  for (let i = 0; i < n; i += 1) {
    let count = 0
    for (let t = 0; t < n; t += 1) if (x[i * n + t]) { count += 1; tour[t] = tour[t] === -1 ? i : -2 }
    if (count !== 1) return null
  }
  if (tour.some((c) => c < 0)) return null
  return tour
}

/**
 * Anneal the TSP QUBO `runs` times at penalty weight A (in units of the
 * longest distance). Counts feasible tours and tours of optimal length.
 */
const tspCache = new Map()

export function annealTsp(D, Arel, runs = 40, seed = 1, sweeps = 300) {
  const key = `${JSON.stringify(D)}|${Arel}|${runs}|${seed}|${sweeps}`
  if (!tspCache.has(key)) tspCache.set(key, annealTspRaw(D, Arel, runs, seed, sweeps))
  return tspCache.get(key)
}

function annealTspRaw(D, Arel, runs, seed, sweeps) {
  const n = D.length
  const dmax = Math.max(...D.flat())
  const { Q } = tspQubo(D, Arel * dmax)
  const opt = tspExact(D).length
  const rng = mulberry32(seed)
  let feasible = 0
  let optimal = 0
  let bestFeasible = Infinity
  for (let r = 0; r < runs; r += 1) {
    const { x } = anneal(Q, { sweeps, T0: 2 * Arel * dmax, T1: 0.01 * dmax, rng })
    const tour = decodeTour(x, n)
    if (!tour) continue
    feasible += 1
    const L = tourLength(tour, D)
    if (L < bestFeasible) bestFeasible = L
    if (Math.abs(L - opt) < 1e-9) optimal += 1
  }
  return { runs, feasible, optimal, bestFeasible }
}

export const TSP_PENALTIES = [0.5, 0.75, 1, 2, 4]

// ── capacity planning ─────────────────────────────────────────────────────

/**
 * Three candidate sites and five customers. Opening site f costs fixed[f]
 * a year and lets it serve up to cap[f] units; serving customer c from f
 * costs perUnit · distance · demand. Each customer is served by one site
 * (single sourcing), so the model has 3 binary open variables and 15 binary
 * assignment variables.
 */
export const SITES = [
  { name: 'North', at: [2, 8], fixed: 30, cap: 60 },
  { name: 'Centre', at: [5, 5], fixed: 50, cap: 120 },
  { name: 'South', at: [8, 2], fixed: 30, cap: 60 },
]
export const CUSTOMERS = [
  { name: 'A', at: [1, 9], demand: 20 },
  { name: 'B', at: [3, 6], demand: 25 },
  { name: 'C', at: [6, 6], demand: 15 },
  { name: 'D', at: [7, 3], demand: 30 },
  { name: 'E', at: [9, 1], demand: 20 },
]
export const PER_UNIT = 0.1
export const FIXED_SCALES = [0.5, 1, 2, 4]

export function serveCost(f, c, sites = SITES, customers = CUSTOMERS) {
  const [x1, y1] = sites[f].at
  const [x2, y2] = customers[c].at
  return PER_UNIT * Math.hypot(x1 - x2, y1 - y2) * customers[c].demand
}

/**
 * Exact by enumeration: every subset of sites, every assignment of customers
 * to open sites, keep those within capacity: 7 non-empty sets of sites
 * times 3⁵ = 243 assignments, 1,701 candidates.
 */
export function capacityExact(scale = 1, sites = SITES, customers = CUSTOMERS) {
  const F = sites.length
  const C = customers.length
  let best = null
  let candidates = 0
  let feasible = 0
  const assign = new Array(C).fill(0)
  const total = F ** C
  for (let open = 1; open < 1 << F; open += 1) {
    for (let code = 0; code < total; code += 1) {
      let x = code
      for (let c = 0; c < C; c += 1) { assign[c] = x % F; x = Math.floor(x / F) }
      candidates += 1
      if (assign.some((f) => !((open >> f) & 1))) continue
      const load = new Array(F).fill(0)
      customers.forEach((cu, c) => { load[assign[c]] += cu.demand })
      if (load.some((l, f) => l > sites[f].cap)) continue
      feasible += 1
      let fixed = 0
      for (let f = 0; f < F; f += 1) if ((open >> f) & 1) fixed += sites[f].fixed * scale
      let serve = 0
      for (let c = 0; c < C; c += 1) serve += serveCost(assign[c], c, sites, customers)
      const cost = fixed + serve
      if (!best || cost < best.cost - 1e-12) best = { cost, fixed, serve, open, assign: [...assign], load }
    }
  }
  return { ...best, candidates, feasible }
}

export const openNames = (open, sites = SITES) => sites.filter((_, f) => (open >> f) & 1).map((s) => s.name)

export { bitsOf, stats, weight, isingEnergy, energies, ising }
