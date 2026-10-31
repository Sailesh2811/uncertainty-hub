/**
 * Optical Coherence: the physics behind the lesson of the Quantum Optics
 * elective (AICTE: "Hanbury Brown and Twiss, bunching and antibunching;
 * Hong-Ou-Mandel interference; optical coherence: first and higher order,
 * operator ordering, interferometry").
 *
 * Notation, shared with the optics elective and QTM 08:
 *   g1(τ) = ⟨E⁻(t)E⁺(t+τ)⟩ / ⟨E⁻E⁺⟩
 *   g2(τ) = ⟨E⁻(t)E⁻(t+τ)E⁺(t+τ)E⁺(t)⟩ / ⟨E⁻E⁺⟩²
 *   coherence time τc = ∫ |g1(τ)|² dτ (Mandel and Wolf), so both line shapes
 *   below have the same τc when their |g1|² have the same area;
 *   fringe visibility V = |g1(τ)| for two arms of equal intensity.
 *
 * Time is in nanoseconds in the photon-stream simulations and picoseconds
 * in the Hong-Ou-Mandel model; each function says which. Every number the
 * chapter, the figures, the lab and the quiz quote comes from here, and
 * OpticalCoherenceChapter.test.jsx / CoherenceLab.test.jsx pin them.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

export const C_LIGHT = 2.99792458e8

// ── first-order coherence ──────────────────────────────────────────────────

/**
 * |g1(τ)| for a line shape of coherence time τc.
 * Lorentzian (collision or lifetime broadened): e^(−|τ|/τc).
 * Gaussian (Doppler broadened): e^(−(π/2)(τ/τc)²).
 * Both normalised so ∫|g1|² dτ = τc.
 */
export function g1Mag(shape, tau, tauC) {
  if (shape === 'gaussian') return Math.exp((-Math.PI / 2) * (tau / tauC) ** 2)
  return Math.exp(-Math.abs(tau) / tauC)
}

/** Fringe visibility of a two-beam interferometer with equal arms. */
export const visibility = (shape, tau, tauC) => g1Mag(shape, tau, tauC)

/**
 * Full width at half maximum of the power spectrum, in hertz, for a line of
 * coherence time τc in seconds. Lorentzian: 1/(πτc). Gaussian: √(2 ln 2/π)/τc.
 * So Δν τc is 0.318 or 0.664: the product is of order 1 whatever the shape.
 */
export function linewidth(shape, tauC) {
  if (shape === 'gaussian') return Math.sqrt((2 * Math.LN2) / Math.PI) / tauC
  return 1 / (Math.PI * tauC)
}

/** Coherence time in seconds from a linewidth Δν in hertz. */
export function coherenceTime(shape, dNu) {
  if (shape === 'gaussian') return Math.sqrt((2 * Math.LN2) / Math.PI) / dNu
  return 1 / (Math.PI * dNu)
}

/** A width in wavelength, Δλ around λ, as a width in frequency: c Δλ/λ². */
export const dNuFromDLambda = (lambda, dLambda) => (C_LIGHT * dLambda) / (lambda * lambda)

/**
 * Normalised power spectrum S(ν), peak 1, for detuning δν from the centre
 * (hertz) and coherence time τc (seconds). This is the Fourier transform of
 * g1 (the Wiener-Khinchin theorem), scaled to peak 1.
 */
export function spectrum(shape, dNu, tauC) {
  const w = linewidth(shape, tauC)
  if (shape === 'gaussian') return Math.exp(-4 * Math.LN2 * (dNu / w) ** 2)
  return 1 / (1 + (2 * dNu / w) ** 2)
}

/**
 * Numerical Fourier transform of |g1(τ)| (a real, even function), for the
 * test that the closed-form spectra above are what Wiener-Khinchin gives.
 * Returns ∫ |g1(τ)| cos(2πντ) dτ.
 */
export function spectrumFromG1(shape, nu, tauC, n = 20000) {
  const T = 30 * tauC
  const h = (2 * T) / n
  let s = 0
  for (let i = 0; i <= n; i += 1) {
    const t = -T + i * h
    const w = i === 0 || i === n ? 0.5 : 1
    s += w * g1Mag(shape, t, tauC) * Math.cos(2 * Math.PI * nu * t)
  }
  return s * h
}

/** ∫ |g1|² dτ, numerically: should return τc for both shapes. */
export function coherenceTimeFromG1(shape, tauC, n = 20000) {
  const T = 30 * tauC
  const h = (2 * T) / n
  let s = 0
  for (let i = 0; i <= n; i += 1) {
    const t = -T + i * h
    const w = i === 0 || i === n ? 0.5 : 1
    s += w * g1Mag(shape, t, tauC) ** 2
  }
  return s * h
}

