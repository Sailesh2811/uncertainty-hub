// Query complexity numerics for the Query Complexity lesson: its chapter
// figures, its lab (QueryLab) and the numbers its worked examples quote.
//
// Conventions:
//   * an n-bit string is an integer 0 .. 2^n − 1, written most significant bit
//     first, so the string "101" is the integer 5 and its first character is
//     bit n − 1. `bits(x, n)` and `fromBits(str)` convert;
//   * x·y is the parity of the bitwise AND (the dot product mod 2);
//   * every statevector here is real, because the oracles in this lesson only
//     flip bits or signs and the only other gate is H;
//   * random numbers come from seededRng (tomography.js), so a lab run and a
//     test run of the same seed see the same outcomes.

import { seededRng } from './tomography.js'

export { seededRng }

// ── bit strings ─────────────────────────────────────────────────────────────

export const bits = (x, n) => x.toString(2).padStart(n, '0')
export const fromBits = (str) => parseInt(str, 2)

export function popcount(x) {
  let c = 0
  let v = x
  while (v) {
    c += v & 1
    v >>>= 1
  }
  return c
}

/** x·y mod 2. */
export const dot = (x, y) => popcount(x & y) & 1

// ── the oracle ──────────────────────────────────────────────────────────────

/**
 * The bit oracle U_f|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩ for a one-bit f, as a map on the
 * basis label (x, y). Returns the new (x, y).
 */
export const bitOracle = (f, x, y) => ({ x, y: y ^ f(x) })

/** U_f as a permutation matrix on n + 1 qubits, index 2x + y. */
export function bitOracleMatrix(f, n) {
  const D = 2 ** (n + 1)
  const M = Array.from({ length: D }, () => Array(D).fill(0))
  for (let x = 0; x < 2 ** n; x++) {
    for (let y = 0; y < 2; y++) {
      const out = bitOracle(f, x, y)
      M[2 * out.x + out.y][2 * x + y] = 1
    }
  }
  return M
}

export function matMulReal(A, B) {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)))
}

/**
 * The bit oracle with the target in a given one-qubit state (a0, a1), on the
 * input |x⟩. Returns the two-component target after the call, and the factor
 * by which the call multiplied the state if the target came back unchanged
 * up to a sign. With |−⟩ = (1, −1)/√2 the factor is (−1)^f(x).
 */
export function oracleOnTarget(fx, target) {
  const [a0, a1] = target
  const out = fx ? [a1, a0] : [a0, a1]
  const same = Math.abs(out[0] - a0) < 1e-12 && Math.abs(out[1] - a1) < 1e-12
  const flipped = Math.abs(out[0] + a0) < 1e-12 && Math.abs(out[1] + a1) < 1e-12
  return { out, phase: same ? 1 : flipped ? -1 : null }
}

export const TARGETS = {
  zero: [1, 0],
  one: [0, 1],
  minus: [Math.SQRT1_2, -Math.SQRT1_2],
  plus: [Math.SQRT1_2, Math.SQRT1_2],
}

// ── Hadamard transform and Bernstein-Vazirani ───────────────────────────────

/** H on every qubit of a real n-qubit vector (normalised Walsh-Hadamard). */
export function hadamardAll(vec) {
  const N = vec.length
  const out = vec.slice()
  for (let h = 1; h < N; h *= 2) {
    for (let i = 0; i < N; i += 2 * h) {
      for (let j = i; j < i + h; j++) {
        const a = out[j]
        const b = out[j + h]
        out[j] = a + b
        out[j + h] = a - b
      }
    }
  }
  const k = 1 / Math.sqrt(N)
  return out.map((v) => v * k)
}

/** The phase oracle (−1)^f(x) applied to an n-qubit real vector. */
export const phaseOracle = (vec, f) => vec.map((a, x) => (f(x) ? -a : a))

/**
 * Bernstein-Vazirani on n bits with hidden s, f(x) = s·x. The input register
 * at each of the three stages: after the first H layer, after the one query
 * (as a phase, the target in |−⟩), and after the second H layer.
 */
export function bvStages(n, s) {
  const N = 2 ** n
  const start = Array(N).fill(0)
  start[0] = 1
  const spread = hadamardAll(start)
  const marked = phaseOracle(spread, (x) => dot(s, x))
  const final = hadamardAll(marked)
  return { spread, marked, final }
}

/** The output distribution of Bernstein-Vazirani: all weight on s. */
export const bvProbabilities = (n, s) => bvStages(n, s).final.map((a) => a * a)

