/**
 * Single and Entangled Photon Experiments: the module behind the last lesson
 * of QTM 12 Quantum Technology Lab 2 (AICTE: "Free space experiments:
 * heralded and entangled photons, HOM, tomography, Grangier, Bell test,
 * optical gates, QRNG, BB84").
 *
 * The lesson is a lab, not the theory again, so this module is a set of
 * virtual benches. Each bench has an ideal model, seeded counts drawn with
 * Poisson statistics at a realistic counting time, and the estimate an
 * experimenter takes from those counts, with its error bar.
 *
 * What is reused, not redefined.
 *  - The Hong-Ou-Mandel coincidence curve, ½[1 − D e^(−τ²/(4σ²))]:
 *    lib/optics/coherence.js (Optical Coherence).
 *  - Two-qubit tomography (Pauli settings, linear inversion, the closest
 *    physical state, maximum likelihood) and the seeded generator:
 *    lib/quantum/tomography.js.
 *  - The Toeplitz extractor bound, binary entropy and the reconciliation
 *    inefficiency 1.16: lib/quantum/qkdPipeline.js (QKD in Practice).
 *  - The click probability of a coherent pulse: lib/qcomm/polarisation.js
 *    (Polarisation Optics and Detectors), whose labels this lesson uses:
 *    |H⟩ = |0⟩, |V⟩ = |1⟩, |D⟩ = |+⟩, |R⟩ = (|H⟩ + i|V⟩)/√2.
 *  - Box-Muller normal numbers: lib/lab/electronics.js.
 *
 * The coincidence model. Time is cut into windows of length τ, the
 * coincidence window. Pairs from the source arrive at random, so the number
 * of pairs in one window is Poisson with mean μ = Rτ, R the pair rate. Each
 * photon of a pair is detected or lost independently, and dark counts are
 * independent Poisson events too. Sorting every photon by which detector it
 * can fire splits the pairs into independent Poisson streams, so the
 * probability that a set of detectors all click in one window follows from
 * inclusion and exclusion over "nobody in this subset clicked", each of
 * which is an exponential. Counts per second are that probability over τ.
 * The window model is an approximation of continuous time detection that
 * is accurate while μ is small, which is where every bench here sits.
 *
 * Source numbers (brightness, efficiencies, dark counts) are illustrative
 * values of the right order for a bulk crystal source at 810 nm with
 * silicon single photon detectors, not one laboratory's, and the lesson
 * says so.
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here, and PhotonExperimentsChapter.test.jsx and PhotonBenchLab.test.jsx
 * pin them.
 */
import { homCoincidence, homDipWidth, C_LIGHT } from '../optics/coherence.js'
import {
  seededRng, densityOf, depolarize, measureAll, pauliExpectations, linearInversion,
  makePhysical, maximumLikelihood, fidelityToPure, hermitianEigen, targetById, purity,
} from '../quantum/tomography.js'
import { h as binaryEntropy, extractableBits, F_CASCADE } from '../quantum/qkdPipeline.js'
import { clickProbability } from '../qcomm/polarisation.js'
import { gaussian } from './electronics.js'

export { seededRng, homCoincidence, binaryEntropy, F_CASCADE }

// ── counting ────────────────────────────────────────────────────────────────

/**
 * A seeded Poisson number of mean m. Knuth's product method below 30, a
 * rounded normal number above it, where the two differ by less than the
 * counts' own scatter.
 */
export function poissonSample(m, rng) {
  if (m <= 0) return 0
  if (m < 30) {
    const L = Math.exp(-m)
    let k = 0
    let p = 1
    do {
      k += 1
      p *= rng()
    } while (p > L)
    return k - 1
  }
  return Math.max(0, Math.round(m + Math.sqrt(m) * gaussian(rng)))
}

/** A seeded binomial number: n trials of probability p, normal above np = 30. */
export function binomialSample(n, p, rng) {
  if (n <= 0 || p <= 0) return 0
  if (p >= 1) return n
  const m = n * p
  if (m < 30 || n * (1 - p) < 30) {
    let k = 0
    for (let i = 0; i < n; i += 1) if (rng() < p) k += 1
    return k
  }
  return Math.min(n, Math.max(0, Math.round(m + Math.sqrt(m * (1 - p)) * gaussian(rng))))
}

