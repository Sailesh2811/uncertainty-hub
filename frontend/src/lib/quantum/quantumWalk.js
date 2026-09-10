/**
 * The arithmetic behind the advanced chapter "Quantum Walks", shared by every
 * figure and by nothing else: this module is the canonical source, the same
 * way lib/quantum/hamiltonianSim.js is for the Hamiltonian simulation chapter.
 *
 * Two walks live here, and they are genuinely different constructions, not
 * two views of one idea.
 *
 *  - The discrete-time coined walk (`hadamardWalkTrace`, `hadamardWalkStd`):
 *    one coin qubit and a position register, a Hadamard coin applied every
 *    step, then a shift conditioned on the coin. Computed by direct amplitude
 *    propagation on a line, step by step, exactly the way part 3 walks it by
 *    hand.
 *  - The continuous-time walk (`ctqwProbabilities`, `searchHittingTime`): no
 *    coin at all, evolution generated directly by a graph's adjacency matrix
 *    (or a small modification of it) through U(t) = e^{-iHt}, exactly the
 *    operator the Hamiltonian simulation chapter builds a circuit for. Here it
 *    is evaluated exactly, via a real symmetric eigendecomposition
 *    (`jacobiEigen`), because the point of this chapter is the walk's
 *    behaviour, not the circuit that would implement it.
 *
 * `jacobiEigen` is a classical, textbook cyclic Jacobi rotation solver for
 * real symmetric matrices. It is used instead of a closed form because the
 * search Hamiltonian in part 7 is a graph adjacency matrix plus a rank-one
 * mark, which has no closed form worth hand-deriving, and the same solver
 * also drives the plain continuous-time walk of part 6. One routine, reused,
 * rather than a special case per graph.
 */

const cx = (re, im = 0) => ({ re, im })
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im)
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const cscale = (a, s) => cx(a.re * s, a.im * s)
const cabs2 = (a) => a.re * a.re + a.im * a.im

export { cx, cadd, cmul, cscale, cabs2 }

/* ══════════════════════════════════════════════════════════════
   Discrete-time coined walk on a line
   ══════════════════════════════════════════════════════════════

   Convention, stated once: the coin is a single qubit, and coin state |0>
   carries a step to the left (position - 1), coin state |1> a step to the
   right (position + 1). The coin operator is the Hadamard, applied to the
   two coin amplitudes at every occupied position before the shift moves them.

   State after t steps is stored as two arrays of length 2t + 1, indexed by
   `offset = position + t`, holding the |0>-coin and |1>-coin amplitudes at
   every position from -t to +t. Positions outside that range are exactly
   zero and never allocated, which is why the walk is re-run from scratch for
   a new step count rather than grown incrementally. */

const SQRT1_2 = Math.SQRT1_2

/** One coin-then-shift step, on arrays already sized for `steps` total steps. */
function stepOnce(amp0, amp1, size) {
  const c0 = new Array(size)
  const c1 = new Array(size)
  for (let i = 0; i < size; i += 1) {
    const a = amp0[i]
    const b = amp1[i]
    // Hadamard coin: |0> -> (|0> + |1>)/sqrt2, |1> -> (|0> - |1>)/sqrt2.
    c0[i] = cscale(cadd(a, b), SQRT1_2)
    c1[i] = cscale(cx(a.re - b.re, a.im - b.im), SQRT1_2)
  }
  const next0 = new Array(size).fill(null).map(() => cx(0))
  const next1 = new Array(size).fill(null).map(() => cx(0))
  for (let i = 0; i < size; i += 1) {
    // Coin |0> moves left: the amplitude arriving at i came from i + 1.
    if (i + 1 < size) next0[i] = c0[i + 1]
    // Coin |1> moves right: the amplitude arriving at i came from i - 1.
    if (i - 1 >= 0) next1[i] = c1[i - 1]
  }
  return [next0, next1]
}

/**
 * The full trace of a Hadamard walk on a line, starting from coin state |0>
 * at position 0: one entry per step from 0 to `steps`, each a pair of
 * amplitude arrays sized for the final step count so every entry can be read
 * on the same axis.
 *
 * Starting from |0> rather than a symmetrised coin is deliberate: it is what
 * produces the famous asymmetric double-hump distribution part 4 shows,
 * which is itself evidence of interference (a coin-flip source with no
 * memory of phase could never prefer one side over the other).
 */