// ── second-order coherence ─────────────────────────────────────────────────

/** Chaotic (thermal) light: the Siegert relation g2(τ) = 1 + |g1(τ)|². */
export const g2Thermal = (shape, tau, tauC) => 1 + g1Mag(shape, tau, tauC) ** 2

/** Ideal laser (coherent) light: g2(τ) = 1 at every delay. */
export const g2Coherent = () => 1

/**
 * Light from a single two-level atom driven on resonance with Rabi
 * frequency Ω (angular, same time unit as 1/Γ), Γ the population decay rate
 * (the Einstein A coefficient). The exact result (Carmichael and Walls 1976;
 * Kimble, Dagenais and Mandel 1977):
 *   g2(τ) = 1 − e^(−3Γτ/4) [cos μτ + (3Γ/4μ) sin μτ],  μ = √(Ω² − Γ²/16).
 * For Ω < Γ/4, μ is imaginary and cos and sin become cosh and sinh. Weak
 * drive (Ω → 0) gives (1 − e^(−Γτ/2))². Strong drive gives damped Rabi
 * oscillations. g2(0) = 0 always: one atom cannot emit two photons at once.
 */
export function g2Emitter(tau, omega, gamma = 1) {
  const t = Math.abs(tau)
  const a = (3 * gamma) / 4
  const m2 = omega * omega - (gamma * gamma) / 16
  let bracket
  if (m2 > 1e-12) {
    const mu = Math.sqrt(m2)
    bracket = Math.cos(mu * t) + (a / mu) * Math.sin(mu * t)
  } else if (m2 < -1e-12) {
    const k = Math.sqrt(-m2)
    bracket = Math.cosh(k * t) + (a / k) * Math.sinh(k * t)
  } else {
    bracket = 1 + a * t
  }
  return 1 - Math.exp(-a * t) * bracket
}

/** The weak-drive limit of g2Emitter: (1 − e^(−Γτ/2))². */
export const g2EmitterWeak = (tau, gamma = 1) => (1 - Math.exp((-gamma * Math.abs(tau)) / 2)) ** 2

/**
 * One emitter plus independent background light: if a fraction ρ of the
 * detected photons are from the emitter, g2(0) = 1 − ρ². (Background pairs
 * with itself and with the signal at the Poisson rate; the signal alone
 * never pairs at zero delay.)
 */
export const g2WithBackground = (rho) => 1 - rho * rho

/** Steady-state excited population of a resonantly driven atom: Ω²/(2Ω² + Γ²). */
export const excitedSteady = (omega, gamma = 1) => (omega * omega) / (2 * omega * omega + gamma * gamma)

/**
 * The excited population after time τ for an atom that starts in the
 * ground state (it has just emitted a photon), by RK4 on the optical Bloch
 * equations. g2(τ) is this over its steady value, which is how the exact
 * formula above is checked in the tests.
 *   u' = −(Γ/2)u,  v' = −(Γ/2)v − Ω w,  w' = −Γ(w + 1) + Ω v,  ρee = (1 + w)/2.
 */
