/**
 * Adiabatic quantum computing, exactly, for small systems.
 *
 * Every Hamiltonian here is a straight-line path between two real symmetric
 * matrices, H(s) = (1 − s) A + s B, with s running from 0 to 1. The run time
 * T and a schedule s(t) fix how fast s moves. Units have ħ = 1, so an energy
 * is a frequency and a time is one over an energy.
 *
 * Four kinds of problem share one engine:
 *
 *  - Landau-Zener: two levels with coupling a whose diabatic energies cross
 *    at rate v. The exact answer for an infinitely long sweep is
 *    P_diabatic = exp(−2π a² / v); the engine sweeps a long but finite range.
 *  - Ising problems on n ≤ 4 qubits: A = −Σ Xᵢ, B diagonal in the problem's
 *    cost. Their spectrum is drawn only in the subspace the starting state
 *    can reach (the smallest space containing |+…+⟩ and closed under A and
 *    B), because a symmetry of the problem hides the other levels from the
 *    dynamics and a crossing with a hidden level is not a gap that matters.
 *  - Adiabatic search (Roland and Cerf 2002): A = I − |ψ0⟩⟨ψ0|,
 *    B = I − |m⟩⟨m|. Everything happens in the plane of |m⟩ and |ψ0⟩, so the
 *    engine runs it as a 2 × 2 problem for any N.
 *  - QUBO: brute-force minimisation of a small quadratic function of bits.
 *
 * Evolution is fourth-order Runge-Kutta on the state vector with a step
 * small against the largest energy, checked against the closed forms in the
 * test. The schedule is piecewise linear between knots, which lets the
 * gap-adapted schedule ds/dt ∝ Δ(s)² be built from the gap on a grid.
 */

// --- small linear algebra -------------------------------------------------

/** Eigenvalues and eigenvectors of a real symmetric matrix (cyclic Jacobi).
 *  Returns { values, vectors } with values ascending and vectors[k] the
 *  eigenvector of values[k]. */
export function symmetricEigen(input, sweeps = 80) {
  const n = input.length
  const A = input.map((row) => Array.from(row))
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let sw = 0; sw < sweeps; sw += 1) {
    let off = 0
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) off += A[p][q] * A[p][q]
    if (off < 1e-26) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(A[p][q]) < 1e-300) continue
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = A[k][p]
          const akq = A[k][q]
          A[k][p] = c * akp - s * akq
          A[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = A[p][k]
          const aqk = A[q][k]
          A[p][k] = c * apk - s * aqk
          A[q][k] = s * apk + c * aqk
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = V[k][p]
          const vkq = V[k][q]
          V[k][p] = c * vkp - s * vkq
          V[k][q] = s * vkp + c * vkq
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => A[i][i] - A[j][j])
  return {
    values: order.map((i) => A[i][i]),
    vectors: order.map((i) => V.map((row) => row[i])),
  }
}

const lerpMat = (A, B, s) => A.map((row, i) => row.map((x, j) => (1 - s) * x + s * B[i][j]))
const dot = (u, v) => u.reduce((acc, x, i) => acc + x * v[i], 0)
const matVec = (M, v) => M.map((row) => dot(row, v))
const matNorm = (M) => Math.max(...M.map((row) => row.reduce((acc, x) => acc + Math.abs(x), 0)))

// --- problems -------------------------------------------------------------

/** −Σ Xᵢ on n qubits, dense. Bit i of the index is qubit i. */
export function transverseField(n) {
  const d = 2 ** n
  const M = Array.from({ length: d }, () => new Array(d).fill(0))
  for (let x = 0; x < d; x += 1) for (let i = 0; i < n; i += 1) M[x][x ^ (1 << i)] -= 1
  return M
}

const diag = (c) => c.map((x, i) => c.map((_, j) => (i === j ? x : 0)))

