/**
 * Fibres and Multiplexing: the physics behind the last lesson of the Optical
 * Communication elective.
 *
 * Follows G. Keiser, Optical Fiber Communications (5th ed.), J. M. Senior,
 * Optical Fiber Communications (3rd ed.), G. P. Agrawal, Fiber-Optic
 * Communication Systems, and Saleh and Teich, Fundamentals of Photonics
 * (fibre optics chapter). Notation shared across the elective:
 *
 *   α          attenuation in dB/km
 *   D          chromatic dispersion in ps/(nm km)
 *   NA         numerical aperture √(n1² − n2²)
 *   V          normalised frequency (2πa/λ) NA, single mode below 2.405
 *   M ≈ V²/2   modes of a step-index multimode fibre
 *   grid       ITU DWDM grid anchored at 193.1 THz
 *
 * Lengths are in micrometres for fibre geometry and wavelengths, kilometres
 * for links. Several numbers are labelled illustrative models rather than a
 * product datasheet: the attenuation curve, the dispersion presets and the
 * PMD coefficient. The chapter says so wherever it quotes them.
 */

import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

export const C = 299792458 // m/s, exact
export const DEG = 180 / Math.PI

// ── rays: total internal reflection ───────────────────────────────────────────

/** Critical angle at the core-cladding boundary, from the normal, in degrees. */
export const criticalAngle = (n1, n2) => Math.asin(n2 / n1) * DEG

/** Numerical aperture √(n1² − n2²). */
export const numericalAperture = (n1, n2) => Math.sqrt(n1 * n1 - n2 * n2)

/** The largest launch angle from the fibre axis, in degrees, from a medium of index n0. */
export const acceptanceAngle = (n1, n2, n0 = 1) => Math.asin(Math.min(1, numericalAperture(n1, n2) / n0)) * DEG

/** Relative index difference Δ = (n1² − n2²)/(2 n1²), close to (n1 − n2)/n1. */
export const indexContrast = (n1, n2) => (n1 * n1 - n2 * n2) / (2 * n1 * n1)

/**
 * Follow a ray launched from air at `launch` degrees to the axis. Inside the
 * core it travels at θ1 to the axis (Snell), and meets the wall at 90° − θ1
 * from the normal. It is guided when that exceeds the critical angle.
 */
export function rayAtLaunch(n1, n2, launch, n0 = 1) {
  const theta1 = Math.asin(Math.min(1, (n0 * Math.sin(launch / DEG)) / n1)) * DEG
  const atWall = 90 - theta1
  return { theta1, atWall, guided: atWall > criticalAngle(n1, n2) }
}

// ── the symmetric slab waveguide (TE modes) ───────────────────────────────────

/**
 * Guided TE modes of a symmetric slab of thickness d (µm), core n1 between
 * claddings n2, at wavelength lambda (µm). With half-thickness h = d/2,
 * u = k0 h √(n1² − neff²) inside and w = k0 h √(neff² − n2²) outside,
 * u² + w² = Vh² where Vh = k0 h NA. Even modes satisfy w = u tan u, odd
 * modes w = −u cot u. Mode m has u in [mπ/2, (m + 1)π/2), so the count is
 * ⌊2Vh/π⌋ + 1 = ⌊Vs/π⌋ + 1 with Vs = k0 d NA: the V/π rule.
 */
export function slabModes(d, n1, n2, lambda) {
  const k0 = (2 * Math.PI) / lambda
  const h = d / 2
  const Vh = k0 * h * numericalAperture(n1, n2)
  const modes = []
  for (let m = 0; m * (Math.PI / 2) < Vh; m += 1) {
    const even = m % 2 === 0
    const lo = (m * Math.PI) / 2 + 1e-12
    const hi = Math.min(((m + 1) * Math.PI) / 2 - 1e-12, Vh)
    // f(u) = rhs(u) − w(u), increasing from below zero to above zero on [lo, hi].
    const f = (u) => {
      const w = Math.sqrt(Math.max(0, Vh * Vh - u * u))
      const rhs = even ? u * Math.tan(u) : -u / Math.tan(u)
      return rhs - w
    }
    let a = lo
    let b = hi
    if (f(a) > 0) continue
    if (f(b) < 0) {
      // At the cut-off edge u = Vh, w = 0: accept the root there.
      b = hi
    }
    for (let i = 0; i < 200; i += 1) {
      const mid = (a + b) / 2
      if (f(mid) < 0) a = mid
      else b = mid
    }
    const u = (a + b) / 2
    const w = Math.sqrt(Math.max(0, Vh * Vh - u * u))
    const neff = Math.sqrt(n1 * n1 - (u / (k0 * h)) ** 2)
    modes.push({ m, even, u, w, neff })
  }
  return { Vh, Vs: 2 * Vh, count: modes.length, modes }
}

