/**
 * Nonlinear Optimisation: the maths behind the lesson of that name in the
 * Optimization Problems elective (AICTE: KKT conditions; gradient descent;
 * Newton-Raphson; dual ascent and decomposition; augmented Lagrangian;
 * Bayesian optimisation).
 *
 * Follows Nocedal and Wright, Numerical Optimization, 2nd ed. (line search,
 * Newton, KKT, the augmented Lagrangian); Boyd and Vandenberghe, Convex
 * Optimization (convexity, duality); Boyd et al., Distributed Optimization
 * and Statistical Learning via ADMM (2011), for dual ascent and the method
 * of multipliers; Frazier, A Tutorial on Bayesian Optimization (2018).
 *
 * Everything is small and deterministic: two-dimensional problems solved in
 * closed form where they can be, and a seeded generator (seededRng from
 * lib/quantum/densityMatrix.js) wherever there is randomness. Every number
 * the chapter, its figures, the lab and the quiz quote comes from here, and
 * NonlinearOptimisationChapter.test.jsx / DescentLab.test.jsx pin them.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

// ── small linear algebra in 2D ───────────────────────────────────────────────

export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
export const norm = (v) => Math.sqrt(dot(v, v))
const add = (a, b) => a.map((v, i) => v + b[i])
const scale = (a, s) => a.map((v) => v * s)

/** Eigenvalues of a symmetric 2 × 2 matrix [[a, b], [b, d]], smallest first. */
export function eig2([[a, b], [, d]]) {
  const m = (a + d) / 2
  const r = Math.sqrt(((a - d) / 2) ** 2 + b * b)
  return [m - r, m + r]
}

/** Solve the 2 × 2 system H x = g. */
export function solve2([[a, b], [c, d]], [g1, g2]) {
  const det = a * d - b * c
  return [(d * g1 - b * g2) / det, (a * g2 - c * g1) / det]
}

// ── test functions ──────────────────────────────────────────────────────────

/**
 * The quadratic bowl f(x, y) = ½(x² + κ y²). Its Hessian is diag(1, κ), so
 * κ is the condition number: the ratio of the steepest curvature to the
 * gentlest. The minimum is the origin, where f = 0.
 */
export function quadratic(kappa) {
  return {
    name: 'quadratic',
    kappa,
    f: ([x, y]) => 0.5 * (x * x + kappa * y * y),
    grad: ([x, y]) => [x, kappa * y],
    hess: () => [[1, 0], [0, kappa]],
    min: [0, 0],
    fmin: 0,
    L: Math.max(1, kappa),
    mu: Math.min(1, kappa),
  }
}

/** Rosenbrock's banana f = (1 − x)² + 100 (y − x²)², minimum 0 at (1, 1). */
export const rosenbrock = {
  name: 'rosenbrock',
  f: ([x, y]) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
  grad: ([x, y]) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
  hess: ([x, y]) => [[2 - 400 * (y - x * x) + 800 * x * x, -400 * x], [-400 * x, 200]],
  min: [1, 1],
  fmin: 0,
  // Fixed-step gradient descent uses step 1/L. The curvature along the path
  // from (−1.2, 1) peaks near 1,500, so L = 1,000 (step 0.001) is about the
  // largest round step that does not blow up.
  L: 1000,
}

export const QUAD_START = [1, 1]
export const ROSEN_START = [-1.2, 1]

// ── convexity ───────────────────────────────────────────────────────────────

/**
 * A twice-differentiable function is convex where its Hessian has no negative
 * eigenvalue. Returns the eigenvalues and the verdict at one point.
 */
export function curvatureAt(fn, p) {
  const ev = eig2(fn.hess(p))
  return { eigenvalues: ev, convexHere: ev[0] >= -1e-12 }
}