/**
 * The probability that every detector in `set` clicks in one window, for
 * independent Poisson streams `streams` = [{ mean, hits: [detectors] }].
 * Inclusion and exclusion over the subsets S of `set`:
 * P(all click) = Σ_S (−1)^|S| P(nobody in S clicks), and
 * P(nobody in S clicks) = exp(−Σ mean of streams that hit S).
 */
export function allClick(streams, set) {
  const n = set.length
  let total = 0
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const S = set.filter((_, i) => (mask >> i) & 1)
    let m = 0
    for (const s of streams) if (s.hits.some((d) => S.includes(d))) m += s.mean
    const sign = S.length % 2 ? -1 : 1
    total += sign * Math.exp(-m)
  }
  return Math.max(0, total)
}

// ── bench 1: a heralded photon source ───────────────────────────────────────

/** The bench source: an illustrative bulk SPDC crystal pumped at 405 nm. */
export const SOURCE = {
  brightness: 1e5, // pairs per second per mW of pump
  etaH: 0.25, // herald arm: coupling × filter × detector
  etaI: 0.2, // the other (idler) arm
  dark: 500, // dark counts per second, each detector
  tau: 2e-9, // coincidence window (s)
}

/** Pairs per second for a pump power in mW. */
export const pairRate = (pumpMw, src = SOURCE) => src.brightness * pumpMw

/**
 * The independent streams for a pair source feeding a herald detector 'h'
 * and an idler path that ends on the detectors in `idler` = [{ id, p }], each
 * p the chance an idler photon is detected there. Dark counts are their own
 * streams. μ = Rτ pairs per window.
 */
export function pairStreams(R, { etaH, dark, tau }, idler) {
  const mu = R * tau
  const streams = []
  const pLost = 1 - idler.reduce((s, d) => s + d.p, 0)
  for (const herald of [true, false]) {
    const ph = herald ? etaH : 1 - etaH
    for (const d of idler) streams.push({ mean: mu * ph * d.p, hits: herald ? ['h', d.id] : [d.id] })
    if (herald) streams.push({ mean: mu * ph * pLost, hits: ['h'] })
  }
  const dets = ['h', ...idler.map((d) => d.id)]
  for (const d of dets) streams.push({ mean: dark * tau, hits: [d] })
  return streams
}

/**
 * Singles, coincidences and accidentals per second for a pump power, two
 * detectors (herald h, idler i), and the source parameters.
 *  - N1, N2: singles. Nc: measured coincidences (true plus accidental).
 *  - acc = N1 N2 τ: the accidental estimate an experimenter subtracts.
 *  - CAR = (Nc − acc)/acc, the coincidence-to-accidental ratio.
 *  - Klyshko: ηH = Nc'/N2 and ηI = Nc'/N1 with Nc' = Nc − acc, and the
 *    pair rate R = N1 N2 / Nc', all without a calibrated detector.
 */
export function heraldingRates(pumpMw, src = SOURCE) {
  const R = pairRate(pumpMw, src)
  const s = pairStreams(R, src, [{ id: 'i', p: src.etaI }])
  const N1 = allClick(s, ['h']) / src.tau
  const N2 = allClick(s, ['i']) / src.tau
  const Nc = allClick(s, ['h', 'i']) / src.tau
  const acc = N1 * N2 * src.tau
  const trueC = Nc - acc
  return {
    R, mu: R * src.tau, N1, N2, Nc, acc, trueC,
    car: trueC / acc,
    etaH: trueC / N2,
    etaI: trueC / N1,
    Rest: (N1 * N2) / trueC,
    multiPair: 1 - Math.exp(-R * src.tau) * (1 + R * src.tau),
  }
}

/** Seeded counts over T seconds, and the estimates taken from them. */
export function heraldingCounts(pumpMw, { T = 1, seed = 1, src = SOURCE } = {}) {
  const r = heraldingRates(pumpMw, src)
  const rng = seededRng(seed)
  const n1 = poissonSample(r.N1 * T, rng)
  const n2 = poissonSample(r.N2 * T, rng)
  const nc = poissonSample(r.Nc * T, rng)
  const acc = (n1 * n2 * src.tau) / T
  const trueC = nc - acc
  return {
    n1, n2, nc, acc, trueC,
    car: trueC / acc,
    etaH: trueC / n2,
    etaI: trueC / n1,
    Rest: (n1 * n2) / trueC / T,
  }
}

/** The pump at which CAR falls to a target, in the small-μ limit CAR ≈ 1/(Rτ). */
export const pumpForCar = (car, src = SOURCE) => 1 / (car * src.brightness * src.tau)

