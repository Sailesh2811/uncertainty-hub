/**
 * Optical Links, lesson 1 of the Optical Communication elective: the maths
 * behind the chapter's figures, the link budget lab and the quiz.
 *
 * Units: powers in dBm (0 dBm = 1 mW), losses and gains in dB, fibre
 * attenuation in dB/km, lengths in km unless a name says otherwise,
 * wavelengths in nm or µm as named, frequencies in THz or GHz as named.
 *
 * Every typical value here is a typical value, not a specification of one
 * product, and the chapter says so: standard single-mode fibre at about
 * 0.2 dB/km near 1550 nm and 0.35 dB/km near 1310 nm (ITU-T G.652), the
 * band edges of ITU-T G.Sup39 and the DWDM grid of ITU-T G.694.1 anchored at
 * 193.1 THz. The silica loss spectrum is an illustrative three-term model
 * (Rayleigh, infrared absorption, a constant floor, and an optional OH peak)
 * with coefficients chosen to land on those typical values.
 */

/** Speed of light in vacuum, m/s (exact). */
export const C_LIGHT = 299792458

// ── decibels ────────────────────────────────────────────────────────────────

/** Power in mW to dBm. */
export const toDbm = (mW) => 10 * Math.log10(mW)

/** dBm to power in mW. */
export const fromDbm = (dBm) => 10 ** (dBm / 10)

/** A loss in dB to the fraction of power that survives it. */
export const fractionLeft = (lossDb) => 10 ** (-lossDb / 10)

/** The fraction of power that survives to a loss in dB. */
export const lossDbOf = (fraction) => -10 * Math.log10(fraction)

// ── the silica loss window ──────────────────────────────────────────────────

/**
 * Illustrative loss model of silica fibre, dB/km, for a wavelength in µm.
 *
 *  - Rayleigh scattering A/λ⁴, from frozen-in density fluctuations;
 *  - infrared (vibrational) absorption B exp(−β/λ), steep above 1.6 µm
 *    (Keiser's textbook form);
 *  - a constant floor for waveguide imperfections;
 *  - an optional OH (water) peak near 1.383 µm, a Gaussian.
 *
 * With the defaults, a low-water-peak fibre gives about 0.336 dB/km at
 * 1310 nm and 0.206 dB/km at 1550 nm, close to the typical 0.35 and 0.2.
 */
export const SILICA = {
  rayleigh: 0.9, // dB/km µm⁴
  irB: 7.81e11, // dB/km
  irBeta: 48.48, // µm
  floor: 0.03, // dB/km
  ohPeak: 1.383, // µm
  ohWidth: 0.012, // µm, Gaussian sigma
}

export function rayleighLoss(lambdaUm, p = SILICA) {
  return p.rayleigh / lambdaUm ** 4
}

export function infraredLoss(lambdaUm, p = SILICA) {
  return p.irB * Math.exp(-p.irBeta / lambdaUm)
}

export function ohLoss(lambdaUm, height, p = SILICA) {
  return height * Math.exp(-((lambdaUm - p.ohPeak) ** 2) / (2 * p.ohWidth ** 2))
}

/** Total loss in dB/km; `water` is the OH peak height in dB/km (0 for low-water-peak fibre). */
export function silicaLoss(lambdaUm, { water = 0, p = SILICA } = {}) {
  return rayleighLoss(lambdaUm, p) + infraredLoss(lambdaUm, p) + p.floor + ohLoss(lambdaUm, water, p)
}

/** The wavelength (µm) of least loss in [lo, hi], by a fine scan. */
export function lossMinimum({ lo = 1.2, hi = 1.7, step = 0.0005, water = 0 } = {}) {
  let best = { lambda: lo, loss: Infinity }
  for (let l = lo; l <= hi + 1e-12; l += step) {
    const v = silicaLoss(l, { water })
    if (v < best.loss) best = { lambda: l, loss: v }
  }
  return best
}

// ── bands and the ITU grid ─────────────────────────────────────────────────

/** The fibre transmission bands, nm (ITU-T G.Sup39). */
export const BANDS = [
  { key: 'O', name: 'Original', lo: 1260, hi: 1360 },
  { key: 'E', name: 'Extended', lo: 1360, hi: 1460 },
  { key: 'S', name: 'Short', lo: 1460, hi: 1530 },
  { key: 'C', name: 'Conventional', lo: 1530, hi: 1565 },
  { key: 'L', name: 'Long', lo: 1565, hi: 1625 },
  { key: 'U', name: 'Ultralong', lo: 1625, hi: 1675 },
]