/** f(x) = x⁴ − 3x², the 1D double well: f″ = 12x² − 6, negative for |x| < 1/√2. */
export const doubleWell = {
  f: (x) => x ** 4 - 3 * x * x,
  d1: (x) => 4 * x ** 3 - 6 * x,
  d2: (x) => 12 * x * x - 6,
  minima: [-Math.sqrt(1.5), Math.sqrt(1.5)],
}

// ── descent methods ─────────────────────────────────────────────────────────

/**
 * Run a descent method from x0 until the distance to the minimum is below
 * tol, or maxIter steps. Returns the path (every iterate), the iteration
 * count to reach tol (null if never), and the function evaluations used.
 *
 * method: 'gd' (fixed step), 'line' (backtracking line search with the
 * Armijo condition), 'momentum' (Polyak's heavy ball), 'newton' (full Newton
 * step, or a damped one with backtracking on non-quadratic functions).
 */
export function descend(fn, x0, { method = 'gd', step, beta = 0, maxIter = 5000, tol = 1e-6, c = 1e-4, shrink = 0.5 } = {}) {
  let x = [...x0]
  let prev = [...x0]
  const path = [[...x]]
  let evals = 0
  let iterations = null
  const err = (p) => norm(add(p, scale(fn.min, -1)))
  if (err(x) < tol) iterations = 0
  for (let k = 1; k <= maxIter && iterations === null; k += 1) {
    const g = fn.grad(x)
    let next
    if (method === 'gd') {
      next = add(x, scale(g, -step))
    } else if (method === 'momentum') {
      next = add(add(x, scale(g, -step)), scale(add(x, scale(prev, -1)), beta))
    } else {
      // Search direction: −g for line search, the Newton step for Newton.
      const d = method === 'newton' ? scale(solve2(fn.hess(x), g), -1) : scale(g, -1)
      let a = 1
      const fx = fn.f(x)
      evals += 1
      // Backtracking: halve until the Armijo sufficient-decrease test holds.
      // A pure Newton step on a quadratic passes at a = 1 at once.
      for (;;) {
        const trial = add(x, scale(d, a))
        evals += 1
        if (fn.f(trial) <= fx + c * a * dot(g, d) || a < 1e-12) break
        a *= shrink
      }
      next = add(x, scale(d, a))
    }
    prev = x
    x = next
    path.push([...x])
    if (!Number.isFinite(x[0]) || !Number.isFinite(x[1]) || err(x) > 1e8) break
    if (err(x) < tol) iterations = k
  }
  return { path, iterations, evals, final: x, error: err(x) }
}

/** Gradient descent with step 1/L on the bowl: error shrinks by (1 − 1/κ) a step. */
export const gdRate = (kappa) => 1 - 1 / kappa

/** The best fixed step 2/(L + μ) gives (κ − 1)/(κ + 1). */
export const gdBestRate = (kappa) => (kappa - 1) / (kappa + 1)

/** Heavy ball with its tuned step and momentum: (√κ − 1)/(√κ + 1). */
export const momentumRate = (kappa) => (Math.sqrt(kappa) - 1) / (Math.sqrt(kappa) + 1)

/** Tuned heavy-ball parameters for curvatures between μ and L (Polyak 1964). */
export function momentumParams(kappa) {
  const L = Math.max(1, kappa)
  const mu = Math.min(1, kappa)
  return {
    step: 4 / (Math.sqrt(L) + Math.sqrt(mu)) ** 2,
    beta: ((Math.sqrt(L) - Math.sqrt(mu)) / (Math.sqrt(L) + Math.sqrt(mu))) ** 2,
  }
}

/** Steps predicted for the error to fall from 1 to tol at a given rate. */
export const predictedSteps = (rate, tol = 1e-6) => Math.ceil(Math.log(tol) / Math.log(rate))