// ── bench 2: Grangier, Roger and Aspect ─────────────────────────────────────

/**
 * The anticorrelation parameter α = P(hAB) P(h) / (P(hA) P(hB)) for the
 * idler sent to a 50:50 beam splitter with detectors A and B, gated by the
 * herald h. α = 1 for any classical light with steady intensity, and a
 * laser gives exactly 1; α ≥ 1 for any classical field; a single photon
 * gives 0. With pairs, two pairs in one window can still fire both A and B,
 * so α grows with μ, about 2μ at small μ for a perfect herald.
 */
export function grangier(pumpMw, src = SOURCE) {
  const R = pairRate(pumpMw, src)
  const half = src.etaI / 2
  const s = pairStreams(R, src, [{ id: 'a', p: half }, { id: 'b', p: half }])
  const P = (set) => allClick(s, set)
  const pH = P(['h'])
  const pHA = P(['h', 'a'])
  const pHB = P(['h', 'b'])
  const pHAB = P(['h', 'a', 'b'])
  return {
    mu: R * src.tau,
    alpha: (pHAB * pH) / (pHA * pHB),
    rates: { h: pH / src.tau, ha: pHA / src.tau, hb: pHB / src.tau, hab: pHAB / src.tau },
  }
}

/**
 * The same gate on an attenuated laser. Herald, A and B fire independently,
 * so α = 1 for any power: the gate carries no information about the laser.
 */
export function grangierLaser(meanPerWindow, { etaI = SOURCE.etaI, gate = 0.5 } = {}) {
  const half = etaI / 2
  const s = [
    { mean: -Math.log(1 - gate), hits: ['h'] },
    { mean: meanPerWindow * half, hits: ['a'] },
    { mean: meanPerWindow * half, hits: ['b'] },
  ]
  const P = (set) => allClick(s, set)
  return { alpha: (P(['h', 'a', 'b']) * P(['h'])) / (P(['h', 'a']) * P(['h', 'b'])) }
}

/**
 * Seeded counts over T seconds: herald singles and the three heralded
 * coincidences, α from the counts, and its error from Poisson statistics,
 * σα/α = √(1/N_hab + 1/N_ha + 1/N_hb + 1/N_h).
 */
export function grangierCounts(pumpMw, { T = 10, seed = 1, src = SOURCE } = {}) {
  const g = grangier(pumpMw, src)
  const rng = seededRng(seed)
  const nh = poissonSample(g.rates.h * T, rng)
  const nha = poissonSample(g.rates.ha * T, rng)
  const nhb = poissonSample(g.rates.hb * T, rng)
  const nhab = poissonSample(g.rates.hab * T, rng)
  const alpha = (nhab * nh) / (nha * nhb)
  const sigma = nhab > 0 ? alpha * Math.sqrt(1 / nhab + 1 / nha + 1 / nhb + 1 / nh) : null
  return { nh, nha, nhb, nhab, alpha, sigma, below: sigma ? (1 - alpha) / sigma : null }
}

// ── bench 3: the Hong-Ou-Mandel dip ─────────────────────────────────────────

/** Photon pairs through matched interference filters at 810 nm. */
export const HOM = {
  lambda: 810e-9,
  pairs: 2000, // coincidences per second far from the dip
  acc: 5, // accidental coincidences per second
  T: 10, // seconds per delay setting
}

/**
 * The rms duration σ of a photon's intensity envelope from the filter's
 * FWHM Δλ, for a transform limited Gaussian: σ_t σ_ν = 1/(4π) with
 * σ_ν = Δν / 2.3548 and Δν = cΔλ/λ².
 */
export function sigmaFromFilter(dLambda, lambda = HOM.lambda) {
  const dNu = (C_LIGHT * dLambda) / (lambda * lambda)
  return (2 * Math.sqrt(2 * Math.LN2)) / (4 * Math.PI * dNu)
}

/** The dip's full width at half depth, as a path difference in µm. */
export const dipWidthUm = (dLambda) => homDipWidth(sigmaFromFilter(dLambda)) * C_LIGHT * 1e6

/** Distinguishability from a polarisation mismatch θ between the photons: D = cos²θ. */
export const overlapFromAngle = (thetaDeg) => Math.cos((thetaDeg * Math.PI) / 180) ** 2

