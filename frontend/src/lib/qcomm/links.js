/**
 * Fibre, Free Space and Satellite Links: the physics behind the last lesson
 * of QTM 11 Introduction to Quantum Communication (AICTE: "Hardware: free
 * space, satellite and fibre based communication"; "Quantum networks and the
 * quantum internet").
 *
 * Shared notation with the other QTM 11 lessons: μ mean photon number per
 * pulse, η transmittance, Y0 dark click probability per gate, e_d
 * misalignment error, E the QBER, R the secret key per pulse.
 *
 *  - Fibre: η = 10^(−αL/10). The repeaterless bounds of Pirandola, Laurenza,
 *    Ottaviani and Banchi (PLOB, 2017), −log2(1 − η), and of Takeoka, Guha
 *    and Wilde (TGW, 2014), log2((1 + η)/(1 − η)). The decoy BB84 rate is
 *    the one `qkd_in_practice` derives (lib/quantum/qkdPipeline.js), here
 *    with modern detector parameters.
 *  - Twin-field QKD (Lucamarini, Yuan, Dynes and Shields 2018), as a
 *    simplified model: the decoy rate of one arm of length L/2, divided by
 *    M phase slices. It keeps the protocol's √η scaling and its doubled
 *    reach; published analyses differ from it by constant factors.
 *  - Free space: the Gaussian beam of lib/comm/links.js, plus turbulence as
 *    an extra spread 2λ/(π r0) added in quadrature (the large-aperture limit
 *    of the long-term beam of Fante 1975), with the Fried parameter r0
 *    scaling as λ^(6/5) and as (sin ε)^(3/5) with elevation ε.
 *  - Background light: sky radiance times field of view, aperture, filter
 *    width and gate time, in photons per gate, and the QBER it causes.
 *  - Satellites: slant range against elevation for a circular orbit, an
 *    air-mass atmosphere, and the downlink and uplink budgets, with
 *    turbulence on the uplink only, where it sits at the start of the path.
 *
 * Satellite and sky parameters are illustrative, on the scale of Micius;
 * they are not the mission's measured values, and the chapter says so.
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, and QuantumLinksChapter.test.jsx / QuantumLinkLab.test.jsx pin
 * them.
 */
import { optimalMu, maxDistance } from '../quantum/qkdPipeline.js'
import { captured, lossDbOf, rayleighRange } from '../comm/links.js'

export const H_PLANCK = 6.62607015e-34
export const C_LIGHT = 299792458
export const R_EARTH = 6371 // km, mean radius

// ── fibre ──────────────────────────────────────────────────────────────────

/** Standard single-mode fibre at 1550 nm, and ultra-low-loss fibre, dB/km. */
export const ALPHA = 0.2
export const ULL_ALPHA = 0.16

/** Channel transmittance of L km of fibre. */
export const channelEta = (L, alpha = ALPHA) => 10 ** ((-alpha * L) / 10)

/** PLOB bound, secret bits per channel use. log1p keeps it right at tiny η. */
export const plob = (eta) => -Math.log1p(-eta) / Math.LN2

/** TGW bound, an earlier and looser upper bound, bits per channel use. */
export const tgw = (eta) => (Math.log1p(eta) - Math.log1p(-eta)) / Math.LN2

/**
 * A modern decoy BB84 link, in the parameter shape of qkdPipeline.js:
 * fibre loss α, detector efficiency η_det (etaBob, a superconducting
 * nanowire), dark click probability per gate Y0, misalignment e_d, error
 * correction inefficiency f, basis sifting q, and the error of a random
 * click e0.
 */
export const MODERN = { alpha: ALPHA, etaBob: 0.8, y0: 1e-8, ed: 0.01, f: 1.16, q: 0.5, e0: 0.5 }

/** Decoy BB84 at the best μ: { mu, rate } per pulse (rate may be ≤ 0). */
export const decoyBb84 = (L, p = MODERN) => optimalMu(L, true, p)

/** Phase slices of the twin-field model. */
export const TF_SLICES = 16