/** The four methods on the bowl, with the settings the lab uses. */
export function runMethod(name, fn, x0, opts = {}) {
  if (name === 'gd') return descend(fn, x0, { method: 'gd', step: 1 / fn.L, ...opts })
  if (name === 'line') return descend(fn, x0, { method: 'line', ...opts })
  if (name === 'momentum') {
    const p = fn.kappa ? momentumParams(fn.kappa) : { step: 1e-3, beta: 0.9 }
    return descend(fn, x0, { method: 'momentum', ...p, ...opts })
  }
  return descend(fn, x0, { method: 'newton', ...opts })
}

// ── Newton-Raphson in 1D ────────────────────────────────────────────────────

/**
 * Newton's method for the minimum of g(x) = eˣ − 2x: it solves g′(x) = 0 by
 * x ← x − g′(x)/g″(x). The minimum is at x* = ln 2.
 */
export const expMinusTwoX = {
  g: (x) => Math.exp(x) - 2 * x,
  d1: (x) => Math.exp(x) - 2,
  d2: (x) => Math.exp(x),
  xStar: Math.log(2),
}

/** The Newton iterates from x0, with their errors |x − x*|. */
export function newton1d(fn, x0, steps = 5) {
  const xs = [x0]
  for (let k = 0; k < steps; k += 1) {
    const x = xs[xs.length - 1]
    xs.push(x - fn.d1(x) / fn.d2(x))
  }
  return xs.map((x) => ({ x, error: Math.abs(x - fn.xStar) }))
}

// ── equality constraints: Lagrange multipliers ──────────────────────────────

/**
 * Minimise x² + y² subject to x + y = 1. At the answer ∇f = λ ∇h:
 * (2x, 2y) = λ (1, 1), so x = y = ½, λ = 1 and f* = ½.
 */
export function lagrangeCircle() {
  const x = 0.5
  const y = 0.5
  return { x, y, lambda: 2 * x, fStar: x * x + y * y }
}

// ── inequality constraints: KKT ─────────────────────────────────────────────

/**
 * Minimise f = (x − 2)² + (y − 1)² subject to
 *   g1 = x + y − 2 ≤ 0,  g2 = −x ≤ 0,  g3 = −y ≤ 0.
 * The unconstrained minimum (2, 1) breaks g1, so the answer sits on x + y = 2.
 */
export const KKT_PROBLEM = {
  f: ([x, y]) => (x - 2) ** 2 + (y - 1) ** 2,
  grad: ([x, y]) => [2 * (x - 2), 2 * (y - 1)],
  constraints: [
    { name: 'x + y ≤ 2', g: ([x, y]) => x + y - 2, grad: () => [1, 1] },
    { name: 'x ≥ 0', g: ([x]) => -x, grad: () => [-1, 0] },
    { name: 'y ≥ 0', g: ([, y]) => -y, grad: () => [0, -1] },
  ],
}

export const KKT_CANDIDATES = {
  answer: [1.5, 0.5],
  interior: [1, 0.5],
  corner: [2, 0],
}

/**
 * Check the four KKT conditions at a point: feasibility (every g ≤ 0), then
 * find multipliers μ for the active constraints that make
 * ∇f + Σ μ ∇g = 0 (least squares over the active set), and test μ ≥ 0
 * (dual feasibility) and μ g = 0 (complementary slackness, automatic for the
 * active set). Returns each part so the figure and lab can print it.
 */