/** The transverse field of one slab mode at x (µm from the centre), peak 1. */
export function slabField(mode, x, d) {
  const h = d / 2
  const { u, w, even } = mode
  const inside = (t) => (even ? Math.cos(u * t) : Math.sin(u * t))
  const t = x / h
  if (Math.abs(t) <= 1) return inside(t)
  const edge = inside(Math.sign(t))
  return edge * Math.exp(-w * (Math.abs(t) - 1))
}

// ── the step-index fibre ──────────────────────────────────────────────────────

export const V_CUTOFF = 2.405

/** V = (2πa/λ) NA, with a the core radius and lambda in the same units. */
export const vNumber = (a, lambda, NA) => ((2 * Math.PI * a) / lambda) * NA

/** The wavelength below which a fibre carries more than one mode. */
export const cutoffWavelength = (a, NA) => (2 * Math.PI * a * NA) / V_CUTOFF

/** Approximate number of guided modes of a step-index multimode fibre, V²/2. */
export const modeCount = (V) => (V < V_CUTOFF ? 1 : (V * V) / 2)

/** Mode field radius by the Marcuse fit, valid for roughly 1.2 < V < 2.4. */
export const marcuseRadius = (a, V) => a * (0.65 + 1.619 / V ** 1.5 + 2.879 / V ** 6)

/** Mode field diameter, 2 × the Marcuse radius. */
export const modeFieldDiameter = (a, V) => 2 * marcuseRadius(a, V)

/**
 * Illustrative fibres. The single-mode one is chosen to behave like standard
 * single-mode fibre (single mode above about 1285 nm, a mode field near
 * 10 µm at 1550); it is a model, not a datasheet.
 */
export const FIBRES = {
  smf: { name: 'Single-mode (illustrative)', a: 4.1, NA: 0.12 },
  mm50: { name: 'Multimode 50 µm core', a: 25, NA: 0.2 },
  mm62: { name: 'Multimode 62.5 µm core', a: 31.25, NA: 0.275 },
}

// ── attenuation ───────────────────────────────────────────────────────────────

/**
 * A simple attenuation model for silica fibre, in dB/km, with lambda in µm:
 * Rayleigh scattering A/λ⁴, the infrared absorption edge B exp(−Cir/λ), and an
 * optional Gaussian water peak at 1.383 µm. The coefficients are chosen to
 * land near published curves (about 0.33 dB/km at 1310, 0.17 at 1550);
 * the model is illustrative.
 */
export const LOSS_MODEL = { A: 0.85, B: 7.81e11, Cir: 48.48, peak: 1.383, peakWidth: 0.012, peakHeight: 0.5 }

export const rayleigh = (lambda, M = LOSS_MODEL) => M.A / lambda ** 4
export const infrared = (lambda, M = LOSS_MODEL) => M.B * Math.exp(-M.Cir / lambda)
export const waterPeak = (lambda, M = LOSS_MODEL) => M.peakHeight * Math.exp(-(((lambda - M.peak) / M.peakWidth) ** 2) / 2)

export function attenuation(lambda, { water = true, M = LOSS_MODEL } = {}) {
  return rayleigh(lambda, M) + infrared(lambda, M) + (water ? waterPeak(lambda, M) : 0)
}

/** The wavelength of lowest loss in [lo, hi] µm, by a fine scan then golden section. */
export function lossMinimum({ lo = 1.2, hi = 1.8, water = false } = {}) {
  let best = lo
  for (let x = lo; x <= hi; x += 0.0005) if (attenuation(x, { water }) < attenuation(best, { water })) best = x
  let a = best - 0.001
  let b = best + 0.001
  const g = (Math.sqrt(5) - 1) / 2
  for (let i = 0; i < 80; i += 1) {
    const c = b - g * (b - a)
    const d = a + g * (b - a)
    if (attenuation(c, { water }) < attenuation(d, { water })) b = d
    else a = c
  }
  const lambda = (a + b) / 2
  return { lambda, alpha: attenuation(lambda, { water }) }
}

/** Power left after L km at α dB/km, as a fraction. */
export const transmitted = (alpha, L) => 10 ** (-(alpha * L) / 10)

// ── dispersion ────────────────────────────────────────────────────────────────

/** Modal spread of a step-index multimode fibre, Δτ ≈ L n1 Δ / c, in seconds for L in km. */
export const modalSpread = (n1, n2, L) => ((L * 1000 * n1 * indexContrast(n1, n2)) / C)

/** The same for an ideal parabolic graded-index profile, Δτ ≈ L n1 Δ² / (8c). */
export const gradedSpread = (n1, n2, L) => ((L * 1000 * n1 * indexContrast(n1, n2) ** 2) / (8 * C))

