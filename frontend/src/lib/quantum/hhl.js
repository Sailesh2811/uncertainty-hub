// Numerics for the HHL project (components/projects/HHLLab.jsx and the code
// track in backend/content/projects/hhl-linear-systems.json).
//
// Convention, shared with the code track:
//   * System qubit 0 holds |b> = cos(beta)|0> + sin(beta)|1>, prepared by RY(2 beta).
//   * Clock qubits 1..n; clock qubit 1 + j controls U^(2^j), so it holds bit j
//     of the clock value y (Qiskit order). N = 2^n.
//   * U = exp(iAt). An eigenvalue lam has phase phi = lam t / 2pi, and the clock
//     value y reads lamHat(y) = 2 pi y / (N t). The clock therefore covers
//     eigenvalues from 0 up to (not including) LAMBDA = 2 pi / t; anything at or
//     above LAMBDA wraps round and reads as a small eigenvalue.
//   * Ancilla qubit n + 1 turns by RY(2 arcsin f(y)) with f(y) = min(1, C / lamHat(y))
//     for y >= 1 and f(0) = 0 (no rotation), as one uniformly controlled RY.
//   * Then the phase estimation is undone. A run is KEPT when the ancilla reads 1
//     and the clock reads 0 (rule 'keep'); rule 'anc' keeps every ancilla-1 run.
//
// Everything is computed from the circuit, exactly: no eigenvalue is rounded to
// the grid. Phase estimation of phi leaves amplitude
//   alpha(y) = (1/N) sum_k exp(2 pi i k (phi - y/N))
// on clock value y, and undoing it maps clock value y back to clock value z with
//   V[y][z] = (1/N) sum_k exp(2 pi i k (phi - y/N)) (-1)^popcount(k & z).
// For z = 0 the kept amplitude on eigenvector j is beta_j sum_y |alpha_j(y)|^2 f(y):
// HHL divides by an AVERAGE of lamHat over the phase-estimation spread. All of this
// matches Qiskit's statevector to 1e-15 (pinned in hhl.test.js).

export const TEXTBOOK_T = (3 * Math.PI) / 4

/** Eigenvalues (ascending) and unit eigenvectors of the real symmetric [[a, c], [c, d]]. */
export function eig2(a, c, d) {
  const m = (a + d) / 2
  const r = Math.hypot((a - d) / 2, c)
  const th = 0.5 * Math.atan2(2 * c, a - d)
  // u for lamMax = m + r is (cos th, sin th); the other is perpendicular.
  return {
    lam: [m - r, m + r],
    vec: [[-Math.sin(th), Math.cos(th)], [Math.cos(th), Math.sin(th)]],
  }
}

/** Largest |c| that keeps [[a, c], [c, d]] with smallest eigenvalue >= floor. */
export function maxOffDiagonal(a, d, floor = 0.05) {
  const m = (a + d) / 2 - floor
  const h = (a - d) / 2
  return m > Math.abs(h) ? Math.sqrt(m * m - h * h) : 0
}

/** The exact classical answer: normalised x = A^-1 b and what a reader would ask of it. */
export function classical({ a, c, d, beta }) {
  const { lam, vec } = eig2(a, c, d)
  const b = [Math.cos(beta), Math.sin(beta)]
  const bEig = vec.map((u) => u[0] * b[0] + u[1] * b[1])
  const xr = [0, 1].map((s) => bEig[0] / lam[0] * vec[0][s] + bEig[1] / lam[1] * vec[1][s])
  const nx = Math.hypot(xr[0], xr[1])
  const x = [xr[0] / nx, xr[1] / nx]
  return { lam, vec, b, bEig, xRaw: xr, x, kappa: lam[1] / lam[0], z: x[0] ** 2 - x[1] ** 2 }
}

export const lamHat = (y, n, t) => (2 * Math.PI * y) / (2 ** n * t)
export const clockTop = (t) => (2 * Math.PI) / t

/** f(y): the ancilla's 1-amplitude after the rotation, per clock value. */
export function rotation(n, t, C) {
  const N = 2 ** n
  const f = new Array(N).fill(0)
  for (let y = 1; y < N; y++) f[y] = Math.min(1, C / lamHat(y, n, t))
  return f
}

const popParity = (v) => {
  let p = 0
  while (v) { p ^= v & 1; v >>= 1 }
  return p
}

/** V[y][z] for one eigenphase, as { re, im } arrays of arrays. Column z = 0 is alpha(y). */
export function qpeMatrix(phi, n) {
  const N = 2 ** n
  const re = []
  const im = []
  for (let y = 0; y < N; y++) {
    const r = new Array(N).fill(0)
    const i = new Array(N).fill(0)
    for (let k = 0; k < N; k++) {
      const ang = 2 * Math.PI * k * (phi - y / N)
      const cr = Math.cos(ang) / N
      const ci = Math.sin(ang) / N
      for (let z = 0; z < N; z++) {
        const s = popParity(k & z) ? -1 : 1
        r[z] += s * cr
        i[z] += s * ci
      }
    }
    re.push(r)
    im.push(i)
  }
  return { re, im }
}