export function excitedAfter(tau, omega, gamma = 1, steps = 4000) {
  const f = ([v, w]) => [-(gamma / 2) * v - omega * w, -gamma * (w + 1) + omega * v]
  let y = [0, -1]
  const h = tau / steps
  for (let i = 0; i < steps; i += 1) {
    const k1 = f(y)
    const k2 = f([y[0] + (h / 2) * k1[0], y[1] + (h / 2) * k1[1]])
    const k3 = f([y[0] + (h / 2) * k2[0], y[1] + (h / 2) * k2[1]])
    const k4 = f([y[0] + h * k3[0], y[1] + h * k3[1]])
    y = [y[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]
  }
  return (1 + y[1]) / 2
}

/**
 * g2(0) of k-th order, g(k)(0) = ⟨a†ᵏaᵏ⟩/n̄ᵏ: k! for thermal light, 1 for
 * coherent light, n!/((n − k)! nᵏ) for the Fock state |n⟩.
 */
export function gkZero(kind, k, n = 1) {
  if (kind === 'thermal') {
    let f = 1
    for (let i = 2; i <= k; i += 1) f *= i
    return f
  }
  if (kind === 'coherent') return 1
  if (k > n) return 0
  let num = 1
  for (let i = 0; i < k; i += 1) num *= (n - i)
  return num / n ** k
}

/**
 * The classical bound: for any classical intensity I(t), ⟨I²⟩ ≥ ⟨I⟩², so
 * g2(0) ≥ 1, and g2(0) ≥ g2(τ) by the Cauchy-Schwarz inequality. This is
 * g2(0) for an intensity that is I0(1 + m) or I0(1 − m) with equal chance.
 */
export const g2TwoLevelIntensity = (m) => 1 + m * m

// ── spatial coherence: the Hanbury Brown and Twiss stellar interferometer ──

/** J1, the Bessel function of the first kind of order 1 (series, fine for x < 20). */
export function besselJ1(x) {
  let term = x / 2
  let sum = term
  for (let k = 1; k < 60; k += 1) {
    term *= -(x * x) / (4 * k * (k + 1))
    sum += term
    if (Math.abs(term) < 1e-16) break
  }
  return sum
}

/**
 * |γ(d)| for a star seen as a uniform disc of angular diameter θ (radians),
 * at telescope separation d and wavelength λ: |2 J1(x)/x|, x = πθd/λ.
 * The intensity correlation is g2 = 1 + |γ|²; it first falls to 1 at
 * d = 1.22 λ/θ.
 */
export function discCoherence(d, theta, lambda) {
  const x = (Math.PI * theta * d) / lambda
  if (x < 1e-9) return 1
  return Math.abs((2 * besselJ1(x)) / x)
}

/** The first zero of 2J1(x)/x is at x = 3.8317, so d0 = 1.2197 λ/θ. */
export const BESSEL_J1_ZERO = 3.831705970207512
export const discZero = (theta, lambda) => (BESSEL_J1_ZERO * lambda) / (Math.PI * theta)

/** Milliarcseconds to radians. */
export const masToRad = (mas) => (mas / 1000 / 3600) * (Math.PI / 180)

// ── Hong-Ou-Mandel ─────────────────────────────────────────────────────────

/**
 * Two single photons with Gaussian wavepackets, intensity rms duration σ,
 * meet on a 50:50 beam splitter with delay τ (same unit as σ). D in [0, 1]
 * is how alike they are in every other way (polarisation, colour, shape).
 * Coincidence probability: ½ [1 − D e^(−τ²/(4σ²))].
 * At τ = 0 and D = 1 they always leave together: no coincidences.
 */
export function homCoincidence(tau, sigma, D = 1) {
  return 0.5 * (1 - D * Math.exp(-(tau * tau) / (4 * sigma * sigma)))
}

/** The overlap of the two wavepackets, ∫ξ(t)ξ(t − τ)dt = e^(−τ²/(8σ²)). */
export const homOverlap = (tau, sigma) => Math.exp(-(tau * tau) / (8 * sigma * sigma))

/** Full width at half depth of the dip: 4σ√(ln 2) = 3.330σ. */
export const homDipWidth = (sigma) => 4 * sigma * Math.sqrt(Math.LN2)

/** Dip visibility (Pmax − Pmin)/Pmax: equal to D for single photons. */
export const homVisibility = (D) => D

/** The largest dip visibility any classical light can show. */
export const HOM_CLASSICAL_MAX = 0.5

/** Seeded coincidence counts: `pairs` photon pairs at delay τ. */
export function homCounts(tau, sigma, D, pairs, seed) {
  const rng = seededRng(seed)
  const p = homCoincidence(tau, sigma, D)
  let k = 0
  for (let i = 0; i < pairs; i += 1) if (rng() < p) k += 1
  return k
}

// ── simulated photon streams and the correlator ────────────────────────────

/** A standard normal number (Box-Muller). */
function normal(rng) {
  let u = 0
  while (u === 0) u = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

/**
 * A seeded stream of photon arrival times in ns, over `duration` ns at mean
 * rate `rate` per ns, sampled on a grid of step `dt` ns.
 *   'laser'   : independent arrivals (Poisson), g2 = 1.
 *   'thermal' : arrivals at a rate that follows |E(t)|², with E a complex
 *               Gaussian field whose correlation is e^(−|τ|/τc) (a
 *               Lorentzian line), so g2(τ) = 1 + e^(−2|τ|/τc).
 *   'emitter' : one driven two-level atom, Ω and Γ in 1/ns, by quantum
 *               jumps: after each photon the atom restarts in the ground
 *               state, and the next jump happens with probability
 *               Γ ρee dt per step.
 * Each arrival is placed at a random point inside its step, so delays are
 * continuous: on the bare grid a bin of 0.25 ns would hold 12 or 13 grid
 * delays by turns. The atom cannot emit twice in one step, which is right:
 * it is in its ground state after each photon.
 */
export function photonStream(source, { duration = 20000, rate = 0.2, tauC = 1, omega = 1, gamma = 1, dt = 0.02, seed = 1 } = {}) {
  const rng = seededRng(seed)
  const times = []
  const steps = Math.round(duration / dt)
  // A Poisson number of photons per step, each at a random point inside it,
  // in time order. One-photon-per-step sampling would miss every pair closer
  // than a step and read the first bin about 4% low.
  const emit = (i, lam) => {
    let u = rng()
    let pk = Math.exp(-lam)
    let k = 0
    let cdf = pk
    while (u > cdf && k < 20) {
      k += 1
      pk *= lam / k
      cdf += pk
    }
    if (k === 0) return
    const at = []
    for (let j = 0; j < k; j += 1) at.push((i + rng()) * dt)
    at.sort((x, y) => x - y)
    times.push(...at)
  }
  if (source === 'laser') {
    for (let i = 0; i < steps; i += 1) emit(i, rate * dt)
  } else if (source === 'thermal') {
    const a = Math.exp(-dt / tauC)
    const b = Math.sqrt((1 - a * a) / 2)
    let re = normal(rng) / Math.SQRT2
    let im = normal(rng) / Math.SQRT2
    for (let i = 0; i < steps; i += 1) {
      re = a * re + b * normal(rng)
      im = a * im + b * normal(rng)
      emit(i, rate * (re * re + im * im) * dt)
    }
  } else {
    // Quantum jumps (the Monte Carlo wavefunction method). Between clicks
    // the atom evolves under H = (Ω/2)σx − i(Γ/2)|e⟩⟨e| and is renormalised;
    // the full master equation must NOT be used here, because its decay
    // term is the jumps themselves and would count every photon as lost.
    // On resonance from |g⟩ the amplitudes are cg = a and ce = −ib with a
    // and b real: a' = −(Ω/2)b, b' = (Ω/2)a − (Γ/2)b. A click happens with
    // probability Γ|ce|² dt and resets the atom to |g⟩.
    let a = 1
    let b = 0
    const fa = (bb) => -(omega / 2) * bb
    const fb = (aa, bb) => (omega / 2) * aa - (gamma / 2) * bb
    for (let i = 0; i < steps; i += 1) {
      const pee = b * b
      if (rng() < gamma * pee * dt) {
        times.push((i + rng()) * dt)
        a = 1
        b = 0
        continue
      }
      const a2 = a + 0.5 * dt * fa(b)
      const b2 = b + 0.5 * dt * fb(a, b)
      a += dt * fa(b2)
      b += dt * fb(a2, b2)
      const norm = Math.hypot(a, b)
      a /= norm
      b /= norm
    }
  }
  return times
}

/**
 * The correlator: a histogram of the delays between every pair of photons
 * (later minus earlier) up to `tauMax`, in bins of `bin`, normalised so that
 * independent arrivals give 1 in every bin: counts / (N × R̄ × bin), with
 * R̄ = N/duration. A start-stop counter, which keeps only the next photon
 * after each start, gives the same curve when R̄ τmax ≪ 1.
 */
export function correlate(times, duration, { tauMax = 6, bin = 0.25 } = {}) {
  const nb = Math.round(tauMax / bin)
  const counts = new Array(nb).fill(0)
  for (let i = 0; i < times.length; i += 1) {
    for (let j = i + 1; j < times.length; j += 1) {
      const d = times[j] - times[i]
      if (d >= tauMax) break
      counts[Math.floor(d / bin)] += 1
    }
  }
  const n = times.length
  const expected = (n * n / duration) * bin
  return {
    n,
    rate: n / duration,
    centres: counts.map((_, k) => (k + 0.5) * bin),
    counts,
    g2: counts.map((c) => (expected > 0 ? c / expected : 0)),
    expected,
  }
}

/** The theory curve for a source, at delay τ in ns. */
export function g2Theory(source, tau, { tauC = 1, omega = 1, gamma = 1 } = {}) {
  if (source === 'laser') return 1
  if (source === 'thermal') return g2Thermal('lorentzian', tau, tauC)
  return g2Emitter(tau, omega, gamma)
}

/** The theory averaged over a bin [a, b], to compare with a histogram bar. */
export function g2TheoryBin(source, a, b, opts, n = 40) {
  let s = 0
  for (let i = 0; i < n; i += 1) s += g2Theory(source, a + ((b - a) * (i + 0.5)) / n, opts)
  return s / n
}