/** zᵢ = +1 for bit 0 and −1 for bit 1 (the Z eigenvalue). */
export const spin = (x, i) => (((x >> i) & 1) ? -1 : 1)

/** The diagonal of Σ J zᵢ zⱼ + Σ hᵢ zᵢ. couplings is a list of [i, j, J]. */
export function isingCosts(n, couplings, fields = []) {
  return Array.from({ length: 2 ** n }, (_, x) => {
    let e = 0
    for (const [i, j, J] of couplings) e += J * spin(x, i) * spin(x, j)
    fields.forEach((h, i) => { e += h * spin(x, i) })
    return e
  })
}

/** Number partitioning of `numbers` into two sets of equal sum, with the
 *  first number fixed in set + to remove the mirror symmetry. One qubit per
 *  remaining number; cost (Σ aᵢ zᵢ)², zero for a perfect split. */
export function partitionCosts(numbers) {
  const [first, ...rest] = numbers
  return Array.from({ length: 2 ** rest.length }, (_, x) => {
    let s = first
    rest.forEach((a, i) => { s += a * spin(x, i) })
    return s * s
  })
}

/** Bit string label, qubit 0 first. */
export const bitsOf = (x, n) => Array.from({ length: n }, (_, i) => (x >> i) & 1).join('')

export function qubitProblem(n, costs, scale = 1) {
  return {
    kind: 'qubits',
    n,
    costs,
    A: transverseField(n),
    B: diag(costs.map((c) => c * scale)),
    psi0: new Array(2 ** n).fill(1 / Math.sqrt(2 ** n)),
  }
}

/** The frustrated 3-qubit instance of the chapter and the lab: an
 *  antiferromagnetic triangle with one weaker bond and a field on qubit 0.
 *  Unique ground state 010 (z = +1, −1, +1) at energy −2. */
export const ISING3 = { n: 3, couplings: [[0, 1, 1], [1, 2, 1], [0, 2, 0.5]], fields: [-0.5, 0, 0] }

/** The partitioning instance: {2, 3, 4, 5, 6}, total 20, split 10 and 10. */
export const PARTITION_SET = [2, 3, 4, 5, 6]
/** Cost scale for the annealer: (Σ aᵢ zᵢ)² reaches 400, so it is divided by
 *  50 to keep the problem's energies near those of −Σ X. */
export const PARTITION_SCALE = 1 / 50

export const ising3Problem = () => qubitProblem(3, isingCosts(ISING3.n, ISING3.couplings, ISING3.fields))
export const partitionProblem = () => qubitProblem(4, partitionCosts(PARTITION_SET), PARTITION_SCALE)

/** Landau-Zener as a path: H(s) = ε(s)/2 Z + a X with ε(s) = W(s − ½), so
 *  over a run of time T the diabatic energies cross at rate v = W/T. */
export const LZ_WIDTH = 40
export const LZ_COUPLING = 0.5
export function landauZenerProblem(a = LZ_COUPLING, W = LZ_WIDTH) {
  const A = [[-W / 4, a], [a, W / 4]]
  const B = [[W / 4, a], [a, -W / 4]]
  return { kind: 'lz', a, W, A, B, psi0: symmetricEigen(A).vectors[0] }
}

/** Search for one marked item among N, in the plane of |m⟩ = (1, 0) and
 *  |m⊥⟩ = (0, 1). ψ0 = (1/√N, √(1 − 1/N)). */
export function searchProblem(N) {
  const c = 1 / Math.sqrt(N)
  const d = Math.sqrt(1 - 1 / N)
  const A = [[1 - c * c, -c * d], [-c * d, 1 - d * d]]
  const B = [[0, 0], [0, 1]]
  return { kind: 'search', N, A, B, psi0: [c, d] }
}

// --- formulas -------------------------------------------------------------

/** Landau-Zener: probability of a diabatic jump for coupling a (half the
 *  minimum gap) and crossing rate v of the diabatic energies, ħ = 1. */