export function kktCheck(problem, p, tol = 1e-9) {
  const g = problem.constraints.map((c) => c.g(p))
  const feasible = g.every((v) => v <= tol)
  const active = problem.constraints.map((c, i) => (Math.abs(g[i]) <= tol ? i : -1)).filter((i) => i >= 0)
  const gf = problem.grad(p)
  let mu = problem.constraints.map(() => 0)
  let residual
  if (active.length === 0) {
    residual = norm(gf)
  } else if (active.length === 1) {
    const a = problem.constraints[active[0]].grad(p)
    const m = -dot(gf, a) / dot(a, a)
    mu[active[0]] = m
    residual = norm(add(gf, scale(a, m)))
  } else {
    // Two active constraints in 2D: their gradients span the plane.
    const [i, j] = active
    const a = problem.constraints[i].grad(p)
    const b = problem.constraints[j].grad(p)
    const [mi, mj] = solve2([[a[0], b[0]], [a[1], b[1]]], [-gf[0], -gf[1]])
    mu = mu.map((v, k) => (k === i ? mi : k === j ? mj : v))
    residual = norm(add(gf, add(scale(a, mi), scale(b, mj))))
  }
  const stationary = residual <= 1e-9
  const dualFeasible = mu.every((v) => v >= -tol)
  const slack = problem.constraints.map((_, i) => mu[i] * g[i])
  return {
    g, feasible, active, mu, residual, stationary, dualFeasible,
    complementary: slack.every((v) => Math.abs(v) <= 1e-9),
    satisfied: feasible && stationary && dualFeasible,
    f: problem.f(p),
  }
}

// ── duality: dual ascent and decomposition ──────────────────────────────────

/**
 * A resource split: three units with costs ½ aᵢ xᵢ² must together produce
 * b = 7. Minimise Σ ½ aᵢ xᵢ² subject to Σ xᵢ = b. The Lagrangian
 * L = Σ ½ aᵢ xᵢ² + y (b − Σ xᵢ) separates: each unit minimises its own term
 * ½ aᵢ xᵢ² − y xᵢ, giving xᵢ = y/aᵢ. Read y as a price paid per unit of
 * output. The coordinator raises the price while the units make too little:
 * y ← y + α (b − Σ xᵢ). The answer is y* = 4, x = (4, 2, 1), cost 14.
 */
export const SPLIT = { a: [1, 2, 4], b: 7 }

export function splitOptimum({ a, b } = SPLIT) {
  const s = a.reduce((t, ai) => t + 1 / ai, 0)
  const y = b / s
  const x = a.map((ai) => y / ai)
  return { y, x, cost: a.reduce((t, ai, i) => t + 0.5 * ai * x[i] * x[i], 0) }
}

/** Dual ascent from y0 with step α; stops when the shortfall |b − Σ x| < tol. */
export function dualAscent({ a, b } = SPLIT, { step = 0.5, y0 = 0, tol = 1e-6, maxIter = 500 } = {}) {
  let y = y0
  const history = []
  for (let k = 0; k <= maxIter; k += 1) {
    const x = a.map((ai) => y / ai)
    const r = b - x.reduce((t, v) => t + v, 0)
    history.push({ k, y, x, residual: r })
    if (Math.abs(r) < tol) return { history, iterations: k, y, x }
    y += step * r
  }
  return { history, iterations: null, y, x: a.map((ai) => y / ai) }
}

/** The dual function d(y) = min over x of L: concave, curvature Σ 1/aᵢ. */
export const dualCurvature = ({ a } = SPLIT) => a.reduce((t, ai) => t + 1 / ai, 0)

// ── penalty against augmented Lagrangian ────────────────────────────────────

/**
 * Minimise f = x² + 2y² subject to h = x + y − 1 = 0. The answer is
 * x = 2/3, y = 1/3, λ* = 4/3, f* = 2/3.
 *
 * Quadratic penalty: minimise f + (ρ/2) h². Its Hessian is
 * [[2 + ρ, ρ], [ρ, 4 + ρ]], whose condition number grows like ρ, and the
 * constraint is only met as ρ → ∞.
 *
 * Augmented Lagrangian (method of multipliers): minimise
 * f − λ h + (ρ/2) h² at a fixed ρ, then λ ← λ − ρ h. The sign matches the
 * Lagrange condition ∇f = λ ∇h used for the circle, so λ settles at +4/3.
 * The multiplier does the work, so ρ can stay moderate.
 */
export const EQ_PROBLEM = { xStar: [2 / 3, 1 / 3], lambdaStar: 4 / 3, fStar: 2 / 3 }