/**
 * The classical BV strategy: ask f(e_i) for each unit string e_i, which is
 * bit i of s. Returns the queries asked and the answers, n of each.
 */
export function bvClassical(n, s) {
  const queries = []
  for (let i = n - 1; i >= 0; i--) {
    const x = 1 << i
    queries.push({ x, fx: dot(s, x) })
  }
  return { queries, recovered: queries.reduce((acc, q) => (acc << 1) | q.fx, 0) }
}

/** Classical query counts for BV with n bits: n, for any algorithm. */
export const bvClassicalQueries = (n) => n

// ── OR: deterministic and randomised bounds ─────────────────────────────────

/** A deterministic algorithm for OR on N bits must read all N in the worst case. */
export const orDeterministicQueries = (N) => N

/**
 * For OR with one hidden 1 at a uniformly random place, k distinct random
 * reads find it with probability k/N. The fewest reads for error at most eps.
 */
export const orRandomSuccess = (N, k) => Math.min(1, k / N)
export const orRandomQueries = (N, eps) => Math.ceil((1 - eps) * N - 1e-12)

// ── GF(2) linear algebra ────────────────────────────────────────────────────

/**
 * Reduced row echelon form over GF(2). Rows are n-bit integers, the most
 * significant bit being column 0. Returns the nonzero reduced rows and their
 * pivot columns, in column order.
 */
export function gf2Rref(rows, n) {
  const r = rows.filter((v) => v !== 0).slice()
  const pivots = []
  let top = 0
  for (let col = 0; col < n && top < r.length; col++) {
    const bit = 1 << (n - 1 - col)
    const p = r.findIndex((v, i) => i >= top && (v & bit))
    if (p < 0) continue
    ;[r[top], r[p]] = [r[p], r[top]]
    for (let i = 0; i < r.length; i++) if (i !== top && (r[i] & bit)) r[i] ^= r[top]
    pivots.push(col)
    top++
  }
  return { rows: r.slice(0, top), pivots }
}

export const gf2Rank = (rows, n) => gf2Rref(rows, n).pivots.length

/** Is v outside the span of rows? */
export const gf2Independent = (rows, v, n) => gf2Rank([...rows, v], n) > gf2Rank(rows, n)

/**
 * A basis of the null space {s : z·s = 0 for every row z}, found from the
 * reduced rows: one basis vector per free column.
 */
export function gf2Nullspace(rows, n) {
  const { rows: R, pivots } = gf2Rref(rows, n)
  const free = []
  for (let c = 0; c < n; c++) if (!pivots.includes(c)) free.push(c)
  return free.map((fc) => {
    let v = 1 << (n - 1 - fc)
    R.forEach((row, i) => {
      if (row & (1 << (n - 1 - fc))) v |= 1 << (n - 1 - pivots[i])
    })
    return v
  })
}

/** Every nonzero s consistent with the equations, smallest first. */
export function gf2Candidates(rows, n) {
  const basis = gf2Nullspace(rows, n)
  const out = []
  for (let m = 1; m < 2 ** basis.length; m++) {
    let v = 0
    basis.forEach((b, i) => {
      if (m & (1 << i)) v ^= b
    })
    out.push(v)
  }
  return out.sort((a, b) => a - b)
}

// ── Simon's problem ─────────────────────────────────────────────────────────

/**
 * A Simon function on n bits with hidden s ≠ 0: f(x) = f(x ⊕ s), and distinct
 * pairs get distinct values. The value of each pair is a shuffled label, so
 * f carries no information about s beyond the promise. With s = 0 the
 * function is one-to-one.
 */
export function simonFunction(n, s, seed = 7) {
  const N = 2 ** n
  const rng = seededRng(seed)
  const labels = Array.from({ length: N }, (_, i) => i)
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[labels[i], labels[j]] = [labels[j], labels[i]]
  }
  const table = Array(N).fill(-1)
  let next = 0
  for (let x = 0; x < N; x++) {
    if (table[x] >= 0) continue
    table[x] = labels[next]
    table[x ^ s] = labels[next]
    next++
  }
  return table
}

/**
 * The exact distribution of the measured input register z after one run of
 * Simon's circuit: H on the input, one query into a fresh output register,
 * H on the input. Summing over the output values y,
 * P(z) = Σ_y |(1/N) Σ_{x : f(x) = y} (−1)^{x·z}|².
 */