/**
 * Twin-field model: the middle station is L/2 from each user, so the clicks
 * scale with one arm's transmittance, √η of the whole link. Each arm is
 * priced with the decoy rate at L/2, and only one pulse pair in M has phases
 * close enough to keep. { mu, rate } per pulse.
 */
export function twinField(L, p = MODERN, M = TF_SLICES) {
  const r = optimalMu(L / 2, true, p)
  return { mu: r.mu, rate: r.rate / M }
}

/** Longest distance with a positive key: decoy BB84, and twin field (twice that). */
export const decoyReach = (p = MODERN) => maxDistance(true, p)
export const twinFieldReach = (p = MODERN) => 2 * maxDistance(true, p)

/** The distance beyond which the twin-field model beats the PLOB bound, by bisection. */
export function tfBeatsPlobFrom(p = MODERN, M = TF_SLICES) {
  const gap = (L) => twinField(L, p, M).rate - plob(channelEta(L, p.alpha))
  let lo = 10
  let hi = twinFieldReach(p) - 1
  if (gap(hi) <= 0) return null
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2
    if (gap(mid) > 0) hi = mid
    else lo = mid
  }
  return hi
}

/** Seconds to wait for one photon through L km from a source of `rate` pulses a second. */
export const secondsPerPhoton = (L, rate = 1e10, alpha = ALPHA) => 1 / (rate * channelEta(L, alpha))

export const YEAR_S = 365.25 * 24 * 3600

// ── free space ─────────────────────────────────────────────────────────────

/** Fried parameter at another wavelength: r0 grows as λ^(6/5). */
export const friedAt = (r0, fromNm, toNm) => r0 * (toNm / fromNm) ** (6 / 5)

/** Fried parameter at elevation ε (degrees) from its zenith value: (sin ε)^(3/5). */
export const friedAtElevation = (r0Zenith, elevDeg) => r0Zenith * Math.sin((elevDeg * Math.PI) / 180) ** (3 / 5)

/** Extra half-angle spread from turbulence at the transmitter, rad: 2λ/(π r0). */
export const turbulenceSpread = (nm, r0) => (2 * nm * 1e-9) / (Math.PI * r0)

/** Diffraction half-angle of a Gaussian beam of waist w0, rad: λ/(π w0). */
export const diffractionSpread = (nm, w0) => (nm * 1e-9) / (Math.PI * w0)

/**
 * A horizontal free-space link: waist w0 (m), receiver radius rRx (m),
 * wavelength (nm), range (km), Fried parameter r0 (m, null for still air)
 * and air loss (dB/km). The beam radius is the diffraction radius with the
 * turbulence spread added in quadrature.
 */
export function groundLink({ w0, rRx, nm, rangeKm, r0 = null, atmDbPerKm = 0 }) {
  const lambda = nm * 1e-9
  const z = rangeKm * 1000
  const zR = rayleighRange(w0, lambda)
  const wDiff = w0 * Math.sqrt(1 + (z / zR) ** 2)
  const wTurb = r0 ? turbulenceSpread(nm, r0) * z : 0
  const w = Math.sqrt(wDiff ** 2 + wTurb ** 2)
  const geometricDb = lossDbOf(captured(rRx, w))
  const atmosphereDb = atmDbPerKm * rangeKm
  return { wDiff, w, geometricDb, atmosphereDb, totalDb: geometricDb + atmosphereDb }
}

/** The horizontal link the chapter works: 1550 nm, 5 cm waist, 10 cm receiver radius. */
export const GROUND_LINK = { w0: 0.05, rRx: 0.1, nm: 1550, atmDbPerKm: 0.1 }

// ── background light ───────────────────────────────────────────────────────

/**
 * Sky spectral radiance, W per m² per sr per nm, clear sky away from the
 * sun. Illustrative orders of magnitude: the daytime sky falls roughly as
 * λ⁻⁴ (Rayleigh scattering), so 1550 nm is about ten times darker than
 * 850 nm; a moonless night is about 10⁻⁶.
 */
export const SKY = {
  day: { 850: 0.05, 1550: 0.005 },
  night: { 850: 1e-6, 1550: 1e-6 },
}