/** The band a wavelength (nm) sits in, or null. */
export function bandOf(nm) {
  return BANDS.find((b) => nm >= b.lo && nm < b.hi) || null
}

/** Frequency (THz) to wavelength (nm) in vacuum. */
export const nmOf = (THz) => C_LIGHT / (THz * 1e12) * 1e9

/** Wavelength (nm) to frequency (THz). */
export const thzOf = (nm) => C_LIGHT / (nm * 1e-9) / 1e12

/** The anchor of the ITU-T G.694.1 DWDM grid, THz. */
export const GRID_ANCHOR = 193.1

/** Channel n of a grid with spacing in GHz: f = 193.1 THz + n × spacing. */
export function gridChannel(n, spacingGHz = 100) {
  const THz = GRID_ANCHOR + (n * spacingGHz) / 1000
  return { n, THz, nm: nmOf(THz) }
}

/** All grid channels whose wavelength falls in [loNm, hiNm). */
export function channelsIn(loNm, hiNm, spacingGHz = 100) {
  const fHi = thzOf(loNm)
  const fLo = thzOf(hiNm)
  const step = spacingGHz / 1000
  const n0 = Math.ceil((fLo - GRID_ANCHOR) / step - 1e-9)
  const n1 = Math.floor((fHi - GRID_ANCHOR) / step + 1e-9)
  const out = []
  for (let n = n0; n <= n1; n += 1) {
    const ch = gridChannel(n, spacingGHz)
    if (ch.nm >= loNm && ch.nm < hiNm) out.push(ch)
  }
  return out
}

/** The wavelength width of a frequency spacing at a given wavelength: Δλ = λ² Δf / c. */
export function spacingNm(spacingGHz, nm) {
  return ((nm * 1e-9) ** 2 * spacingGHz * 1e9) / C_LIGHT * 1e9
}

// ── the power budget ───────────────────────────────────────────────────────

/** The worked 80 km link: typical values, labelled as such in the chapter. */
export const LINK_80 = {
  txDbm: 0, // transmitter power
  lengthKm: 80,
  alpha: 0.2, // dB/km at 1550 nm
  connectors: 2,
  connectorDb: 0.5,
  reelKm: 5, // fibre comes on reels, joined by fusion splices
  spliceDb: 0.1,
  otherDb: 0, // anything else: a filter, a patch panel
  sensitivityDbm: -24, // receiver sensitivity at the target bit error rate
  requiredMarginDb: 3, // safety margin for ageing, repairs, temperature
}

/** Splices needed to join reels of fibre into a span of L km. */
export const splicesFor = (L, reelKm) => Math.max(0, Math.ceil(L / reelKm - 1e-9) - 1)

/** Every loss in the span, in dB, and the totals. */
export function powerBudget(link = LINK_80) {
  const L = link.lengthKm
  const splices = splicesFor(L, link.reelKm)
  const items = [
    { key: 'fibre', label: 'Fibre', db: link.alpha * L },
    { key: 'connectors', label: 'Connectors', db: link.connectors * link.connectorDb },
    { key: 'splices', label: 'Splices', db: splices * link.spliceDb },
    { key: 'other', label: 'Other', db: link.otherDb },
  ]
  const totalLoss = items.reduce((s, i) => s + i.db, 0)
  const rxDbm = link.txDbm - totalLoss
  const margin = rxDbm - link.sensitivityDbm
  return {
    items,
    splices,
    totalLoss,
    rxDbm,
    rxMw: fromDbm(rxDbm),
    margin,
    closes: margin >= link.requiredMarginDb,
    spare: margin - link.requiredMarginDb,
  }
}

/** The longest span, in steps of 0.1 km, that still keeps the required margin. */
export function maxSpan(link = LINK_80, { step = 0.1, limit = 1000 } = {}) {
  let best = 0
  for (let i = 1; i * step <= limit; i += 1) {
    const L = Math.round(i * step * 10) / 10
    if (powerBudget({ ...link, lengthKm: L }).closes) best = L
    else break
  }
  return best
}

// ── the rise-time budget ───────────────────────────────────────────────────

/** The worked rise-time budget for the 80 km link (typical values). */
export const RISE_80 = {
  txPs: 20, // transmitter rise time
  rxPs: 30, // receiver rise time
  D: 17, // chromatic dispersion, ps/(nm km)
  linewidthNm: 0.1, // spectral width of a directly modulated laser
  lengthKm: 80,
}