function augmentedMin(rho, lambda) {
  // ∇: 2x − λ + ρ h = 0, 4y − λ + ρ h = 0 with h = x + y − 1.
  const H = [[2 + rho, rho], [rho, 4 + rho]]
  const rhs = [rho + lambda, rho + lambda]
  return solve2(H, rhs)
}

/** Condition number of the penalty Hessian at ρ. */
export function penaltyCondition(rho) {
  const [lo, hi] = eig2([[2 + rho, rho], [rho, 4 + rho]])
  return hi / lo
}

export function penaltyRun(rhos = [1, 10, 100, 1000]) {
  return rhos.map((rho) => {
    const [x, y] = augmentedMin(rho, 0)
    return { rho, x, y, violation: Math.abs(x + y - 1), condition: penaltyCondition(rho) }
  })
}

export function augmentedRun(rho = 10, { iters = 6, lambda0 = 0 } = {}) {
  let lambda = lambda0
  const out = []
  for (let k = 1; k <= iters; k += 1) {
    const [x, y] = augmentedMin(rho, lambda)
    const h = x + y - 1
    lambda -= rho * h
    out.push({ k, x, y, violation: Math.abs(h), lambda })
  }
  return out
}

// ── Bayesian optimisation in 1D ─────────────────────────────────────────────

/**
 * The expensive black box: minimise f(x) = 0.8 sin(6x) + 0.4 (x − 1.6)²
 * on [0, 3]. It has three valleys, at x ≈ 0.81, 1.83 and 2.85; the global
 * minimum is the middle one, f ≈ −0.779. Cheap here, so the lesson can show
 * the true curve; Bayesian optimisation is meant for functions that cost
 * minutes or hours a call.
 */
export const BB = {
  f: (x) => 0.8 * Math.sin(6 * x) + 0.4 * (x - 1.6) ** 2,
  lo: 0,
  hi: 3,
}

export const GRID_N = 241
export const grid = (lo = BB.lo, hi = BB.hi, n = GRID_N) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1))

/** The true minimum on a fine grid (golden refinement is not needed at this size). */
export function trueMinimum(fn = BB) {
  let best = { x: fn.lo, f: Infinity }
  const n = 30001
  for (let i = 0; i < n; i += 1) {
    const x = fn.lo + ((fn.hi - fn.lo) * i) / (n - 1)
    const v = fn.f(x)
    if (v < best.f) best = { x, f: v }
  }
  return best
}

/** The Gaussian process settings: fixed, not fitted. */
export const GP = { length: 0.35, variance: 1, noise: 1e-6, xi: 0.01 }

const rbf = (a, b, { length, variance }) => variance * Math.exp(-((a - b) ** 2) / (2 * length * length))

function cholesky(K) {
  const n = K.length
  const L = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let s = K[i][j]
      for (let k = 0; k < j; k += 1) s -= L[i][k] * L[j][k]
      L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-14)) : s / L[j][j]
    }
  }
  return L
}

const forward = (L, b) => {
  const y = []
  for (let i = 0; i < L.length; i += 1) {
    let s = b[i]
    for (let k = 0; k < i; k += 1) s -= L[i][k] * y[k]
    y.push(s / L[i][i])
  }
  return y
}
const backward = (L, y) => {
  const n = L.length
  const x = new Array(n).fill(0)
  for (let i = n - 1; i >= 0; i -= 1) {
    let s = y[i]
    for (let k = i + 1; k < n; k += 1) s -= L[k][i] * x[k]
    x[i] = s / L[i][i]
  }
  return x
}

/**
 * Gaussian-process posterior at the points xs, given observations (X, Y).
 * The prior mean is the mean of Y, so the surrogate reverts to the average
 * observation far from the data. Returns mean and standard deviation.
 */