export function hadamardWalkTrace(steps) {
  const size = 2 * steps + 1
  const mid = steps
  let amp0 = new Array(size).fill(null).map(() => cx(0))
  let amp1 = new Array(size).fill(null).map(() => cx(0))
  amp0[mid] = cx(1)
  const trace = [{ amp0: amp0.slice(), amp1: amp1.slice() }]
  for (let s = 0; s < steps; s += 1) {
    ;[amp0, amp1] = stepOnce(amp0, amp1, size)
    trace.push({ amp0: amp0.slice(), amp1: amp1.slice() })
  }
  return trace
}

/** The position distribution after `steps` steps, as [{ pos, prob }], pos from -steps to steps. */
export function hadamardWalkDistribution(steps) {
  const trace = hadamardWalkTrace(steps)
  const final = trace[trace.length - 1]
  const size = 2 * steps + 1
  return Array.from({ length: size }, (_, i) => ({
    pos: i - steps,
    prob: cabs2(final.amp0[i]) + cabs2(final.amp1[i]),
  }))
}

/** Mean and standard deviation of a { pos, prob } distribution, computed directly from its moments. */
export function distributionMoments(distribution) {
  const mean = distribution.reduce((t, r) => t + r.pos * r.prob, 0)
  const meanSq = distribution.reduce((t, r) => t + r.pos * r.pos * r.prob, 0)
  const variance = Math.max(0, meanSq - mean * mean)
  return { mean, std: Math.sqrt(variance) }
}

/** The Hadamard walk's standard deviation after `steps` steps, read off its own distribution. */
export function hadamardWalkStd(steps) {
  return distributionMoments(hadamardWalkDistribution(steps)).std
}

/* ── Classical random walk, for comparison ─────────────────────── */

/** One row of Pascal's triangle, C(steps, k) for k = 0..steps, as plain numbers (exact for the step counts this chapter uses). */
function binomialRow(steps) {
  const row = [1]
  for (let k = 1; k <= steps; k += 1) {
    row.push((row[k - 1] * (steps - k + 1)) / k)
  }
  return row
}

/** The classical random walk's position distribution after `steps` fair +/-1 steps, as [{ pos, prob }]. */
export function classicalWalkDistribution(steps) {
  const row = binomialRow(steps)
  const total = 2 ** steps
  return row.map((count, k) => ({ pos: 2 * k - steps, prob: count / total }))
}

/** The classical walk's standard deviation after `steps` steps: exactly sqrt(steps), since each step has variance 1. */
export function classicalWalkStd(steps) {
  return Math.sqrt(steps)
}

/* ══════════════════════════════════════════════════════════════
   Continuous-time walks: U(t) = e^{-iHt} on a graph, evaluated exactly
   ══════════════════════════════════════════════════════════════ */

/**
 * Eigenvalues and an orthonormal eigenbasis of a real symmetric matrix, by
 * the classical cyclic Jacobi rotation method: repeatedly zero the largest
 * remaining off-diagonal pair with a plane rotation until every off-diagonal
 * entry is negligible. Standard and exact up to floating point, for the
 * small matrices (a few dozen rows at most) every figure in this chapter
 * uses.
 *
 * Returns { values, vectors }, where `vectors[i][k]` is the i-th component of
 * the k-th eigenvector. When eigenvalues repeat (the complete graph's
 * adjacency matrix is heavily degenerate before a vertex is marked), the
 * spectral sum any caller builds from this output is still exact: it equals
 * the orthogonal projector onto each eigenspace regardless of which
 * orthonormal basis Jacobi happens to return for it.
 */
export function jacobiEigen(matrix, { maxSweeps = 100, tol = 1e-13 } = {}) {
  const n = matrix.length
  const a = matrix.map((row) => row.slice())
  const v = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))

  for (let sweep = 0; sweep < maxSweeps; sweep += 1) {
    let off = 0
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) off += a[p][q] * a[p][q]
    }
    if (off < tol) break

    for (let p = 0; p < n - 1; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(a[p][q]) < 1e-15) continue
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const sign = theta >= 0 ? 1 : -1
        const t = sign / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c

        for (let k = 0; k < n; k += 1) {
          const akp = a[k][p]
          const akq = a[k][q]
          a[k][p] = c * akp - s * akq
          a[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = a[p][k]
          const aqk = a[q][k]
          a[p][k] = c * apk - s * aqk
          a[q][k] = s * apk + c * aqk
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = v[k][p]
          const vkq = v[k][q]
          v[k][p] = c * vkp - s * vkq
          v[k][q] = s * vkp + c * vkq
        }
      }
    }
  }

  const values = Array.from({ length: n }, (_, i) => a[i][i])
  return { values, vectors: v }
}