export const landauZener = (a, v) => Math.exp((-2 * Math.PI * a * a) / v)

/** The search gap g(s) = √(1 − 4(1 − 1/N) s(1 − s)); minimum 1/√N at ½. */
export const searchGap = (N, s) => Math.sqrt(1 - 4 * (1 - 1 / N) * s * (1 - s))

/** ∫₀¹ ds / g(s)², the integral the local schedule's run time is made of.
 *  Closed form: (N/√(N − 1)) · arctan √(N − 1), which tends to (π/2) √N. */
export const searchLocalIntegral = (N) => (N / Math.sqrt(N - 1)) * Math.atan(Math.sqrt(N - 1))

// --- the reachable subspace and the spectrum ------------------------------

/** Orthonormal basis of the smallest space holding psi0 and closed under A
 *  and B (Gram-Schmidt on repeated products). */
export function reachableBasis(problem) {
  const basis = []
  const add = (v) => {
    let w = v.slice()
    for (let pass = 0; pass < 2; pass += 1) {
      for (const b of basis) {
        const c = dot(b, w)
        w = w.map((x, i) => x - c * b[i])
      }
    }
    const n = Math.sqrt(dot(w, w))
    if (n < 1e-9) return false
    basis.push(w.map((x) => x / n))
    return true
  }
  add(problem.psi0)
  for (let k = 0; k < basis.length; k += 1) {
    add(matVec(problem.A, basis[k]))
    add(matVec(problem.B, basis[k]))
  }
  return basis
}

const project = (M, Q) => Q.map((u) => Q.map((v) => dot(u, matVec(M, v))))

/**
 * The spectrum of H(s) on a grid, in the reachable subspace.
 * Returns { s, levels (levels[k][j] = j-th energy at s[k]), gap, ground
 * (full-space ground vectors), minGap, sAtMin, coupling (|⟨1|B − A|0⟩|) }.
 */
export function spectrum(problem, points = 201) {
  const Q = reachableBasis(problem)
  const a = project(problem.A, Q)
  const b = project(problem.B, Q)
  const dH = a.map((row, i) => row.map((x, j) => b[i][j] - x))
  const s = []
  const levels = []
  const gap = []
  const ground = []
  const coupling = []
  for (let k = 0; k < points; k += 1) {
    const sk = k / (points - 1)
    const { values, vectors } = symmetricEigen(lerpMat(a, b, sk))
    s.push(sk)
    levels.push(values)
    gap.push(values.length > 1 ? values[1] - values[0] : Infinity)
    const g = vectors[0]
    ground.push(Q[0].map((_, i) => Q.reduce((acc, q, r) => acc + g[r] * q[i], 0)))
    coupling.push(values.length > 1 ? Math.abs(dot(vectors[1], matVec(dH, g))) : 0)
  }
  let iMin = 0
  gap.forEach((g, k) => { if (g < gap[iMin]) iMin = k })
  return { s, levels, gap, ground, minGap: gap[iMin], sAtMin: s[iMin], coupling, dim: Q.length }
}

/** Refine the minimum gap by golden-section search around the grid minimum. */
export function minimumGap(problem, points = 201) {
  const sp = spectrum(problem, points)
  const Q = reachableBasis(problem)
  const a = project(problem.A, Q)
  const b = project(problem.B, Q)
  const g = (s) => { const v = symmetricEigen(lerpMat(a, b, s)).values; return v[1] - v[0] }
  let lo = Math.max(0, sp.sAtMin - 1 / (points - 1))
  let hi = Math.min(1, sp.sAtMin + 1 / (points - 1))
  const r = (Math.sqrt(5) - 1) / 2
  for (let i = 0; i < 60; i += 1) {
    const m1 = hi - r * (hi - lo)
    const m2 = lo + r * (hi - lo)
    if (g(m1) < g(m2)) hi = m2
    else lo = m1
  }
  const s = (lo + hi) / 2
  return { gap: g(s), s }
}

