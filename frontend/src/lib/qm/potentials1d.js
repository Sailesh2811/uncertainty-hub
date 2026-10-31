/**
 * Potentials in One Dimension: the physics module behind the QTM 02 lesson
 * of the same name.
 *
 * Units are chosen for an electron at atomic scale: energies in eV, lengths
 * in nm, times in femtoseconds. The one constant that matters is
 * C = ħ²/2m in eV·nm², so the time-independent Schrödinger equation reads
 *
 *     −C ψ''(x) + V(x) ψ(x) = E ψ(x),
 *
 * and a wavenumber is k = √(E/C) in 1/nm. A different mass scales C.
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections
 * 2.1, 2.2, 2.5 and 2.6 (the finite square well with half-width a), with
 * the barrier and step results of Problems 2.33 to 2.35, and Shankar,
 * Principles of Quantum Mechanics, Chapter 5.
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here; OneDimensionalPotentialsChapter.test.jsx and
 * PotentialWellLab.test.jsx pin them.
 */

// CODATA 2018 exact and recommended values.
export const HBAR = 1.054571817e-34 // J s
export const ME = 9.1093837015e-31 // kg, electron mass
export const EV = 1.602176634e-19 // J
export const H_EV_FS = (2 * Math.PI * HBAR) / EV * 1e15 // h in eV·fs, 4.1357
export const HBAR_EV_FS = H_EV_FS / (2 * Math.PI) // ħ in eV·fs, 0.6582

/** ħ²/2m in eV·nm² for a particle of mass m (kg); 0.0381 for an electron. */
export const cOf = (mass = ME) => (HBAR * HBAR) / (2 * mass) / EV * 1e18
export const C_E = cOf(ME)

/** Wavenumber in 1/nm for a kinetic energy K (eV). Imaginary K gives NaN. */
export const kOf = (K, C = C_E) => Math.sqrt(K / C)

/** Decay constant κ in 1/nm under a wall V0 above E. */
export const kappaOf = (V0, E, C = C_E) => Math.sqrt((V0 - E) / C)

// ── the infinite square well, 0 < x < L ─────────────────────────────────────

/** E_n = n²π²C/L², in eV. */
export const wellEnergy = (n, L, C = C_E) => (n * n * Math.PI * Math.PI * C) / (L * L)

/** ψ_n(x) = √(2/L) sin(nπx/L) inside, 0 outside. */
export function wellPsi(n, x, L) {
  if (x <= 0 || x >= L) return 0
  return Math.sqrt(2 / L) * Math.sin((n * Math.PI * x) / L)
}

/** ∫ f over [a, b] by Simpson's rule on n (even) intervals. */
export function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i += 1) s += (i % 2 ? 4 : 2) * f(a + i * h)
  return (s * h) / 3
}

/** ⟨ψm|ψn⟩ for the well, by quadrature. */
export const wellOverlap = (m, n, L) => simpson((x) => wellPsi(m, x, L) * wellPsi(n, x, L), 0, L)

/** Probability of finding state n in [a, b]. */
export const wellProbability = (n, a, b, L) => simpson((x) => wellPsi(n, x, L) ** 2, Math.max(0, a), Math.min(L, b))

/** Photon wavelength (nm) for an energy gap ΔE (eV): λ = hc/ΔE. */
export const photonWavelength = (dE) => 1239.841984 / dE

// ── a superposition of the two lowest states ────────────────────────────────

/**
 * Ψ = (ψ1 e^(−iE1t/ħ) + ψ2 e^(−iE2t/ħ))/√2. Its density sloshes at the
 * angular frequency ω = (E2 − E1)/ħ, with period h/(E2 − E1).
 */
export const sloshPeriod = (L, C = C_E) => H_EV_FS / (wellEnergy(2, L, C) - wellEnergy(1, L, C))

/** |Ψ(x, t)|² for that superposition, t in fs. */
export function sloshDensity(x, t, L, C = C_E) {
  const w = (wellEnergy(2, L, C) - wellEnergy(1, L, C)) / HBAR_EV_FS
  const a = wellPsi(1, x, L)
  const b = wellPsi(2, x, L)
  return 0.5 * (a * a + b * b + 2 * a * b * Math.cos(w * t))
}