/**
 * Rule of thumb used throughout the lesson: a pulse spread Δτ uses up the
 * bit slot when it reaches half the bit period, so B_max ≈ 1/(2Δτ).
 */
export const bitRateLimit = (spread) => 1 / (2 * spread)

/**
 * Chromatic dispersion of standard single-mode fibre by the ITU-T G.652
 * approximation D(λ) = (S0/4)(λ − λ0⁴/λ³), in ps/(nm km) for lambda in nm.
 * S0 = 0.092 ps/(nm² km) and λ0 = 1310 nm are typical values; a
 * dispersion-shifted fibre moves λ0 to about 1550 nm.
 */
export const DISPERSION = {
  smf: { name: 'Standard single-mode', S0: 0.092, lambda0: 1310 },
  dsf: { name: 'Dispersion-shifted', S0: 0.07, lambda0: 1550 },
}

export const dispersionD = (lambdaNm, fibre = DISPERSION.smf) => (fibre.S0 / 4) * (lambdaNm - fibre.lambda0 ** 4 / lambdaNm ** 3)

/** Chromatic spread Δτ = |D| L Δλ, in seconds, for D in ps/(nm km), L in km, Δλ in nm. */
export const chromaticSpread = (D, L, dLambda) => Math.abs(D) * L * dLambda * 1e-12

/** The group-velocity dispersion β2 = −D λ²/(2πc), in ps²/km, for D in ps/(nm km), lambda in nm. */
export function beta2(D, lambdaNm) {
  const Dsi = D * 1e-6 // ps/(nm km) → s/m²
  const lam = lambdaNm * 1e-9
  const b2 = (-Dsi * lam * lam) / (2 * Math.PI * C) // s²/m
  return b2 * 1e24 * 1e3 // → ps²/km
}

/** The dispersion length L_D = T0²/|β2| in km, for T0 in ps. */
export const dispersionLength = (T0, b2) => (T0 * T0) / Math.abs(b2)

/** Analytic broadening of an unchirped Gaussian, T1/T0 = √(1 + (L/L_D)²). */
export const gaussianBroadening = (L, LD) => Math.sqrt(1 + (L / LD) ** 2)

/**
 * Propagate an unchirped Gaussian pulse of 1/e half-width T0 (ps) through L km
 * of fibre with GVD b2 (ps²/km), numerically: sample the field, take a DFT,
 * multiply by exp(i β2 L ω²/2), transform back. Returns the time grid, the
 * input and output intensities, and the RMS widths. The numerical width
 * ratio must match gaussianBroadening, which the test checks.
 */
export function propagatePulse(T0, b2, L, { N = 256, span = null } = {}) {
  const LD = dispersionLength(T0, b2)
  const ratio = gaussianBroadening(L, LD)
  const window = span ?? 16 * T0 * Math.max(1, ratio)
  const dt = window / N
  const t = Array.from({ length: N }, (_, i) => (i - N / 2) * dt)
  const re = t.map((x) => Math.exp(-(x * x) / (2 * T0 * T0)))
  const im = new Array(N).fill(0)
  // Forward DFT.
  const Fr = new Array(N).fill(0)
  const Fi = new Array(N).fill(0)
  for (let k = 0; k < N; k += 1) {
    let sr = 0
    let si = 0
    for (let n = 0; n < N; n += 1) {
      const ang = (-2 * Math.PI * k * n) / N
      sr += re[n] * Math.cos(ang) - im[n] * Math.sin(ang)
      si += re[n] * Math.sin(ang) + im[n] * Math.cos(ang)
    }
    Fr[k] = sr
    Fi[k] = si
  }
  // Dispersion phase, with angular frequency ω in rad/ps.
  for (let k = 0; k < N; k += 1) {
    const kk = k < N / 2 ? k : k - N
    const w = (2 * Math.PI * kk) / (N * dt)
    const ph = (b2 * L * w * w) / 2
    const c = Math.cos(ph)
    const s = Math.sin(ph)
    const r = Fr[k] * c - Fi[k] * s
    const i = Fr[k] * s + Fi[k] * c
    Fr[k] = r
    Fi[k] = i
  }
  // Inverse DFT.
  const out = new Array(N).fill(0)
  for (let n = 0; n < N; n += 1) {
    let sr = 0
    let si = 0
    for (let k = 0; k < N; k += 1) {
      const ang = (2 * Math.PI * k * n) / N
      sr += Fr[k] * Math.cos(ang) - Fi[k] * Math.sin(ang)
      si += Fr[k] * Math.sin(ang) + Fi[k] * Math.cos(ang)
    }
    out[n] = (sr * sr + si * si) / (N * N)
  }
  const inI = re.map((x) => x * x)
  const rms = (I) => {
    const tot = I.reduce((s, x) => s + x, 0)
    const mean = I.reduce((s, x, j) => s + x * t[j], 0) / tot
    return Math.sqrt(I.reduce((s, x, j) => s + x * (t[j] - mean) ** 2, 0) / tot)
  }
  const w0 = rms(inI)
  const w1 = rms(out)
  return { t, input: inI, output: out, rmsIn: w0, rmsOut: w1, ratio: w1 / w0, analytic: ratio, LD }
}