/** The standard adiabatic time scale max |⟨1|dH/ds|0⟩| / Δ_min². */
export function adiabaticTimeScale(problem, points = 201) {
  const sp = spectrum(problem, points)
  return Math.max(...sp.coupling) / (sp.minGap * sp.minGap)
}

// --- schedules and evolution ---------------------------------------------

/** Knots (t, s) of a schedule over total time T. 'linear' is s = t/T.
 *  'adapted' moves with ds/dt ∝ Δ(s)², slow where the gap is small. */
export function scheduleKnots(gaps, T, kind = 'linear') {
  const K = gaps.length - 1
  const s = gaps.map((_, k) => k / K)
  if (kind === 'linear') return s.map((sk) => ({ s: sk, t: sk * T }))
  const w = gaps.map((g) => 1 / (g * g))
  const cum = [0]
  for (let k = 1; k <= K; k += 1) cum.push(cum[k - 1] + ((w[k] + w[k - 1]) / 2) / K)
  return s.map((sk, k) => ({ s: sk, t: (cum[k] / cum[K]) * T }))
}

/** Search gaps from the closed form, for the adapted schedule. */
export const searchGaps = (N, points = 401) => Array.from({ length: points }, (_, k) => searchGap(N, k / (points - 1)))

/**
 * Evolve psi0 under H(s(t)) along the knots. Complex state as [re, im].
 * Returns { re, im, marks } where marks[k] is the state at knot k.
 * H(s)ψ is formed as (1 − s)Aψ + sBψ in preallocated arrays, because a
 * long run takes tens of thousands of steps.
 */
export function evolve(problem, knots, { stepScale = 0.1 } = {}) {
  const { A, B } = problem
  const d = A.length
  const hNorm = Math.max(matNorm(A), matNorm(B), 1e-9)
  const Af = new Float64Array(d * d)
  const Bf = new Float64Array(d * d)
  for (let i = 0; i < d; i += 1) for (let j = 0; j < d; j += 1) { Af[i * d + j] = A[i][j]; Bf[i * d + j] = B[i][j] }
  const re = Float64Array.from(problem.psi0)
  const im = new Float64Array(d)
  const tr = new Float64Array(d)
  const ti = new Float64Array(d)
  const k = Array.from({ length: 4 }, () => [new Float64Array(d), new Float64Array(d)])
  // dψ/dt = −i H ψ, so (re, im)' = (H im, −H re).
  const deriv = (s, r, i, [outR, outI]) => {
    for (let a = 0; a < d; a += 1) {
      let hr = 0
      let hi = 0
      const row = a * d
      for (let b = 0; b < d; b += 1) {
        const h = (1 - s) * Af[row + b] + s * Bf[row + b]
        if (h !== 0) { hr += h * r[b]; hi += h * i[b] }
      }
      outR[a] = hi
      outI[a] = -hr
    }
  }
  const stage = (src, f) => {
    for (let q = 0; q < d; q += 1) { tr[q] = re[q] + f * src[0][q]; ti[q] = im[q] + f * src[1][q] }
  }
  const marks = [{ re: Array.from(re), im: Array.from(im) }]
  for (let n = 1; n < knots.length; n += 1) {
    const t0 = knots[n - 1].t
    const t1 = knots[n].t
    const s0 = knots[n - 1].s
    const s1 = knots[n].s
    const span = t1 - t0
    if (span > 0) {
      const steps = Math.max(1, Math.ceil((span * hNorm) / stepScale))
      const dt = span / steps
      for (let j = 0; j < steps; j += 1) {
        const sa = s0 + ((s1 - s0) * j) / steps
        const sh = s0 + ((s1 - s0) * (j + 0.5)) / steps
        const sb = s0 + ((s1 - s0) * (j + 1)) / steps
        deriv(sa, re, im, k[0])
        stage(k[0], dt / 2)
        deriv(sh, tr, ti, k[1])
        stage(k[1], dt / 2)
        deriv(sh, tr, ti, k[2])
        stage(k[2], dt)
        deriv(sb, tr, ti, k[3])
        for (let q = 0; q < d; q += 1) {
          re[q] += (dt / 6) * (k[0][0][q] + 2 * k[1][0][q] + 2 * k[2][0][q] + k[3][0][q])
          im[q] += (dt / 6) * (k[0][1][q] + 2 * k[1][1][q] + 2 * k[2][1][q] + k[3][1][q])
        }
      }
    }
    marks.push({ re: Array.from(re), im: Array.from(im) })
  }
  return { re: Array.from(re), im: Array.from(im), marks }
}