export function simonDistribution(table) {
  const N = table.length
  const groups = new Map()
  table.forEach((y, x) => {
    if (!groups.has(y)) groups.set(y, [])
    groups.get(y).push(x)
  })
  const P = Array(N).fill(0)
  for (let z = 0; z < N; z++) {
    for (const xs of groups.values()) {
      const amp = xs.reduce((a, x) => a + (dot(x, z) ? -1 : 1), 0) / N
      P[z] += amp * amp
    }
  }
  return P
}

/** The outcomes z with z·s = 0. */
export const orthogonalOutcomes = (n, s) => Array.from({ length: 2 ** n }, (_, z) => z).filter((z) => dot(z, s) === 0)

/** Draw one z from a distribution with a uniform number u in [0, 1). */
export function drawFrom(P, u) {
  let acc = 0
  for (let z = 0; z < P.length; z++) {
    acc += P[z]
    if (u < acc) return z
  }
  return P.length - 1
}

/**
 * Exact expected number of runs of Simon's circuit until the outcomes span
 * the n − 1 dimensional space orthogonal to s. Each run returns a uniform z
 * from that space (zero included); with rank r, a new z raises the rank with
 * probability 1 − 2^(r − (n − 1)).
 */
export function simonExpectedRuns(n) {
  const d = n - 1
  let e = 0
  for (let r = 0; r < d; r++) e += 1 / (1 - 2 ** (r - d))
  return e
}

/**
 * One full seeded run of Simon's algorithm: sample z from the exact
 * distribution until the equations leave one nonzero candidate. Each step
 * records z, whether it was new information, the rank and the candidates
 * left. Every step is one query.
 */
export function simonRun(n, s, seed = 1, { functionSeed = 7, maxSteps = 200 } = {}) {
  const table = simonFunction(n, s, functionSeed)
  const P = simonDistribution(table)
  const rng = seededRng(seed)
  const eqs = []
  const steps = []
  let solved = null
  while (steps.length < maxSteps && solved === null) {
    const z = drawFrom(P, rng())
    const fresh = gf2Independent(eqs, z, n)
    eqs.push(z)
    const rank = gf2Rank(eqs, n)
    const candidates = gf2Candidates(eqs, n)
    steps.push({ z, fresh, rank, candidates })
    if (candidates.length === 1) solved = candidates[0]
  }
  return { steps, solved, queries: steps.length }
}

// ── the classical cost: birthday collisions ─────────────────────────────────

/**
 * Exact chance that k distinct uniformly random queries to a two-to-one
 * Simon function on n bits contain a colliding pair {x, x ⊕ s}. The i-th new
 * query must avoid the i partners of the earlier ones among the N − i inputs
 * not yet asked.
 */
export function collisionProbability(n, k) {
  const N = 2 ** n
  let none = 1
  for (let i = 0; i < k; i++) {
    if (N - 2 * i <= 0) return 1
    none *= (N - 2 * i) / (N - i)
  }
  return 1 - none
}

/** The approximation k²/2^(n+1): about k²/2 pairs, each a collision with chance 1/N. */
export const collisionApprox = (n, k) => (k * k) / 2 ** (n + 1)

/** The fewest queries giving collision probability at least p (exact). */
export function queriesForCollision(n, p) {
  const N = 2 ** n
  let none = 1
  let k = 0
  while (1 - none < p) {
    none *= Math.max(0, N - 2 * k) / (N - k)
    k++
  }
  return k
}

/** Exact expected number of queries until the first collision. */
export function expectedCollisionQueries(n) {
  const N = 2 ** n
  let e = 0
  let none = 1
  for (let k = 0; k <= N / 2 + 1; k++) {
    e += none
    if (N - 2 * k <= 0) break
    none *= (N - 2 * k) / (N - k)
  }
  return e
}

/**
 * A seeded classical collision search: ask distinct random inputs until two
 * share a value, then s = x ⊕ x'. Returns the queries in order.
 */
export function classicalSearch(n, s, seed = 1, { functionSeed = 7 } = {}) {
  const table = simonFunction(n, s, functionSeed)
  const N = 2 ** n
  const rng = seededRng(seed)
  const order = Array.from({ length: N }, (_, i) => i)
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const seen = new Map()
  const asked = []
  for (const x of order) {
    asked.push({ x, fx: table[x] })
    if (seen.has(table[x])) {
      return { asked, queries: asked.length, pair: [seen.get(table[x]), x], found: seen.get(table[x]) ^ x }
    }
    seen.set(table[x], x)
  }
  return { asked, queries: asked.length, pair: null, found: 0 }
}