/** P(clock = y) after phase estimation of a single eigenphase phi. */
export function qpeProbs(phi, n) {
  const N = 2 ** n
  const out = new Array(N)
  for (let y = 0; y < N; y++) {
    let r = 0
    let i = 0
    for (let k = 0; k < N; k++) {
      const ang = 2 * Math.PI * k * (phi - y / N)
      r += Math.cos(ang)
      i += Math.sin(ang)
    }
    out[y] = (r * r + i * i) / (N * N)
  }
  return out
}

/**
 * Run the whole HHL circuit for a 2x2 system. Returns the exact outcome
 * probabilities the measurement would sample, for both post-selection rules.
 */
export function hhl({ a, c, d, beta, n, t, C }) {
  const cl = classical({ a, c, d, beta })
  const N = 2 ** n
  const f = rotation(n, t, C)
  const phis = cl.lam.map((l) => (l * t) / (2 * Math.PI))
  const wrapped = cl.lam[1] >= clockTop(t) - 1e-12

  // Clock distribution straight after phase estimation, and the amplitude left on
  // each clock value z after the uncompute, per ancilla branch:
  //   s1_z = sum_j beta_j w_j(z) u_j with w(z) = sum_y conj(V[y][z]) f(y) V[y][0],
  //   s0_z the same with sqrt(1 - f(y)^2): the ancilla-0 branch the noise model needs.
  const clock = new Array(N).fill(0)
  const branch = (g) => ({ g, re: Array.from({ length: N }, () => [0, 0]), im: Array.from({ length: N }, () => [0, 0]) })
  const one = branch(f)
  const zero = branch(f.map((v) => Math.sqrt(1 - v * v)))
  let pAnc = 0
  phis.forEach((phi, j) => {
    const V = qpeMatrix(phi, n)
    const bj = cl.bEig[j]
    const u = cl.vec[j]
    for (let y = 0; y < N; y++) {
      const p = V.re[y][0] ** 2 + V.im[y][0] ** 2
      clock[y] += bj * bj * p
      pAnc += bj * bj * p * f[y] * f[y]
    }
    for (const br of [one, zero]) {
      for (let z = 0; z < N; z++) {
        let wr = 0
        let wi = 0
        for (let y = 0; y < N; y++) {
          if (!br.g[y]) continue
          const ar = V.re[y][z]
          const ai = -V.im[y][z]
          const cr = V.re[y][0]
          const ci = V.im[y][0]
          wr += br.g[y] * (ar * cr - ai * ci)
          wi += br.g[y] * (ar * ci + ai * cr)
        }
        for (let s = 0; s < 2; s++) {
          br.re[z][s] += bj * wr * u[s]
          br.im[z][s] += bj * wi * u[s]
        }
      }
    }
  })

  const sRe = one.re
  const sIm = one.im
  const pOf = (br, z, s) => br.re[z][s] ** 2 + br.im[z][s] ** 2
  const keep = [pOf(one, 0, 0), pOf(one, 0, 1)]
  const keep0 = [pOf(zero, 0, 0), pOf(zero, 0, 1)]
  const anc = [0, 0]
  const anc0 = [0, 0]
  let ancOverlap = 0
  for (let z = 0; z < N; z++) {
    for (let s = 0; s < 2; s++) {
      anc[s] += pOf(one, z, s)
      anc0[s] += pOf(zero, z, s)
    }
    const or = cl.x[0] * sRe[z][0] + cl.x[1] * sRe[z][1]
    const oi = cl.x[0] * sIm[z][0] + cl.x[1] * sIm[z][1]
    ancOverlap += or * or + oi * oi
  }
  const pKeep = keep[0] + keep[1]
  const kr = cl.x[0] * sRe[0][0] + cl.x[1] * sRe[0][1]
  const ki = cl.x[0] * sIm[0][0] + cl.x[1] * sIm[0][1]
  const nk = Math.sqrt(pKeep) || 1
  return {
    ...cl,
    n,
    t,
    C,
    N,
    f,
    phis,
    wrapped,
    clipped: C > cl.lam[0] + 1e-12,
    clock,
    pAnc,
    pKeep,
    keep,
    anc,
    keep0,
    anc0,
    xKeep: [sRe[0][0] / nk, sRe[0][1] / nk],
    fidKeep: pKeep > 0 ? (kr * kr + ki * ki) / pKeep : 0,
    fidAnc: pAnc > 0 ? ancOverlap / pAnc : 0,
    zKeep: pKeep > 0 ? (keep[0] - keep[1]) / pKeep : 0,
    zAnc: pAnc > 0 ? (anc[0] - anc[1]) / pAnc : 0,
  }
}

// ── Hardware ────────────────────────────────────────────────────────────────

/**
 * Two-qubit gates after transpiling to {cx, rz, sx, x} on all-to-all
 * connectivity: twice the phase estimation (n controlled U^(2^j) at 2 CNOTs,
 * n(n - 1)/2 controlled phases at 2, floor(n/2) swaps at 3) plus a uniformly
 * controlled RY at 2^n. Equal to Qiskit's count at optimization_level=1 for a
 * generic A, n = 2 to 6 (the textbook A saves a few, because U^4 = I there).
 */
