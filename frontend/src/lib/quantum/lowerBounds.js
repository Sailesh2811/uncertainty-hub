// Query lower bounds for search, parity and OR, computed on real state vectors.
//
// The chapter "Lower Bounds and Why Grover Is Optimal" (OptimalityOfGroverChapter.jsx)
// and its lab (simulators/LowerBoundLab.jsx) read every number from here.
//
// Conventions.
//  * A search instance has N items, 0..N−1, and at most one marked item x.
//  * A query is the phase oracle O_x = I − 2|x⟩⟨x|. With no marked item the
//    oracle is the identity.
//  * Grover's algorithm starts in the uniform state |s⟩ and applies
//    G = D·O_x, where D = 2|s⟩⟨s| − I, T times. Each G costs one query.
//  * Every amplitude here is real, so a state is a Float64Array.
//
// The hybrid argument of Bennett, Bernstein, Brassard and Vazirani (1997)
// compares the run with no marked item, ψ_t, against the run with x marked,
// ψ_t^x. One query moves the two apart by at most 2|α_{x,t}|, where α_{x,t}
// is the amplitude on x in the unmarked run just before query t + 1. Summed
// over x and over T queries, Cauchy-Schwarz gives Σ_x ‖ψ_T − ψ_T^x‖ ≤ 2T√N.
//
// The polynomial method (Beals, Buhrman, Cleve, Mosca and de Wolf 2001) is
// here as the two facts the chapter computes: the Chebyshev polynomial that
// approximates OR with degree about √N, and the alternating binomial sums
// that make parity need degree N.

/** Grover iterations for N items: ⌊(π/4)√N⌋, at least 1. */
export function groverIterations(N) {
  return Math.max(1, Math.floor((Math.PI / 4) * Math.sqrt(N)))
}

/** The rotation angle θ of Grover's algorithm: sin θ = √(k/N) for k marked items. */
export function groverAngle(N, k = 1) {
  return Math.asin(Math.sqrt(k / N))
}

/** P(measure the marked item) after T iterations, one marked among N: sin²((2T+1)θ). */
export function successProbability(N, T) {
  return Math.sin((2 * T + 1) * groverAngle(N)) ** 2
}

/** The uniform state |s⟩ on N items. */
export function uniformState(N) {
  return new Float64Array(N).fill(1 / Math.sqrt(N))
}

/** Apply the oracle for `marked` (null: no marked item) in place. */
function applyOracle(psi, marked) {
  if (marked !== null && marked !== undefined) psi[marked] = -psi[marked]
}

/** Apply the diffusion D = 2|s⟩⟨s| − I in place: reflect each amplitude about the mean. */
function applyDiffusion(psi) {
  let mean = 0
  for (let i = 0; i < psi.length; i += 1) mean += psi[i]
  mean /= psi.length
  for (let i = 0; i < psi.length; i += 1) psi[i] = 2 * mean - psi[i]
}

/**
 * Every state of a Grover run: states[t] is the state after t queries.
 * `marked` is an item index or null for the run with no marked item.
 */
export function groverRun(N, marked, T) {
  let psi = uniformState(N)
  const states = [Float64Array.from(psi)]
  for (let t = 0; t < T; t += 1) {
    applyOracle(psi, marked)
    applyDiffusion(psi)
    states.push(Float64Array.from(psi))
  }
  return states
}

/** The Euclidean distance ‖a − b‖ between two state vectors. */
export function distance(a, b) {
  let s = 0
  for (let i = 0; i < a.length; i += 1) s += (a[i] - b[i]) ** 2
  return Math.sqrt(s)
}

/** |⟨a|b⟩| for real state vectors. */
export function overlap(a, b) {
  let s = 0
  for (let i = 0; i < a.length; i += 1) s += a[i] * b[i]
  return Math.abs(s)
}

/** Trace distance of two pure states: √(1 − |⟨a|b⟩|²). */
export function traceDistancePure(a, b) {
  return Math.sqrt(Math.max(0, 1 - overlap(a, b) ** 2))
}

/** The largest change in the probability of one measurement outcome between two states. */
export function maxOutcomeGap(a, b) {
  let m = 0
  for (let i = 0; i < a.length; i += 1) m = Math.max(m, Math.abs(a[i] ** 2 - b[i] ** 2))
  return m
}