/**
 * A reusable evolver for one Hamiltonian: diagonalise once, then answer
 * amp(t) at any t by summing the spectral decomposition, e^{-iHt} = sum_k
 * e^{-i lambda_k t} |v_k><v_k|, applied to a fixed real starting vector.
 */
export function ctqwEvolver(hamiltonian, initialVector) {
  const { values, vectors } = jacobiEigen(hamiltonian)
  const n = values.length
  // c_k = <v_k|psi0>, real because both the eigenvectors and psi0 are real.
  const coeffs = Array.from({ length: n }, (_, k) => {
    let sum = 0
    for (let i = 0; i < n; i += 1) sum += vectors[i][k] * initialVector[i]
    return sum
  })

  return function amplitudesAt(t) {
    const amp = Array.from({ length: n }, () => cx(0))
    for (let k = 0; k < n; k += 1) {
      const phase = -values[k] * t
      const factor = cx(Math.cos(phase), Math.sin(phase))
      const weight = cscale(factor, coeffs[k])
      for (let j = 0; j < n; j += 1) {
        amp[j] = cadd(amp[j], cscale(weight, vectors[j][k]))
      }
    }
    return amp
  }
}

/** Node-by-node probability at time t, from an evolver built by `ctqwEvolver`. */
export function ctqwProbabilities(evolver, t) {
  return evolver(t).map(cabs2)
}

/* ── Graphs ─────────────────────────────────────────────────────── */

/** The adjacency matrix of a path graph on n nodes, 0-1-2-...-(n-1). */
export function pathGraph(n) {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (Math.abs(i - j) === 1 ? 1 : 0)))
}

/** The adjacency matrix of the complete graph on n nodes: every pair joined. */
export function completeGraph(n) {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : 1)))
}

/**
 * The Childs-Goldstone continuous-time search Hamiltonian on the complete
 * graph: H = -gamma A - |m><m|, gamma = 1/n by default (the choice that
 * makes the marked vertex's amplitude concentrate fastest on this graph).
 */
export function searchHamiltonian(n, marked, gamma = 1 / n) {
  const A = completeGraph(n)
  const H = A.map((row) => row.map((a) => -gamma * a))
  H[marked][marked] -= 1
  return H
}

/** The uniform superposition over n nodes, as a real vector. */
export function uniformVector(n) {
  const w = 1 / Math.sqrt(n)
  return Array.from({ length: n }, () => w)
}

/**
 * How long a continuous-time search on the complete graph of size n takes to
 * bring the marked vertex's probability to its first peak, found by sampling
 * P(marked, t) finely over t and reporting where it stops rising.
 *
 * Compared against the classical figure this chapter uses throughout: a
 * simple random walk on the complete graph moves to a uniformly random other
 * vertex each step, so it lands on the marked one with probability 1/(n-1)
 * per step, and its expected hitting time is exactly n - 1 steps.
 */
export function searchHittingTime(n, { marked = 0, gamma = 1 / n, resolution = 4000, tMax = null } = {}) {
  const H = searchHamiltonian(n, marked, gamma)
  const evolver = ctqwEvolver(H, uniformVector(n))
  const horizon = tMax ?? 2.5 * Math.PI * Math.sqrt(n)
  let best = { t: 0, prob: 1 / n }
  for (let i = 1; i <= resolution; i += 1) {
    const t = (i / resolution) * horizon
    const prob = cabs2(evolver(t)[marked])
    if (prob > best.prob) {
      best = { t, prob }
    } else if (prob < best.prob - 1e-4) {
      // Probability has turned over and is now falling: the first peak has
      // been found, and later, larger peaks are not what a search stops at.
      break
    }
  }
  return { quantumTime: best.t, quantumProb: best.prob, classicalSteps: n - 1 }
}