export const cnotCount = (n) => 2 * (2 * n + n * (n - 1) + 3 * Math.floor(n / 2)) + 2 ** n

// Qiskit 1.x, optimization_level=1, seed_transpiler=0, generic A: the same circuit
// on a line of n + 2 qubits (routing adds SWAPs), and with the rotation written as
// one multi-controlled RY per clock value instead of the uniformly controlled RY.
export const QISKIT_LINE_CX = { 2: 35, 3: 80, 4: 163, 5: 312, 6: 571 }
export const QISKIT_MCRY_CX = { 2: 52, 3: 164, 4: 402, 5: 1298, 6: 3612 }

/**
 * The flip model of CNOT noise. Each CNOT fails with probability eps and then
 * applies one of the 15 non-identity two-qubit Paulis at random; 8 of them flip a
 * given qubit (X or Y on it), 12 flip at least one of the two. A run is sorted by
 * what was flipped:
 *   * a clock qubit: the uncompute no longer returns the clock to 0, so the clock
 *     filter throws the run away (under the 'anc' rule it is a random answer);
 *   * the system qubit, inside a controlled U: the answer bit is random;
 *   * the ancilla, inside the rotation, an odd number of times: the run reports
 *     the ancilla-0 branch as if it were the 1 branch.
 * CNOTs by pair: clock-clock 2(n(n - 1) + 3 floor(n/2)), clock-system 4n,
 * clock-ancilla 2^n. Errors are treated as independent and as acting at the end
 * of their gate. (A global depolarising model, every outcome equally likely after
 * any error, was tried first: it let the clock filter clean the noise away and
 * picked the wrong clock size.) Qiskit Aer with a depolarising error on every CNOT
 * reads <Z> lower than this model by up to 0.12, more with more clock qubits.
 */
export function noisyOutcomes(run, eps, rule = 'keep') {
  const n = run.n
  const gcc = 2 * (n * (n - 1) + 3 * Math.floor(n / 2))
  const gcb = 4 * n
  const gca = 2 ** n
  const F0 = (1 - eps) ** cnotCount(n)
  const noClock = (1 - (12 * eps) / 15) ** gcc * (1 - (8 * eps) / 15) ** (gcb + gca)
  const pSys = 1 - (1 - (4 * eps) / 15) ** gcb
  const pAncFlip = 0.5 * (1 - (1 - (8 * eps) / 15) ** gca)
  const one = rule === 'keep' ? run.keep : run.anc
  const zero = rule === 'keep' ? run.keep0 : run.anc0
  const mix = (v) => [0, 1].map((s) => (1 - pSys) * v[s] + (pSys * (v[0] + v[1])) / 2)
  const m1 = mix(one)
  const m0 = mix(zero)
  const junk = rule === 'keep' ? 1 / 2 ** (n + 2) : 1 / 4
  const p = [0, 1].map((s) => noClock * ((1 - pAncFlip) * m1[s] + pAncFlip * m0[s]) + (1 - noClock) * junk)
  const pk = p[0] + p[1]
  return { F0, noClock, pSys, pAncFlip, p, pKept: pk, z: pk > 0 ? (p[0] - p[1]) / pk : 0 }
}

/** Expected error of the <Z> estimate: bias against the exact answer plus shot noise. */
export function zError(run, eps, shots, rule = 'keep') {
  const o = noisyOutcomes(run, eps, rule)
  const bias = o.z - run.z
  const sd = Math.sqrt(Math.max(0, 1 - o.z * o.z) / Math.max(1e-12, shots * o.pKept))
  return { ...o, bias, sd, rms: Math.hypot(bias, sd) }
}

/** The same quantities for each clock size, to find the best one for a device. */
export function clockSweep(params, eps, shots, rule = 'keep', ns = [2, 3, 4, 5, 6, 7]) {
  return ns.map((n) => {
    const run = hhl({ ...params, n })
    return { n, cx: cnotCount(n), fid: rule === 'keep' ? run.fidKeep : run.fidAnc, ...zError(run, eps, shots, rule) }
  })
}

/**
 * One batch of shots: draw each run's outcome and keep the ones the rule keeps.
 * Returns the counts and the estimate of <Z> with its standard error.
 */
export function sampleRun(run, shots, rng = Math.random, { eps = 0, rule = 'keep' } = {}) {
  const { p } = noisyOutcomes(run, eps, rule)
  let k0 = 0
  let k1 = 0
  for (let i = 0; i < shots; i++) {
    const u = rng()
    if (u < p[0]) k0++
    else if (u < p[0] + p[1]) k1++
  }
  const kept = k0 + k1
  const z = kept ? (k0 - k1) / kept : 0
  return { shots, k0, k1, kept, z, se: kept ? Math.sqrt(Math.max(0, 1 - z * z) / kept) : Infinity }
}

/** Shots needed for a standard error eps on <Z>: (1 - z^2) / (eps^2 P(kept)). */
export const shotsNeeded = (z, pKept, eps) => (1 - z * z) / (eps * eps * pKept)