/** Coincidences per second at a path delay x (µm). */
export function homRate(xUm, { dLambda = 3e-9, thetaDeg = 0, hom = HOM } = {}) {
  const sigma = sigmaFromFilter(dLambda)
  const tau = (xUm * 1e-6) / C_LIGHT
  return 2 * hom.pairs * homCoincidence(tau, sigma, overlapFromAngle(thetaDeg)) + hom.acc
}

/**
 * The filters on the bench and the delay step of each scan, in µm: about a
 * fifth of the dip width, so a 25 point scan from −12 to +12 steps covers
 * the dip and both shoulders.
 */
export const HOM_FILTERS = { 1: 75, 3: 25, 10: 8 }

/** The 25 delay settings of a scan with a step in µm. */
export const homDelays = (step) => Array.from({ length: 25 }, (_, i) => step * (i - 12))

/**
 * A seeded scan: counts at each delay over T seconds, then the visibility
 * an experimenter reads off it, V = (B − C_min)/B with B the mean of the
 * four outermost points, and the width where the counts cross B − depth/2,
 * by linear interpolation on each side.
 */
export function homScan({ dLambda = 3e-9, thetaDeg = 0, seed = 1, hom = HOM, delays = homDelays(HOM_FILTERS[Math.round(dLambda * 1e9)] ?? 25) } = {}) {
  const rng = seededRng(seed)
  const points = delays.map((x) => ({ x, counts: poissonSample(homRate(x, { dLambda, thetaDeg, hom }) * hom.T, rng) }))
  const outer = [points[0], points[1], points[points.length - 2], points[points.length - 1]]
  const base = outer.reduce((s, p) => s + p.counts, 0) / 4
  let iMin = 0
  points.forEach((p, i) => { if (p.counts < points[iMin].counts) iMin = i })
  const min = points[iMin].counts
  const half = base - (base - min) / 2
  const cross = (dir) => {
    for (let i = iMin; i + dir >= 0 && i + dir < points.length; i += dir) {
      const j = i + dir
      const a = points[i]
      const b = points[j]
      if ((a.counts - half) * (b.counts - half) <= 0 && a.counts !== b.counts) {
        return a.x + ((half - a.counts) * (b.x - a.x)) / (b.counts - a.counts)
      }
    }
    return null
  }
  const lo = cross(-1)
  const hi = cross(1)
  return { points, base, min, xMin: points[iMin].x, visibility: (base - min) / base, width: lo != null && hi != null ? hi - lo : null }
}

// ── bench 4: a CHSH Bell test with polarisation-entangled pairs ─────────────

/** The standard CHSH settings for |Φ+⟩ = (|HH⟩ + |VV⟩)/√2, in degrees. */
export const CHSH_ANGLES = { a: 0, a2: 45, b: 22.5, b2: 67.5 }

/** The bench Bell source: pairs reaching both polariser pairs, and the counting time. */
export const BELL = { pairs: 4000, T: 10 }

/**
 * Coincidences per second with polarisers at a and b (degrees), for a source
 * of visibility V (|Φ+⟩ mixed with white noise), plus a flat accidental
 * rate: R(a, b) = pairs × ¼[1 + V cos 2(a − b)] + acc.
 */
export const bellRate = (a, b, { V = 1, acc = 0, bell = BELL } = {}) =>
  bell.pairs * 0.25 * (1 + V * Math.cos((2 * (a - b) * Math.PI) / 180)) + acc

/**
 * E(a, b) from four coincidence counts with each polariser at its angle and
 * at the angle plus 90°: E = (N++ + N−− − N+− − N−+)/(sum), with the
 * accidental estimate subtracted from each count if `subtract` is given.
 * Its Poisson variance is Σ (±1 − E)² N_i / (sum)², using the raw counts.
 */
export function correlation(counts, subtract = 0) {
  const [pp, pm, mp, mm] = counts.map((n) => n - subtract)
  const sum = pp + pm + mp + mm
  const E = (pp + mm - pm - mp) / sum
  const signs = [1, -1, -1, 1]
  const v = counts.reduce((s, n, i) => s + (signs[i] - E) ** 2 * n, 0) / (sum * sum)
  return { E, sigma: Math.sqrt(v) }
}

/**
 * A seeded CHSH run: 16 coincidence counts, four correlations, and
 * S = E(a, b) − E(a, b′) + E(a′, b) + E(a′, b′) with its error, raw and
 * with the accidentals subtracted (the experimenter estimates them as
 * acc × T, from the singles).
 */