/** Mean PMD spread Δτ = D_PMD √L, in ps for D_PMD in ps/√km and L in km. */
export const pmdSpread = (Dpmd, L) => Dpmd * Math.sqrt(L)

/** The Maxwellian mean of a 3D random walk of N steps of length δ: δ √(8N/(3π)). */
export const randomWalkMean = (N, delta = 1) => delta * Math.sqrt((8 * N) / (3 * Math.PI))

/**
 * A simple PMD model: N fibre sections, each adding a differential group
 * delay δ along a random direction in three dimensions (the Stokes space of
 * polarisation). The total delay is the length of the summed vector, so it
 * grows as √N, not N. Returns the running delay after each section.
 */
export function pmdWalk(N, delta, seed = 1) {
  const rng = seededRng(seed)
  let x = 0
  let y = 0
  let z = 0
  const trace = [0]
  for (let i = 0; i < N; i += 1) {
    const cz = 2 * rng() - 1
    const phi = 2 * Math.PI * rng()
    const sz = Math.sqrt(1 - cz * cz)
    x += delta * sz * Math.cos(phi)
    y += delta * sz * Math.sin(phi)
    z += delta * cz
    trace.push(Math.sqrt(x * x + y * y + z * z))
  }
  return trace
}

/** The average final delay over many seeded walks. */
export function pmdAverage(N, delta, runs = 400, seed0 = 1) {
  let s = 0
  for (let r = 0; r < runs; r += 1) {
    const tr = pmdWalk(N, delta, seed0 + r)
    s += tr[tr.length - 1]
  }
  return s / runs
}

// ── multiplexing ──────────────────────────────────────────────────────────────

/** Time-division multiplexing: n tributaries of `rate` bit/s interleaved bit by bit. */
export function tdm(n, rate) {
  const aggregate = n * rate
  return { aggregate, bitSlot: 1 / aggregate, frame: n / aggregate }
}

export const GRID_ANCHOR = 193.1 // THz

/** The O, C and L bands, in nm. */
export const BANDS = {
  O: { name: 'O band', lo: 1260, hi: 1360 },
  C: { name: 'C band', lo: 1530, hi: 1565 },
  L: { name: 'L band', lo: 1565, hi: 1625 },
}

/** Frequency in THz of a wavelength in nm. */
export const thz = (nm) => C / (nm * 1e-9) / 1e12

/** Wavelength in nm of a frequency in THz. */
export const nmOf = (THz) => C / (THz * 1e12) * 1e9

/**
 * The ITU grid channels 193.1 + n Δf THz that fall inside a band, for a
 * spacing Δf in GHz. Returns their frequencies, highest first.
 */
export function gridChannels(band, spacingGHz) {
  const fHi = thz(band.lo)
  const fLo = thz(band.hi)
  const step = spacingGHz / 1000
  const nMin = Math.ceil((fLo - GRID_ANCHOR) / step - 1e-9)
  const nMax = Math.floor((fHi - GRID_ANCHOR) / step + 1e-9)
  const out = []
  for (let n = nMax; n >= nMin; n -= 1) out.push(GRID_ANCHOR + n * step)
  return out
}

/** Total capacity in Gb/s: channels × rate per channel per polarisation × polarisations. */
export const wdmCapacity = (channels, ratePerPol, pm = false) => channels * ratePerPol * (pm ? 2 : 1)

/** The parts of a WDM system, for the chapter's table. Typical values, labelled as such. */
export const WDM_COMPONENTS = [
  { name: 'Thin-film filter', does: 'Passes one channel and reflects the rest, so channels can be dropped or added one at a time.', typical: 'A few to a few tens of channels' },
  { name: 'Arrayed waveguide grating (AWG)', does: 'A grating built from waveguides of graded length; it sends each wavelength to its own output port.', typical: '40 to 96 channels on one chip' },
  { name: 'Fibre Bragg grating', does: 'A periodic index pattern written in the core that reflects one narrow band.', typical: 'One channel, or dispersion compensation' },
  { name: 'Erbium-doped fibre amplifier (EDFA)', does: 'Amplifies every channel in its band at once, without converting to electronics.', typical: 'About 1530 to 1565 nm (C band); L-band versions to about 1610 nm' },
  { name: 'Wavelength-selective switch', does: 'Routes any channel to any port under software control, in reconfigurable networks.', typical: 'Flexible grid, down to 12.5 GHz slots' },
]