/**
 * The hybrid argument for one marked item x, query by query.
 * rows[t] = { t, alpha, dist, bound }:
 *   alpha: amplitude on x in the unmarked run after t queries (before query t + 1),
 *   dist:  ‖ψ_t − ψ_t^x‖, measured,
 *   bound: Σ_{t' < t} 2|α_{x,t'}|, the hybrid bound on that distance.
 */
export function hybridTrace(N, x, T) {
  const empty = groverRun(N, null, T)
  const marked = groverRun(N, x, T)
  const rows = []
  let bound = 0
  for (let t = 0; t <= T; t += 1) {
    rows.push({ t, alpha: empty[t][x], dist: distance(empty[t], marked[t]), bound })
    bound += 2 * Math.abs(empty[t][x])
  }
  return rows
}

/**
 * One step of the hybrid argument, measured: the change one query makes.
 * Starting from the same state φ, apply the oracle for x or the identity,
 * then the same diffusion. Returns { alpha, gap } with gap = ‖Dφ − D O_x φ‖,
 * which equals 2|α_x| exactly because D is unitary.
 */
export function oneQueryGap(phi, x) {
  const a = Float64Array.from(phi)
  const b = Float64Array.from(phi)
  applyOracle(b, x)
  applyDiffusion(a)
  applyDiffusion(b)
  return { alpha: phi[x], gap: distance(a, b) }
}

/** Distances ‖ψ_T − ψ_T^x‖ for every x, from N + 1 real runs. */
export function distancesForEveryItem(N, T) {
  const empty = groverRun(N, null, T)[T]
  return Array.from({ length: N }, (_, x) => distance(empty, groverRun(N, x, T)[T]))
}

/** Σ_x ‖ψ_T − ψ_T^x‖, measured on Grover runs. */
export function summedDistance(N, T) {
  return distancesForEveryItem(N, T).reduce((s, d) => s + d, 0)
}

/** The hybrid bound on the summed distance: 2T√N. */
export function summedBound(N, T) {
  return 2 * T * Math.sqrt(N)
}

/**
 * The query lower bound from the hybrid argument. If every x is found with
 * probability at least p, then Σ_x (p − P_x(empty run)) ≤ Σ_x ‖ψ_T − ψ_T^x‖ ≤ 2T√N,
 * and the empty run's outcome probabilities add to 1, so pN − 1 ≤ 2T√N:
 * T ≥ (pN − 1)/(2√N).
 */
export function queryLowerBound(N, p = 2 / 3) {
  return Math.max(0, (p * N - 1) / (2 * Math.sqrt(N)))
}

/**
 * The most any T-query algorithm can find every marked item with, from the
 * same inequality read the other way: p ≤ (1 + 2T√N)/N, capped at 1.
 */
export function successCeiling(N, T) {
  return Math.min(1, (1 + 2 * T * Math.sqrt(N)) / N)
}

/** The least T at which the ceiling reaches p. */
export function firstAllowedT(N, p = 2 / 3) {
  return Math.ceil(queryLowerBound(N, p) - 1e-12)
}

/** The least T at which Grover's success probability reaches p. */
export function groverFirstReaching(N, p = 2 / 3) {
  for (let T = 0; T <= 4 * Math.sqrt(N) + 4; T += 1) if (successProbability(N, T) >= p) return T
  return null
}

// ---------------------------------------------------------------- polynomials

/** The Chebyshev polynomial T_d(x), for any real x. */
export function chebyshev(d, x) {
  if (Math.abs(x) <= 1) return Math.cos(d * Math.acos(x))
  const s = x > 0 || d % 2 === 0 ? 1 : -1
  return s * Math.cosh(d * Math.acosh(Math.abs(x)))
}

/**
 * The Chebyshev approximation to OR on N bits, as a function of the Hamming
 * weight k. q(k) = T_d(x(k)) / T_d(x(0)), with x(k) = (N + 1 − 2k)/(N − 1)
 * sending k = 1..N onto [−1, 1]; then p(k) = 1 − q(k). So p(0) = 0 exactly and
 * |p(k) − 1| ≤ 1/T_d(x(0)) for k = 1..N.
 */
export function orPolynomial(N, d, k) {
  const x = (N + 1 - 2 * k) / (N - 1)
  const x0 = (N + 1) / (N - 1)
  return 1 - chebyshev(d, x) / chebyshev(d, x0)
}