export function bellTest({ V = 1, acc = 0, seed = 1, bell = BELL } = {}) {
  const rng = seededRng(seed)
  const { a, a2, b, b2 } = CHSH_ANGLES
  const pairsOf = [[a, b], [a, b2], [a2, b], [a2, b2]]
  const runs = pairsOf.map(([x, y]) => {
    const counts = [[x, y], [x, y + 90], [x + 90, y], [x + 90, y + 90]]
      .map(([p, q]) => poissonSample(bellRate(p, q, { V, acc, bell }) * bell.T, rng))
    return { a: x, b: y, counts }
  })
  const S = (sub) => {
    const Es = runs.map((r) => correlation(r.counts, sub))
    const value = Es[0].E - Es[1].E + Es[2].E + Es[3].E
    const sigma = Math.sqrt(Es.reduce((s, e) => s + e.sigma ** 2, 0))
    return { E: Es.map((e) => e.E), value, sigma, sigmas: (value - 2) / sigma }
  }
  return { runs, raw: S(0), corrected: S(acc * bell.T) }
}

/** S for a source of visibility V with no accidentals: 2√2 V. */
export const sOfVisibility = (V) => 2 * Math.SQRT2 * V

/**
 * The visibility a flat accidental rate acc leaves when nothing is
 * subtracted: each setting's mean count is pairs/4 + acc, so the swing
 * V pairs/4 is divided by pairs/4 + acc.
 */
export const apparentVisibility = (V, acc, bell = BELL) => (V * bell.pairs * 0.25) / (bell.pairs * 0.25 + acc)

// ── bench 5: two-photon polarisation tomography ─────────────────────────────

/** |Φ+⟩ as a state vector, from the tomography library's own target list. */
export const PHI_PLUS = targetById('phiplus').psi

/** The source state: |Φ+⟩⟨Φ+| mixed with white noise, visibility V. */
export const bellState = (V) => depolarize(densityOf(PHI_PLUS), 1 - V)

/** The smallest eigenvalue of a 4 × 4 density matrix. */
export const minEigen = (rho) => Math.min(...hermitianEigen(rho).values)

/**
 * Seeded tomography of the pair source: 9 settings (XX … ZZ), `shots`
 * coincidences each, read as 36 outcomes. Returns the three reconstructions
 * and their fidelity with |Φ+⟩ and smallest eigenvalue. Linear inversion can
 * return a negative eigenvalue, which no state has; the closest physical
 * state and maximum likelihood both return a state.
 */
export function tomographyRun({ V = 0.95, shots = 200, seed = 1 } = {}) {
  const rho = bellState(V)
  const counts = measureAll(rho, { shots, rng: seededRng(seed) })
  const lin = linearInversion(pauliExpectations(counts, 2), 2)
  const closest = makePhysical(lin)
  const mle = maximumLikelihood(counts, 2)
  const score = (r) => ({ rho: r, fidelity: fidelityToPure(r, PHI_PLUS), minEigen: minEigen(r), purity: purity(r) })
  return {
    counts,
    truth: score(rho),
    linear: score(lin),
    closest: score(closest),
    mle: score(mle),
  }
}

/** The fidelity of the source state with |Φ+⟩: (1 + 3V)/4. */
export const bellFidelity = (V) => (1 + 3 * V) / 4

// ── optical gates ──────────────────────────────────────────────────────────

/**
 * The linear-optics CNOT of Ralph, Langford, Bell and White, and of
 * Hofmann and Takeuchi (2002): three partially polarising beam splitters of
 * reflectivity 1/3, and success when one photon leaves in each output pair,
 * which happens with probability 1/9.
 */
export const LINEAR_CNOT_SUCCESS = 1 / 9

/** Successful gate operations per second when photon pairs reach the gate at a rate R: R/9. */
export const cnotRate = (pairs) => pairs * LINEAR_CNOT_SUCCESS

// ── bench 6: a quantum random number generator ──────────────────────────────

/**
 * Single photons on a beam splitter of transmission t, detectors of
 * efficiency ηA (transmitted, bit 0) and ηB (reflected, bit 1). Windows with
 * exactly one click give a bit: P(1) = (1 − t)ηB / (t ηA + (1 − t)ηB).
 */
export const qrngP1 = ({ t = 0.5, etaA = 0.6, etaB = 0.6 } = {}) => ((1 - t) * etaB) / (t * etaA + (1 - t) * etaB)

/** Min-entropy per raw bit, −log2 max(p, 1 − p). */
export const minEntropy = (p) => -Math.log2(Math.max(p, 1 - p))