/** ⟨x⟩(t) = (L/2)(1 − (32/9π²) cos ωt), Griffiths Problem 2.5. */
export function sloshMeanX(t, L, C = C_E) {
  const w = (wellEnergy(2, L, C) - wellEnergy(1, L, C)) / HBAR_EV_FS
  return (L / 2) * (1 - (32 / (9 * Math.PI * Math.PI)) * Math.cos(w * t))
}

// ── the finite square well, V = −V0 for |x| < a ────────────────────────────

/** z0 = (a/ħ)√(2mV0) = a √(V0/C). */
export const z0Of = (V0, a, C = C_E) => a * Math.sqrt(V0 / C)

/** Bound states: one for every π/2 of z0, rounded up. */
export const boundCount = (z0) => Math.floor((2 * z0) / Math.PI) + 1

function bisect(f, lo, hi, iters = 200) {
  let flo = f(lo)
  for (let i = 0; i < iters; i += 1) {
    const mid = (lo + hi) / 2
    const fm = f(mid)
    if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm } else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * The roots z of the matching conditions, in order: even states solve
 * tan z = √((z0/z)² − 1), odd states −cot z = √((z0/z)² − 1). Root j lies
 * in (jπ/2, (j + 1)π/2) ∩ (0, z0).
 */
export function finiteWellRoots(z0) {
  const out = []
  const n = boundCount(z0)
  for (let j = 0; j < n; j += 1) {
    const lo = (j * Math.PI) / 2 + 1e-12
    const hi = Math.min(((j + 1) * Math.PI) / 2 - 1e-12, z0 - 1e-12)
    if (hi <= lo) break
    const rhs = (z) => Math.sqrt(Math.max(0, (z0 / z) ** 2 - 1))
    const f = j % 2 === 0 ? (z) => Math.tan(z) - rhs(z) : (z) => -1 / Math.tan(z) - rhs(z)
    out.push(bisect(f, lo, hi))
  }
  return out
}

/**
 * Bound states of the finite well: for each, the energy E (eV, measured from
 * the bottom of the well, so 0 < E < V0), its parity, k inside and κ
 * outside (1/nm), and the decay length 1/κ.
 */
export function finiteWellStates(V0, a, C = C_E) {
  const z0 = z0Of(V0, a, C)
  return finiteWellRoots(z0).map((z, j) => {
    const k = z / a
    const kappa = Math.sqrt(z0 * z0 - z * z) / a
    return { n: j + 1, parity: j % 2 === 0 ? 'even' : 'odd', z, E: C * k * k, k, kappa, depth: 1 / kappa }
  })
}

/** A normalised finite-well wavefunction, x from the centre. */
export function finiteWellPsi(state, x, a) {
  const { k, kappa, parity } = state
  const inside = parity === 'even' ? (y) => Math.cos(k * y) : (y) => Math.sin(k * y)
  const edge = inside(a)
  const f = (y) => (Math.abs(y) <= a ? inside(y) : Math.sign(y) ** (parity === 'even' ? 0 : 1) * edge * Math.exp(-kappa * (Math.abs(y) - a)))
  // ∫ inside² over (−a, a) plus 2 × edge²/(2κ) for the two tails.
  const inner = parity === 'even' ? a + Math.sin(2 * k * a) / (2 * k) : a - Math.sin(2 * k * a) / (2 * k)
  const norm = Math.sqrt(inner + (edge * edge) / kappa)
  return f(x) / norm
}

/** Probability of finding the particle outside the well, |x| > a. */
export function outsideProbability(state, a) {
  const { k, kappa, parity } = state
  const edge = parity === 'even' ? Math.cos(k * a) : Math.sin(k * a)
  const inner = parity === 'even' ? a + Math.sin(2 * k * a) / (2 * k) : a - Math.sin(2 * k * a) / (2 * k)
  const tails = (edge * edge) / kappa
  return tails / (inner + tails)
}

// ── scattering: probability current, the step and the barrier ──────────────

/** j = (ħ/m) Im(ψ* ψ') for ψ = A e^(ikx), in units of ħ/m: k|A|². */
export const planeWaveCurrent = (k, A = 1) => k * A * A

/** A step of height V0 at x = 0, a particle from the left with energy E. */
export function stepRT(E, V0) {
  if (E <= V0) return { R: 1, T: 0 }
  const k1 = Math.sqrt(E)
  const k2 = Math.sqrt(E - V0)
  return { R: ((k1 - k2) / (k1 + k2)) ** 2, T: (4 * k1 * k2) / (k1 + k2) ** 2 }
}

/**
 * Exact transmission through a rectangular barrier of height V0 and width w
 * (nm), Griffiths Problem 2.33. Below the top it is
 * 1/(1 + V0² sinh²(κw)/(4E(V0 − E))); above, sinh becomes sin.
 */
export function barrierT(E, V0, w, C = C_E) {
  if (E <= 0) return 0
  if (V0 === 0 || w === 0) return 1
  if (Math.abs(E - V0) < 1e-12) return 1 / (1 + (V0 * w * w) / (4 * C))
  if (E < V0) {
    const s = Math.sinh(kappaOf(V0, E, C) * w)
    return 1 / (1 + (V0 * V0 * s * s) / (4 * E * (V0 - E)))
  }
  const s = Math.sin(Math.sqrt((E - V0) / C) * w)
  return 1 / (1 + (V0 * V0 * s * s) / (4 * E * (E - V0)))
}

/** The thick-barrier form: T ≈ 16 (E/V0)(1 − E/V0) e^(−2κw). */
export function barrierTThick(E, V0, w, C = C_E) {
  return 16 * (E / V0) * (1 - E / V0) * Math.exp(-2 * kappaOf(V0, E, C) * w)
}

/** Energies above the top where the barrier is transparent: k'w = nπ. */
export const transparentEnergy = (n, V0, w, C = C_E) => V0 + C * ((n * Math.PI) / w) ** 2

/**
 * The wave across a barrier, by propagating (ψ, ψ') through the regions.
 * On the right ψ = e^(ikx); stepping back to the left gives the incident
 * amplitude A and reflected B, and T = 1/|A|². Returns a sampler of |ψ|²
 * normalised to an incident wave of amplitude 1, plus R and T.
 */
export function barrierWave(E, V0, w, C = C_E) {
  const k = Math.sqrt(E / C)
  const q2 = (E - V0) / C
  // Complex numbers as [re, im].
  const mul = (a, s) => [a[0] * s, a[1] * s]
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
  const cis = (t) => [Math.cos(t), Math.sin(t)]
  // Propagate (ψ, ψ') over a signed distance d where ψ'' = −q2 ψ.
  const step = ([p, dp], d, qq) => {
    if (Math.abs(qq) < 1e-14) return [add(p, mul(dp, d)), dp]
    if (qq > 0) {
      const q = Math.sqrt(qq)
      return [add(mul(p, Math.cos(q * d)), mul(dp, Math.sin(q * d) / q)), add(mul(p, -q * Math.sin(q * d)), mul(dp, Math.cos(q * d)))]
    }
    const q = Math.sqrt(-qq)
    return [add(mul(p, Math.cosh(q * d)), mul(dp, Math.sinh(q * d) / q)), add(mul(p, q * Math.sinh(q * d)), mul(dp, Math.cosh(q * d)))]
  }
  // At x = w (right edge): ψ = e^(ikw), ψ' = ik e^(ikw).
  const right = [cis(k * w), mul([-Math.sin(k * w), Math.cos(k * w)], k)]
  const left = step(right, -w, q2)
  // At x = 0: ψ = A + B, ψ' = ik(A − B), so A = (ψ + ψ'/(ik))/2.
  const overIk = (z) => [z[1] / k, -z[0] / k]
  const A = mul(add(left[0], overIk(left[1])), 0.5)
  const B = mul(add(left[0], mul(overIk(left[1]), -1)), 0.5)
  const A2 = A[0] ** 2 + A[1] ** 2
  const T = 1 / A2
  const R = (B[0] ** 2 + B[1] ** 2) / A2
  const scale = 1 / Math.sqrt(A2)
  const density = (x) => {
    let psi
    if (x <= 0) psi = add(mul([A[0] * Math.cos(k * x) - A[1] * Math.sin(k * x), A[0] * Math.sin(k * x) + A[1] * Math.cos(k * x)], 1),
      [B[0] * Math.cos(k * x) + B[1] * Math.sin(k * x), -B[0] * Math.sin(k * x) + B[1] * Math.cos(k * x)])
    else if (x >= w) psi = cis(k * x)
    else psi = step(right, x - w, q2)[0]
    return (psi[0] ** 2 + psi[1] ** 2) * scale * scale
  }
  return { T, R, density }
}

// ── a finite-difference solver ──────────────────────────────────────────────

/**
 * The grid Hamiltonian on N interior points of [x0, x1], with ψ = 0 at both
 * ends: H_ii = 2C/h² + V(x_i), H_i,i±1 = −C/h². Its eigenvalues
 * approximate the energies; the error falls as h².
 */
export function gridHamiltonian(V, x0, x1, N, C = C_E) {
  const h = (x1 - x0) / (N + 1)
  const xs = Array.from({ length: N }, (_, i) => x0 + (i + 1) * h)
  return { xs, h, diag: xs.map((x) => (2 * C) / (h * h) + V(x)), off: -C / (h * h) }
}

/** How many eigenvalues of the tridiagonal (diag, off) lie below λ (Sturm). */
function countBelow(diag, off, lam) {
  let count = 0
  let d = 1
  for (let i = 0; i < diag.length; i += 1) {
    d = diag[i] - lam - (i ? (off * off) / d : 0)
    if (d === 0) d = 1e-300
    if (d < 0) count += 1
  }
  return count
}

/** The lowest `count` eigenvalues, by bisection on the Sturm count. */
export function lowestEigenvalues({ diag, off }, count) {
  const lo0 = Math.min(...diag) - 2 * Math.abs(off)
  const hi0 = Math.max(...diag) + 2 * Math.abs(off)
  const out = []
  for (let j = 0; j < Math.min(count, diag.length); j += 1) {
    let lo = lo0
    let hi = hi0
    for (let it = 0; it < 100; it += 1) {
      const mid = (lo + hi) / 2
      if (countBelow(diag, off, mid) > j) hi = mid
      else lo = mid
    }
    out.push((lo + hi) / 2)
  }
  return out
}

/** The eigenvector for eigenvalue λ, by inverse iteration, normalised so ∫ψ² dx = 1. */
export function eigenvector({ diag, off, h }, lam) {
  const n = diag.length
  let v = Array.from({ length: n }, (_, i) => 1 + 0.01 * Math.sin(i))
  const shift = lam + 1e-9 * (1 + Math.abs(lam))
  for (let it = 0; it < 4; it += 1) {
    // Solve (H − shift) y = v with the Thomas algorithm.
    const c = new Array(n)
    const d = new Array(n)
    let b = diag[0] - shift
    c[0] = off / b
    d[0] = v[0] / b
    for (let i = 1; i < n; i += 1) {
      b = diag[i] - shift - off * c[i - 1]
      c[i] = off / b
      d[i] = (v[i] - off * d[i - 1]) / b
    }
    const y = new Array(n)
    y[n - 1] = d[n - 1]
    for (let i = n - 2; i >= 0; i -= 1) y[i] = d[i] - c[i] * y[i + 1]
    const norm = Math.sqrt(y.reduce((s, x) => s + x * x, 0) * h)
    v = y.map((x) => x / norm)
  }
  // Fix the sign: first sizeable entry positive.
  const first = v.find((x) => Math.abs(x) > 1e-6) || 1
  return first < 0 ? v.map((x) => -x) : v
}

/** Grid energies of the infinite well, exact for the grid: (2C/h²)(1 − cos(nπh/L)). */
export const gridWellEnergy = (n, L, N, C = C_E) => {
  const h = L / (N + 1)
  return ((2 * C) / (h * h)) * (1 - Math.cos((n * Math.PI * h) / L))
}

/** Solve a potential on a box [x0, x1] and return the lowest states. */
export function solveGrid(V, x0, x1, N, count, C = C_E) {
  const H = gridHamiltonian(V, x0, x1, N, C)
  return lowestEigenvalues(H, count).map((E) => ({ E, psi: eigenvector(H, E), xs: H.xs }))
}