/** max over k = 0..N of |p(k) − OR(k)| for the Chebyshev polynomial of degree d. */
export function orPolynomialError(N, d) {
  let e = 0
  for (let k = 0; k <= N; k += 1) e = Math.max(e, Math.abs(orPolynomial(N, d, k) - (k > 0 ? 1 : 0)))
  return e
}

/** The least degree d with error at most 1/3: d ≥ arccosh(3)/arccosh((N + 1)/(N − 1)). */
export function orChebyshevDegree(N, eps = 1 / 3) {
  return Math.ceil(Math.acosh(1 / eps) / Math.acosh((N + 1) / (N - 1)) - 1e-9)
}

/** C(n, k). */
export function binomial(n, k) {
  if (k < 0 || k > n) return 0
  let r = 1
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i
  return Math.round(r)
}

/**
 * Σ_k C(N, k)(−1)^k k^j. Zero for every j < N and (−1)^N N! at j = N. A
 * symmetrised acceptance probability of degree below N therefore has the
 * same average over even-weight inputs as over odd-weight ones, and its
 * average success on parity is exactly 1/2.
 */
export function alternatingSum(N, j) {
  let s = 0
  for (let k = 0; k <= N; k += 1) s += binomial(N, k) * (k % 2 ? -1 : 1) * k ** j
  return s
}

/**
 * Deutsch's algorithm on two bits, simulated: one query to the phase oracle
 * (−1)^{x_i} on a one-qubit index register, then a Hadamard. Returns the
 * amplitudes [a0, a1] and P(measure 1), which equals x0 ⊕ x1.
 */
export function deutschRun(x0, x1) {
  const h = Math.SQRT1_2
  const s0 = h * (x0 ? -1 : 1)
  const s1 = h * (x1 ? -1 : 1)
  const a0 = h * (s0 + s1)
  const a1 = h * (s0 - s1)
  return { a0, a1, p1: a1 * a1 }
}

/**
 * The pairing algorithm for parity of N bits with T queries: spend one query
 * per pair on Deutsch's algorithm, for the first T pairs, and guess a fair
 * coin for the parity of whatever is left. Returns the probability it outputs
 * the right parity for input bits `x` (an array of 0/1).
 */
export function pairedParitySuccess(x, T) {
  const pairs = Math.floor(x.length / 2)
  const used = Math.min(T, pairs)
  // Parity of the queried pairs, from the simulation: P(1) is 0 or 1 exactly.
  let known = 0
  for (let i = 0; i < used; i += 1) known ^= deutschRun(x[2 * i], x[2 * i + 1]).p1 > 0.5 ? 1 : 0
  const covered = 2 * used
  if (covered >= x.length) {
    const truth = x.reduce((a, b) => a ^ b, 0)
    return known === truth ? 1 : 0
  }
  // A fair guess for the rest is right half the time, whatever the input.
  return 0.5
}

/** Every N-bit input, as arrays of 0/1, in counting order. */
export function allInputs(N) {
  return Array.from({ length: 2 ** N }, (_, v) => Array.from({ length: N }, (_, i) => (v >> i) & 1))
}

/** Worst-case and average success of the pairing algorithm over every input. */
export function parityTable(N, T) {
  const rows = allInputs(N).map((x) => ({ x, parity: x.reduce((a, b) => a ^ b, 0), p: pairedParitySuccess(x, T) }))
  const ps = rows.map((r) => r.p)
  return { rows, worst: Math.min(...ps), average: ps.reduce((a, b) => a + b, 0) / ps.length }
}

/** Queries parity needs for bounded error: N/2, rounded up. */
export function parityQueries(N) {
  return Math.ceil(N / 2)
}

// ---------------------------------------------------------------- consequences

/** Brute-force search over 2^n witnesses: classical worst case and Grover iterations. */
export function bruteForce(n) {
  const N = 2 ** n
  return { N, classical: N, grover: groverIterations(N), root: Math.sqrt(N) }
}

/** The scaling of the three problems at size N, constants dropped. */
export function problemScalings(N) {
  return {
    search: { classical: N, quantum: Math.sqrt(N) },
    collision: { classical: Math.sqrt(N), quantum: Math.cbrt(N) },
    distinctness: { classical: N, quantum: N ** (2 / 3) },
  }
}
