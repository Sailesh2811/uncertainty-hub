// Trotterized transverse-field Ising dynamics + error mitigation (ZNE / PEC).
// Pure JS, no deps. Reproduces the "utility before fault tolerance" workflow of
// Kim et al. (2023, Nature) and the sparse Pauli–Lindblad PEC of van den Berg et
// al. (2023): evolve a TFIM under Trotter steps, model the depolarizing decay of
// a Pauli observable with circuit depth, then recover the ideal value with
// zero-noise extrapolation and probabilistic error cancellation — exposing the
// bias/variance and sampling-overhead trade-off between the two methods.
//
// The ideal dynamics are computed EXACTLY on a small statevector (little-endian,
// {re, im, n}); the noise + mitigation layer then operates on that ground truth.

// --- statevector primitives --------------------------------------------------

function zeroState(n) {
  const s = { re: new Float64Array(1 << n), im: new Float64Array(1 << n), n }
  s.re[0] = 1
  return s
}

// RX(theta) = exp(-i theta/2 X) on qubit q.
function applyRX(s, q, theta) {
  const { re, im, n } = s
  const c = Math.cos(theta / 2), sn = Math.sin(theta / 2) // -i sin: (a,b)->(c a - i sn b, ...)
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    // |0> row: c*a - i*sn*b ; |1> row: -i*sn*a + c*b
    re[i] = c * ar + sn * bi
    im[i] = c * ai - sn * br
    re[j] = sn * ai + c * br
    im[j] = -sn * ar + c * bi
  }
}

// RZZ(theta) = exp(-i theta/2 Z_a Z_b): diagonal phase e^{∓iθ/2} for parallel/anti.
function applyRZZ(s, a, b, theta) {
  const { re, im, n } = s
  const ca = Math.cos(theta / 2), sa = Math.sin(theta / 2)
  const ma = 1 << a, mb = 1 << b
  for (let i = 0; i < (1 << n); i++) {
    const par = ((i & ma) ? 1 : 0) ^ ((i & mb) ? 1 : 0) // 0 => z_a z_b = +1
    // phase = exp(-i theta/2 * z) with z = +1 (par 0) or -1 (par 1)
    const ph = par ? sa : -sa // imaginary part sign
    const ar = re[i], ai = im[i]
    re[i] = ca * ar - ph * ai
    im[i] = ca * ai + ph * ar
  }
}

// --- Trotterized TFIM evolution ---------------------------------------------
// H = -J Σ Z_i Z_{i+1} - h Σ X_i. Each Trotter step: RZZ(2 J dt) on all edges,
// then RX(2 h dt) on all sites. We expose the two rotation angles directly
// (thetaJ, thetaH) as in the Kim experiment (RZZ Clifford at thetaJ = π/2).

export function evolveTFIM(n, steps, thetaJ, thetaH, ring = true) {
  const s = zeroState(n)
  const edges = []
  for (let i = 0; i < n - 1; i++) edges.push([i, i + 1])
  if (ring && n > 2) edges.push([n - 1, 0])
  for (let t = 0; t < steps; t++) {
    for (const [a, b] of edges) applyRZZ(s, a, b, thetaJ)
    for (let q = 0; q < n; q++) applyRX(s, q, thetaH)
  }
  return { state: s, edges }
}

// ⟨Z_q⟩ for a single site.
export function expectZ(state, q) {
  const { re, im, n } = state
  const mask = 1 << q
  let ev = 0
  for (let i = 0; i < (1 << n); i++) {
    const p = re[i] * re[i] + im[i] * im[i]
    ev += (i & mask) ? -p : p
  }
  return ev
}

// Average magnetization ⟨M⟩ = (1/n) Σ ⟨Z_i⟩.
export function magnetization(state) {
  let m = 0
  for (let q = 0; q < state.n; q++) m += expectZ(state, q)
  return m / state.n
}

// Ideal magnetization after `steps` Trotter steps.
export function idealMagnetization(n, steps, thetaJ, thetaH, ring = true) {
  return magnetization(evolveTFIM(n, steps, thetaJ, thetaH, ring).state)
}

// Number of noisy two-qubit gates in the circuit (dominant error source).
export function twoQubitGateCount(n, steps, ring = true) {
  const edges = ring && n > 2 ? n : n - 1
  return steps * edges
}

// --- noise model -------------------------------------------------------------
// Global-depolarizing model: a Pauli observable decays as ⟨O⟩_noisy =
// e^{-Γ·λ} ⟨O⟩_ideal, where Γ is the total noise strength (per-2q-gate error ×
// gate count) and λ is the ZNE noise-scale factor (λ = 1 is the bare device).