/** Receiver filtering: full field of view (rad), filter width (nm), gate (s). */
export const FILTERS = {
  wide: { name: 'Wide', fov: 100e-6, dLambda: 3, gate: 2e-9 },
  narrow: { name: 'Narrow', fov: 20e-6, dLambda: 0.2, gate: 0.5e-9 },
}

/** Background photons per detection gate reaching a detector of efficiency etaDet. */
export function backgroundPerGate({ radiance, nm, rRx, fov, dLambda, gate, etaDet = 1 }) {
  const omega = Math.PI * (fov / 2) ** 2
  const area = Math.PI * rRx ** 2
  const watts = radiance * omega * area * dLambda
  const photonJ = (H_PLANCK * C_LIGHT) / (nm * 1e-9)
  return (watts / photonJ) * gate * etaDet
}

/** Signal clicks per gate: μ photons per pulse through a link of `lossDb`. */
export const signalPerGate = (mu, lossDb) => mu * 10 ** (-lossDb / 10)

/** QBER when signal clicks S carry error e_d and background clicks B are random. */
export const qberWith = (S, B, ed = 0.01) => (ed * S + 0.5 * B) / (S + B)

/** The BB84 error rate above which no key survives one-way post-processing. */
export const QBER_LIMIT = 0.11

// ── satellites ─────────────────────────────────────────────────────────────

/** Slant range (km) to a satellite at height h (km) seen at elevation ε (degrees). */
export function slantRange(elevDeg, h) {
  const e = (elevDeg * Math.PI) / 180
  const R = R_EARTH
  return Math.sqrt((R + h) ** 2 - (R * Math.cos(e)) ** 2) - R * Math.sin(e)
}

/** Atmospheric loss at elevation ε from its zenith value (plane-parallel air mass). */
export const airLossDb = (zenithDb, elevDeg) => zenithDb / Math.sin((elevDeg * Math.PI) / 180)

/**
 * A satellite on the scale of Micius, illustrative: 500 km orbit, 850 nm,
 * a transmitted beam of 5 µrad half-angle (about 10 µrad full angle, the
 * real beam rather than the diffraction limit), a 0.6 m radius ground
 * telescope, a 0.15 m radius satellite telescope, r0 of 10 cm at 500 nm at
 * zenith and 0.5 dB of air at zenith.
 */
export const SAT = {
  h: 500,
  nm: 850,
  theta: 5e-6,
  rGround: 0.6,
  rSat: 0.15,
  r0Zenith500: 0.1,
  zenithDb: 0.5,
}

/**
 * The loss budget of one pass position, dB. Downlink: the ground telescope
 * catches a beam of half-angle θ. Uplink: the satellite telescope catches a
 * beam that turbulence has spread, because the turbulence sits next to the
 * transmitter, at the start of the path.
 */
export function satelliteBudget(elevDeg, direction = 'down', s = SAT) {
  const d = slantRange(elevDeg, s.h)
  const z = d * 1000
  const r0 = friedAtElevation(friedAt(s.r0Zenith500, 500, s.nm), elevDeg)
  const turb = direction === 'up' ? turbulenceSpread(s.nm, r0) : 0
  const spread = Math.sqrt(s.theta ** 2 + turb ** 2)
  const w = spread * z
  const rRx = direction === 'up' ? s.rSat : s.rGround
  const geometricDb = lossDbOf(captured(rRx, w))
  const atmosphereDb = airLossDb(s.zenithDb, elevDeg)
  return { d, r0, spread, w, rRx, geometricDb, atmosphereDb, totalDb: geometricDb + atmosphereDb }
}

/**
 * The uplink's extra loss over the downlink at one elevation, split in two:
 * the smaller receiving telescope (area ratio) and the turbulence spread.
 * Both are far-field ratios, exact when the beam is much wider than the
 * telescope.
 */
export function uplinkPenalty(elevDeg, s = SAT) {
  const down = satelliteBudget(elevDeg, 'down', s)
  const up = satelliteBudget(elevDeg, 'up', s)
  return {
    totalDb: up.totalDb - down.totalDb,
    apertureDb: 10 * Math.log10((s.rGround / s.rSat) ** 2),
    turbulenceDb: 10 * Math.log10((up.spread / s.theta) ** 2),
  }
}