export function gpPosterior(X, Y, xs, gp = GP) {
  const m0 = Y.reduce((s, v) => s + v, 0) / Y.length
  const K = X.map((a, i) => X.map((b, j) => rbf(a, b, gp) + (i === j ? gp.noise : 0)))
  const L = cholesky(K)
  const alpha = backward(L, forward(L, Y.map((v) => v - m0)))
  return xs.map((x) => {
    const k = X.map((a) => rbf(a, x, gp))
    const mean = m0 + dot(k, alpha)
    const v = forward(L, k)
    const variance = Math.max(gp.variance - dot(v, v), 0)
    return { x, mean, sd: Math.sqrt(variance) }
  })
}

// Standard normal pdf and cdf (Abramowitz and Stegun 7.1.26 for erf).
const pdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI)
function erf(x) {
  const s = Math.sign(x)
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return s * y
}
const cdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2))

/** Expected improvement below the best value seen, for minimisation. */
export function expectedImprovement(mean, sd, best, xi = GP.xi) {
  if (sd <= 1e-12) return 0
  const imp = best - mean - xi
  const z = imp / sd
  return imp * cdf(z) + sd * pdf(z)
}

/**
 * Run Bayesian optimisation with `budget` evaluations: two seeded random
 * starting points, then each new point maximises expected improvement on a
 * grid. Returns every evaluation and the best value after each.
 */
export function bayesOpt({ budget = 10, seed = 1, fn = BB, gp = GP } = {}) {
  const rng = seededRng(seed)
  const X = []
  const Y = []
  const pick = () => fn.lo + (fn.hi - fn.lo) * rng()
  for (let i = 0; i < Math.min(2, budget); i += 1) {
    const x = pick()
    X.push(x)
    Y.push(fn.f(x))
  }
  const xs = grid(fn.lo, fn.hi)
  while (X.length < budget) {
    const best = Math.min(...Y)
    const post = gpPosterior(X, Y, xs, gp)
    let arg = 0
    let top = -Infinity
    post.forEach((p, i) => {
      const ei = expectedImprovement(p.mean, p.sd, best, gp.xi)
      if (ei > top) { top = ei; arg = i }
    })
    X.push(xs[arg])
    Y.push(fn.f(xs[arg]))
  }
  return { X, Y, bestSoFar: runningMin(Y) }
}

/** Random search with the same budget and the same seed. */
export function randomSearch({ budget = 10, seed = 1, fn = BB } = {}) {
  const rng = seededRng(seed)
  const X = []
  const Y = []
  for (let i = 0; i < budget; i += 1) {
    const x = fn.lo + (fn.hi - fn.lo) * rng()
    X.push(x)
    Y.push(fn.f(x))
  }
  return { X, Y, bestSoFar: runningMin(Y) }
}

function runningMin(Y) {
  let m = Infinity
  return Y.map((v) => (m = Math.min(m, v)))
}

/** The surrogate and acquisition after the first `n` evaluations of a run. */
export function bayesSnapshot(run, n, gp = GP, fn = BB) {
  const X = run.X.slice(0, n)
  const Y = run.Y.slice(0, n)
  const xs = grid(fn.lo, fn.hi, 121)
  const best = Math.min(...Y)
  const post = gpPosterior(X, Y, xs, gp)
  const ei = post.map((p) => expectedImprovement(p.mean, p.sd, best, gp.xi))
  return { X, Y, post, ei, best }
}

/**
 * Over many seeds, how often each method gets within `gap` of the true
 * minimum with a given budget.
 */
export function successRate({ budget = 10, seeds = 20, gap = 0.01 } = {}) {
  const fmin = trueMinimum().f
  let bo = 0
  let rs = 0
  for (let s = 1; s <= seeds; s += 1) {
    if (Math.min(...bayesOpt({ budget, seed: s }).Y) - fmin <= gap) bo += 1
    if (Math.min(...randomSearch({ budget, seed: s }).Y) - fmin <= gap) rs += 1
  }
  return { bo, rs, seeds }
}