const overlap2 = (g, st) => {
  const r = dot(g, st.re)
  const i = dot(g, st.im)
  return r * r + i * i
}

/**
 * One full run: spectrum, schedule, evolution. Returns
 * { spectrum, knots, overlaps (|⟨g(s)|ψ⟩|² at each grid s), success, minGap }.
 * Success is the probability of the final ground state of B.
 */
export function run(problem, T, schedule = 'linear', points = 201, sp = spectrum(problem, points)) {
  const gaps = problem.kind === 'search' ? searchGaps(problem.N, points) : sp.gap
  const knots = scheduleKnots(gaps, T, schedule)
  const { marks } = evolve(problem, knots)
  const overlaps = marks.map((st, k) => overlap2(sp.ground[k], st))
  return { spectrum: sp, knots, overlaps, success: overlaps[overlaps.length - 1], minGap: sp.minGap }
}

/** Final ground-state probability only (cheaper bookkeeping, same engine). */
export function successProbability(problem, T, schedule = 'linear', points = 201) {
  return run(problem, T, schedule, points).success
}

/** Landau-Zener by simulation: probability of ending in the excited state
 *  after a sweep at rate v with coupling a, over the detuning range W. */
export function landauZenerSimulated(a, v, W = LZ_WIDTH) {
  const p = landauZenerProblem(a, W)
  return 1 - successProbability(p, W / v, 'linear', 2)
}

/** Smallest T on a doubling-then-bisection search with success ≥ target.
 *  Scans upward so that an early lucky oscillation is still found first. */
export function timeToReach(problemFor, schedule, target = 0.9, { tMin = 0.5, tMax = 1e5 } = {}) {
  const ok = (T) => successProbability(problemFor(), T, schedule, problemFor().kind === 'search' ? 401 : 201) >= target
  let lo = tMin
  let hi = tMin
  while (!ok(hi)) {
    lo = hi
    hi *= 1.25
    if (hi > tMax) return Infinity
  }
  for (let i = 0; i < 30; i += 1) {
    const mid = (lo + hi) / 2
    if (ok(mid)) hi = mid
    else lo = mid
  }
  return hi
}

// --- QAOA as a Trotterised schedule --------------------------------------

/** Success after p alternating layers e^{−iγₖ B} e^{−iβₖ A} approximating a
 *  linear schedule of total time T, with sₖ = (k − ½)/p, γₖ = sₖ T/p and
 *  βₖ = (1 − sₖ) T/p. Qubit problems only (A = −Σ X, B diagonal). */