/** Von Neumann: read raw bits in pairs, 01 → 0, 10 → 1, drop 00 and 11. */
export function vonNeumann(bits) {
  const out = []
  for (let i = 0; i + 1 < bits.length; i += 2) {
    if (bits[i] !== bits[i + 1]) out.push(bits[i])
  }
  return out
}

/** Output bits per raw bit from von Neumann, p(1 − p), against the min-entropy. */
export const vonNeumannYield = (p) => p * (1 - p)

/**
 * A seeded run: n raw bits, the fraction of ones and its standard error,
 * the von Neumann output and its fraction of ones, and the Toeplitz output
 * length from the leftover hash lemma at ε = 10⁻¹⁰.
 */
export function qrngRun({ t = 0.5, etaA = 0.6, etaB = 0.6, n = 20000, seed = 1, eps = 1e-10 } = {}) {
  const p = qrngP1({ t, etaA, etaB })
  const rng = seededRng(seed)
  const bits = Array.from({ length: n }, () => (rng() < p ? 1 : 0))
  const ones = bits.reduce((s, b) => s + b, 0)
  const vn = vonNeumann(bits)
  const vnOnes = vn.reduce((s, b) => s + b, 0)
  const hmin = minEntropy(p)
  return {
    p, hmin, bits,
    fraction: ones / n,
    se: Math.sqrt(0.25 / n),
    vnLength: vn.length,
    vnFraction: vn.length ? vnOnes / vn.length : null,
    toeplitz: extractableBits(n * hmin, eps),
  }
}

// ── bench 7: BB84 on the bench ──────────────────────────────────────────────

/** The bench link: Alice's attenuated laser, a short free-space path, Bob's passive receiver. */
export const BENCH_BB84 = { mu: 0.5, eta: 0.2, y0: 1e-5, pulses: 200000 }

/**
 * The optical error when Bob's half wave plate sits θ off: a half wave
 * plate turns the polarisation by 2θ, so a state is read wrongly with
 * probability sin²(2θ).
 */
export const hwpError = (thetaDeg) => Math.sin((2 * thetaDeg * Math.PI) / 180) ** 2

/**
 * The signal error with an intercept and resend attacker on a fraction f of
 * pulses: half the time she picks Alice's basis and resends the right state;
 * otherwise Bob's sifted bit is random.
 */
export const signalError = (eOpt, f = 0) => (1 - f) * eOpt + f * (0.5 * eOpt + 0.25)

/** Expected gain Q and QBER E for the bench link. */
export function bb84Expected({ thetaDeg = 0, f = 0, link = BENCH_BB84 } = {}) {
  const Q = clickProbability(link.mu, link.eta, link.y0)
  const sig = Q - link.y0
  const E = (sig * signalError(hwpError(thetaDeg), f) + 0.5 * link.y0) / Q
  return { Q, E }
}

/**
 * A seeded run over `pulses` pulses: clicks, the sifted key (bases agree half
 * the time), the errors Alice and Bob find by comparing it all (a teaching
 * shortcut; a real run compares a sample), the QBER with its standard error,
 * and the asymptotic secret fraction 1 − h(E) − f h(E) with f = 1.16,
 * ignoring multiphoton pulses, which decoy states handle.
 */
export function bb84Run({ thetaDeg = 0, f = 0, seed = 1, link = BENCH_BB84 } = {}) {
  const { Q, E } = bb84Expected({ thetaDeg, f, link })
  const rng = seededRng(seed)
  const clicks = binomialSample(link.pulses, Q, rng)
  const sifted = binomialSample(clicks, 0.5, rng)
  const errors = binomialSample(sifted, E, rng)
  const qber = errors / sifted
  const fraction = 1 - binaryEntropy(qber) - F_CASCADE * binaryEntropy(qber)
  return {
    Q, E, clicks, sifted, errors, qber,
    se: Math.sqrt((qber * (1 - qber)) / sifted),
    fraction,
    secret: fraction > 0 ? Math.floor(fraction * sifted) : 0,
  }
}

/** The QBER above which the secret fraction 1 − 2.16 h(E) reaches zero. */
export function qberLimit(f = F_CASCADE) {
  let lo = 0
  let hi = 0.5
  for (let i = 0; i < 60; i += 1) {
    const m = (lo + hi) / 2
    if (1 - (1 + f) * binaryEntropy(m) > 0) lo = m
    else hi = m
  }
  return lo
}