/**
 * The system rise time is the root sum of squares of the transmitter, the
 * receiver and the fibre's dispersion spread |D| L Δλ. A non-return-to-zero
 * signal needs it below about 0.7 of a bit period, so B ≤ 0.7/t_sys.
 */
export function riseTimeBudget(r = RISE_80) {
  const dispersionPs = Math.abs(r.D) * r.lengthKm * r.linewidthNm
  const systemPs = Math.sqrt(r.txPs ** 2 + r.rxPs ** 2 + dispersionPs ** 2)
  return { dispersionPs, systemPs, maxGbps: 0.7 / (systemPs * 1e-12) / 1e9 }
}

// ── free space ─────────────────────────────────────────────────────────────

/** Rayleigh range, m: zR = π w0² / λ. */
export const rayleighRange = (w0, lambdaM) => (Math.PI * w0 ** 2) / lambdaM

/** Far-field half-angle divergence, rad: θ = λ / (π w0). */
export const divergence = (w0, lambdaM) => lambdaM / (Math.PI * w0)

/** Gaussian beam radius at distance z, m. */
export function beamRadius(w0, lambdaM, z) {
  const zR = rayleighRange(w0, lambdaM)
  return w0 * Math.sqrt(1 + (z / zR) ** 2)
}

/** Fraction of a Gaussian beam of radius w caught by a centred circular aperture of radius r. */
export const captured = (r, w) => 1 - Math.exp((-2 * r ** 2) / w ** 2)

/** Fraction left when the beam centre misses the aperture by angle φ in the far field. */
export const pointingFactor = (phi, theta) => Math.exp((-2 * phi ** 2) / theta ** 2)

/**
 * A free-space link: transmitter beam waist w0 (m), receiver aperture
 * radius rRx (m), wavelength (nm), range (km), atmospheric loss (dB/km over
 * `airKm` of the path, default the whole range) and a pointing error (rad).
 */
export function freeSpaceLink({ w0, rRx, nm, rangeKm, atmDbPerKm = 0, airKm = null, pointingRad = 0 }) {
  const lambda = nm * 1e-9
  const z = rangeKm * 1000
  const w = beamRadius(w0, lambda, z)
  const theta = divergence(w0, lambda)
  const eta = captured(rRx, w)
  const geometricDb = lossDbOf(eta)
  const atmosphereDb = atmDbPerKm * (airKm == null ? rangeKm : airKm)
  const pointingDb = pointingRad > 0 ? lossDbOf(pointingFactor(pointingRad, theta)) : 0
  return {
    zR: rayleighRange(w0, lambda),
    theta,
    w,
    eta,
    geometricDb,
    atmosphereDb,
    pointingDb,
    totalDb: geometricDb + atmosphereDb + pointingDb,
  }
}

/** The ground link the chapter works: 1550 nm, 5 cm waists and apertures. */
export const GROUND = { w0: 0.05, rRx: 0.05, nm: 1550, atmDbPerKm: 0.2 }

/**
 * An illustrative satellite downlink on the scale of Micius (2017): 850 nm,
 * a 13 cm beam waist from a 30 cm class telescope, a 0.6 m radius ground
 * telescope, 1200 km slant range, about 10 km of it through air. The
 * divergence here is the diffraction limit; real beams spread more.
 */
export const SATELLITE = { w0: 0.13, rRx: 0.6, nm: 850, rangeKm: 1200, atmDbPerKm: 0.3, airKm: 10 }

/** Fibre loss for the same distance, dB. */
export const fibreLoss = (rangeKm, alpha = 0.2) => alpha * rangeKm

/**
 * The range (km) where a free-space link with no air loss and a fibre of
 * attenuation α lose the same, found by bisection on [loKm, hiKm].
 */
export function crossover(fs, alpha = 0.2, loKm = 0.1, hiKm = 2000) {
  const diff = (L) => freeSpaceLink({ ...fs, atmDbPerKm: 0, rangeKm: L }).totalDb - fibreLoss(L, alpha)
  let a = loKm
  let b = hiKm
  if (diff(a) * diff(b) > 0) return null
  for (let i = 0; i < 100; i += 1) {
    const m = (a + b) / 2
    if (diff(a) * diff(m) <= 0) b = m
    else a = m
  }
  return (a + b) / 2
}

// ── quantum signals on the same fibre ──────────────────────────────────────

/** Transmission of a span with no amplifier: 10^(−αL/10). */
export const transmission = (rangeKm, alpha = 0.2) => fractionLeft(alpha * rangeKm)