export function trotterSuccess(problem, T, p) {
  const { n, B } = problem
  const d = 2 ** n
  let re = problem.psi0.slice()
  let im = new Array(d).fill(0)
  const dt = T / p
  for (let k = 1; k <= p; k += 1) {
    const s = (k - 0.5) / p
    const beta = (1 - s) * dt
    const gamma = s * dt
    // e^{−iβ A} with A = −Σ X is ⊗ e^{iβ X} = cos β + i sin β X on each qubit.
    const c = Math.cos(beta)
    const sn = Math.sin(beta)
    for (let q = 0; q < n; q += 1) {
      const nr = re.slice()
      const ni = im.slice()
      for (let x = 0; x < d; x += 1) {
        const y = x ^ (1 << q)
        nr[x] = c * re[x] - sn * im[y]
        ni[x] = c * im[x] + sn * re[y]
      }
      re = nr
      im = ni
    }
    for (let x = 0; x < d; x += 1) {
      const ph = -gamma * B[x][x]
      const cr = Math.cos(ph)
      const ci = Math.sin(ph)
      const r = re[x]
      re[x] = r * cr - im[x] * ci
      im[x] = r * ci + im[x] * cr
    }
  }
  const g = groundIndex(problem.costs)
  return re[g] * re[g] + im[g] * im[g]
}

export const groundIndex = (costs) => costs.reduce((best, c, i) => (c < costs[best] ? i : best), 0)

// --- annealing at a temperature -------------------------------------------

/** Boltzmann probability of the ground state at temperature kT, over the
 *  problem's own energies: the distribution an anneal that ends in thermal
 *  equilibrium would sample. */
export function thermalGroundProbability(energies, kT) {
  const e0 = Math.min(...energies)
  if (kT <= 0) return 1 / energies.filter((e) => e === e0).length
  const w = energies.map((e) => Math.exp(-(e - e0) / kT))
  return w[energies.indexOf(e0)] / w.reduce((a, b) => a + b, 0)
}

// --- QUBO -----------------------------------------------------------------

/** f(x) = Σ Qᵢⱼ xᵢ xⱼ (i ≤ j, upper triangle) + offset for bits x. */
export function quboValue(Q, bits, offset = 0) {
  let f = offset
  for (let i = 0; i < Q.length; i += 1) for (let j = i; j < Q.length; j += 1) f += Q[i][j] * bits[i] * bits[j]
  return f
}

/** All 2ⁿ values, ascending by index (bit i of the index is xᵢ). */
export function quboTable(Q, offset = 0) {
  const n = Q.length
  return Array.from({ length: 2 ** n }, (_, x) => {
    const bits = Array.from({ length: n }, (_, i) => (x >> i) & 1)
    return { bits, value: quboValue(Q, bits, offset) }
  })
}

/** The chapter's choose-one problem: reward weights w, and a penalty
 *  P (x₁ + … + xₙ − 1)² for choosing anything but exactly one. Expanded into
 *  a QUBO with xᵢ² = xᵢ: diagonal −wᵢ − P, off-diagonal 2P, offset P. */
export function chooseOneQubo(w, P) {
  const n = w.length
  const Q = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    if (i === j) return -w[i] - P
    return j > i ? 2 * P : 0
  }))
  return { Q, offset: P }
}

/** Direct evaluation, for checking the expansion: −Σ wᵢ xᵢ + P (Σ xᵢ − 1)². */
export const chooseOneValue = (w, P, bits) => -w.reduce((a, wi, i) => a + wi * bits[i], 0) + P * (bits.reduce((a, b) => a + b, 0) - 1) ** 2

export function quboMinimum(Q, offset = 0) {
  const table = quboTable(Q, offset)
  const min = Math.min(...table.map((r) => r.value))
  return { value: min, argmin: table.filter((r) => Math.abs(r.value - min) < 1e-12).map((r) => r.bits.join('')) }
}

/** The choose-one weights of the chapter. */
export const CHOOSE_WEIGHTS = [3, 2, 1]

/** The smallest T at which search reaches success 0.9, by timeToReach with
 *  the linear and the gap-adapted schedule (rounded; the test recomputes
 *  them). Linear grows about 2.9 N, adapted about 3.4 √N. */
export const SEARCH_T90 = [
  { N: 4, linear: 9.85, adapted: 7.56 },
  { N: 16, linear: 46.1, adapted: 14.2 },
  { N: 64, linear: 185.5, adapted: 27.2 },
  { N: 256, linear: 749.4, adapted: 54.0 },
]