export function noiseStrength(errorRate, gateCount) {
  return errorRate * gateCount
}

export function noisyExpectation(ideal, gamma, lambda = 1) {
  return Math.exp(-gamma * lambda) * ideal
}

// --- seeded Gaussian shot noise ---------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function makeGaussian(seed) {
  const rng = mulberry32(seed)
  return function () {
    let u = 0, v = 0
    while (u === 0) u = rng()
    while (v === 0) v = rng()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
}

// Standard error of an expectation value in [-1,1] from `shots` samples.
export function shotSigma(value, shots) {
  return Math.sqrt(Math.max(1e-6, 1 - value * value) / shots)
}

// --- zero-noise extrapolation ------------------------------------------------
// Measure the observable at noise scale factors λ (with shot noise), then
// extrapolate to λ = 0. Linear (Richardson) is simple but biased for an
// exponential decay; exponential extrapolation is unbiased under this model.

export function measureNoisyPoints(ideal, gamma, lambdas, shots, seed = 1) {
  const gauss = makeGaussian(seed)
  return lambdas.map((lam) => {
    const val = noisyExpectation(ideal, gamma, lam)
    const noisy = val + gauss() * shotSigma(val, shots)
    return { lambda: lam, value: noisy, ideal: val }
  })
}

// Weighted linear least-squares y = a + b·λ; ZNE value = a (intercept at λ=0).
export function zneLinear(points) {
  const N = points.length
  let sx = 0, sy = 0, sxx = 0, sxy = 0
  for (const p of points) { sx += p.lambda; sy += p.value; sxx += p.lambda * p.lambda; sxy += p.lambda * p.value }
  const denom = N * sxx - sx * sx
  const b = denom !== 0 ? (N * sxy - sx * sy) / denom : 0
  const a = (sy - b * sx) / N
  return { value: a, slope: b, model: 'linear' }
}

// Exponential fit y = A·e^{-B λ} via log-linear regression on |y| (sign kept).
export function zneExponential(points) {
  const sign = points[0].value >= 0 ? 1 : -1
  const usable = points.filter((p) => sign * p.value > 1e-9)
  if (usable.length < 2) return { value: zneLinear(points).value, model: 'exp(fallback)' }
  let sx = 0, sy = 0, sxx = 0, sxy = 0
  const N = usable.length
  for (const p of usable) {
    const ly = Math.log(sign * p.value)
    sx += p.lambda; sy += ly; sxx += p.lambda * p.lambda; sxy += p.lambda * ly
  }
  const denom = N * sxx - sx * sx
  const B = denom !== 0 ? -(N * sxy - sx * sy) / denom : 0
  const lnA = (sy + B * sx) / N
  return { value: sign * Math.exp(lnA), rate: B, model: 'exponential' }
}

// --- probabilistic error cancellation ---------------------------------------
// PEC inverts the noise channel by sampling from a quasi-probability
// decomposition. The estimator is UNBIASED (mean = ideal) but its variance is
// amplified by the sampling overhead γ² = e^{2Γ}: cancelling more noise costs
// exponentially more shots.

export function pecOverhead(gamma) { return Math.exp(2 * gamma) } // γ² sampling cost

export function pecEstimate(ideal, gamma, shots, seed = 1) {
  const gauss = makeGaussian(seed)
  const overhead = pecOverhead(gamma)
  // unbiased mean = ideal; std amplified by sqrt(overhead)
  const sigma = shotSigma(ideal, shots) * Math.sqrt(overhead)
  return { value: ideal + gauss() * sigma, sigma, overhead }
}

// --- convenience: full mitigation comparison at one operating point ----------

export function mitigationComparison({ n, steps, thetaJ, thetaH, errorRate, shots, lambdas = [1, 1.5, 2, 2.5, 3], seed = 1 }) {
  const ideal = idealMagnetization(n, steps, thetaJ, thetaH)
  const gates = twoQubitGateCount(n, steps)
  const gamma = noiseStrength(errorRate, gates)

  const unmitVal = noisyExpectation(ideal, gamma, 1)
  const unmitSigma = shotSigma(unmitVal, shots)

  const points = measureNoisyPoints(ideal, gamma, lambdas, shots, seed)
  const zneLin = zneLinear(points)
  const zneExp = zneExponential(points)
  const pec = pecEstimate(ideal, gamma, shots, seed + 7)

  return {
    ideal, gates, gamma,
    unmitigated: { value: unmitVal, sigma: unmitSigma },
    zneLinear: zneLin, zneExponential: zneExp, points,
    pec,
  }
}
