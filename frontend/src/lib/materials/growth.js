/**
 * Growing quantum materials: the numbers behind the Material Growth lesson
 * (QTM 09) and its lab. Plain JS, SI units unless a name says otherwise.
 *
 *  - kinetic theory of a gas: mean free path and impingement flux, and the
 *    time to cover a surface with one monolayer (Hertz-Knudsen);
 *  - a Knudsen effusion cell: vapour pressure (two-point Clausius-Clapeyron
 *    fit), flux at the substrate, growth rate in monolayers per second;
 *  - RHEED: the electron wavelength, and the kinematic specular intensity for
 *    layer-by-layer growth against random (Poisson) deposition;
 *  - lattice mismatch, Vegard's law and the Matthews-Blakeslee critical
 *    thickness for 60 degree dislocations in a (001) zincblende film;
 *  - CVD: Grove's two-resistance model, reaction limited against transport
 *    limited;
 *  - bulk growth: the Scheil profile of a dopant along a Czochralski boule;
 *  - isotopic purification: the nuclear spin bath of silicon.
 *
 * Material constants are textbook values given from memory; the lesson flags
 * them as such. Ohring, Materials Science of Thin Films; Herman and Sitter,
 * Molecular Beam Epitaxy; Marder, Condensed Matter Physics.
 */

export const K_B = 1.380649e-23 // J/K
export const K_EV = 8.617333e-5 // eV/K
export const AMU = 1.66053907e-27 // kg
export const H = 6.62607015e-34 // J s
export const M_E = 9.1093837e-31 // kg
export const Q_E = 1.602176634e-19 // C
export const C_LIGHT = 2.99792458e8 // m/s
export const TORR = 133.322 // Pa

/** Nitrogen, the main gas of air: mass in u and kinetic diameter in m. */
export const N2 = { mass: 28.0134, d: 0.37e-9 }

/** Sites per square metre on a typical surface: one monolayer. */
export const SITES = 1e19

/** A ladder of pressures in Pa, from the room to the best MBE chambers. */
export const PRESSURES = [
  { key: 'atm', p: 1e5, name: 'Atmosphere' },
  { key: 'rough', p: 1, name: 'Rough vacuum' },
  { key: 'high', p: 1e-4, name: 'High vacuum' },
  { key: 'uhv', p: 1e-8, name: 'Ultra-high vacuum' },
]

/** Mean free path λ = kT / (√2 π d² p). */
export function meanFreePath(p, T = 300, gas = N2) {
  return (K_B * T) / (Math.SQRT2 * Math.PI * gas.d ** 2 * p)
}

/** Molecules striking unit area per second, Φ = p / √(2π m k T). */
export function impingementFlux(p, T = 300, massU = N2.mass) {
  return p / Math.sqrt(2 * Math.PI * massU * AMU * K_B * T)
}

/** Seconds to deliver one monolayer if every molecule sticks. */
export function monolayerTime(p, T = 300, massU = N2.mass, sites = SITES) {
  return sites / impingementFlux(p, T, massU)
}

/**
 * Gallium's vapour pressure as a two-point Clausius-Clapeyron fit through
 * 1 Pa at 1310 K and 10 Pa at 1448 K (handbook values, from memory).
 */
export const GA = { mass: 69.723, T1: 1310, p1: 1, T2: 1448, p2: 10 }

/** The fit's activation temperature, ln(p2/p1) / (1/T1 − 1/T2), in K. */
export function vapourTemperature(src = GA) {
  return Math.log(src.p2 / src.p1) / (1 / src.T1 - 1 / src.T2)
}

/** The fit's enthalpy of vaporisation, in eV per atom. */
export const vapourEnthalpy = (src = GA) => vapourTemperature(src) * K_EV

/** Equilibrium vapour pressure in Pa at temperature T. */
export function vapourPressure(T, src = GA) {
  return src.p1 * Math.exp(-vapourTemperature(src) * (1 / T - 1 / src.T1))
}

/** A Knudsen cell: a 1 cm radius opening 0.2 m from the substrate. */
export const CELL = { r: 0.01, L: 0.2 }

/** GaAs: lattice constant, and gallium atoms per m² in one (001) monolayer. */
export const GAAS = { a: 0.56533e-9 }
export const gaasMonolayer = () => 2 / GAAS.a ** 2
export const gaasMonolayerThickness = () => GAAS.a / 2

/**
 * Flux on the axis at the substrate, J = Φ_orifice A / (π L²), where
 * Φ_orifice is the Hertz-Knudsen effusion flux from the vapour pressure.
 */
export function cellFlux(T, cell = CELL, src = GA) {
  const area = Math.PI * cell.r ** 2
  return (impingementFlux(vapourPressure(T, src), T, src.mass) * area) / (Math.PI * cell.L ** 2)
}

/** Monolayers per second of GaAs under arsenic, set by the gallium flux. */
export const growthRate = (T, cell = CELL) => cellFlux(T, cell) / gaasMonolayer()

/** Micrometres per hour for a rate in monolayers per second. */
export const micronsPerHour = (mlPerS) => mlPerS * gaasMonolayerThickness() * 3600 * 1e6

/** Background molecules arriving per gallium atom: an upper bound on impurity. */
export const impurityRatio = (p, T) => impingementFlux(p) / cellFlux(T)

/** Relativistic electron wavelength at accelerating voltage V. */
export function electronWavelength(V) {
  const E = Q_E * V
  return H / Math.sqrt(2 * M_E * E * (1 + E / (2 * M_E * C_LIGHT ** 2)))
}

/**
 * Kinematic specular RHEED intensity at the out-of-phase condition after D
 * monolayers. Layer by layer: only the top layer is partly filled, coverage
 * θ = D mod 1, so I = (1 − 2θ)². Random deposition: atoms land and stay, the
 * layer heights are Poisson, and the amplitude is e^(−2D), so I = e^(−4D).
 */
export function rheedIntensity(D, mode = 'layer') {
  if (mode === 'random') return Math.exp(-4 * D)
  const theta = D - Math.floor(D)
  return (1 - 2 * theta) ** 2
}

/** Lattice constants in m. */
export const LATTICE = {
  GaAs: 0.56533e-9,
  InAs: 0.60583e-9,
  AlAs: 0.56611e-9,
  Si: 0.54310e-9,
  Ge: 0.56579e-9,
}

/** Mismatch f = (a_film − a_substrate) / a_substrate. */
export const mismatch = (film, sub) => (film - sub) / sub

/** Vegard's law: InₓGa₁₋ₓAs lattice constant. */
export const ingaas = (x) => x * LATTICE.InAs + (1 - x) * LATTICE.GaAs

/** Poisson's ratio used for the critical thickness. */
export const NU = 0.31

/**
 * Matthews-Blakeslee critical thickness, solved by iteration:
 * h = b (1 − ν cos²α) / (2π f (1 + ν) cos λ) × (ln(h/b) + 1),
 * with b = a/√2 and α = λ = 60° for 60 degree dislocations in (001) films.
 */
export function criticalThickness(f, aSub = LATTICE.GaAs, nu = NU) {
  const b = aSub / Math.SQRT2
  const c = Math.cos(Math.PI / 3)
  const pre = (b * (1 - nu * c * c)) / (2 * Math.PI * Math.abs(f) * (1 + nu) * c)
  let h = 10 * b
  for (let i = 0; i < 200; i += 1) {
    const next = pre * (Math.log(h / b) + 1)
    if (Math.abs(next - h) < 1e-15) return next
    h = Math.max(next, b)
  }
  return h
}

/** Critical thickness of InₓGa₁₋ₓAs on GaAs, in nm. */
export const ingaasCritical = (x) => criticalThickness(mismatch(ingaas(x), LATTICE.GaAs)) * 1e9

/**
 * Grove's CVD model. Surface reaction rate k_s = k0 e^(−Ea/kT) in series
 * with gas transport h_g: G = Gmax k_s / (k_s + h_g). Parametrised by the
 * crossover temperature T* where k_s = h_g, so G = Gmax / (1 + e^(Ea/k (1/T − 1/T*))).
 */
export const CVD = { Ea: 1.5, Tstar: 1000, Gmax: 100 }

export function cvdRate(T, p = CVD) {
  return p.Gmax / (1 + Math.exp((p.Ea / K_EV) * (1 / T - 1 / p.Tstar)))
}

/** Pure reaction-limited rate, the low-temperature asymptote. */
export const cvdReactionRate = (T, p = CVD) => p.Gmax * Math.exp(-(p.Ea / K_EV) * (1 / T - 1 / p.Tstar))

export const cvdRegime = (T, p = CVD) => (T < p.Tstar ? 'Reaction limited' : T > p.Tstar ? 'Transport limited' : 'Crossover')

/** Temperature rise that doubles a reaction-limited rate near T: ln2 kT²/Ea. */
export const doublingRise = (T, p = CVD) => (Math.LN2 * K_EV * T * T) / p.Ea

/** Fractional change in rate per kelvin, d ln G / dT. */
export function cvdSensitivity(T, p = CVD) {
  const dT = 1e-3
  return (Math.log(cvdRate(T + dT, p)) - Math.log(cvdRate(T - dT, p))) / (2 * dT)
}

/** Photon energy in eV for a wavelength in nm. */
export const photonEnergy = (nm) => 1239.84198 / nm

/** Segregation coefficients in silicon (from memory). */
export const SEGREGATION = {
  B: { k: 0.8, name: 'Boron' },
  P: { k: 0.35, name: 'Phosphorus' },
  Ga: { k: 0.008, name: 'Gallium' },
}

/** Scheil: dopant in the solid at fraction solidified fs, over the melt's start C0. */
export const scheil = (fs, k) => k * (1 - fs) ** (k - 1)

/** Silicon atoms per m³: 8 per cubic cell. */
export const siDensity = () => 8 / LATTICE.Si ** 3

/** Natural abundance of the spin-1/2 isotope ²⁹Si. */
export const SI29_NATURAL = 0.04685

/** ²⁹Si nuclei in a box of nm dimensions, at fraction c. */
export const spinsInBox = (dims, c) => siDensity() * dims[0] * dims[1] * dims[2] * 1e-27 * c

/** T2* gain from purifying, for a dilute bath where T2* ∝ 1/√c. */
export const dephasingGain = (c, c0 = SI29_NATURAL) => Math.sqrt(c0 / c)

/** A quantum dot electron spreads over about this box, in nm. */
export const DOT_BOX = [20, 20, 5]

/**
 * Typical working pressures of the film methods, in Pa (orders of magnitude,
 * from memory), and whether the source reaches the substrate as a beam: the
 * mean free path at the lowest working pressure beats the 0.2 m throw.
 */
export const METHODS = [
  { key: 'mbe', name: 'MBE', pLo: 1e-8, pHi: 1e-4, uses: 'III-V quantum wells and dots, topological insulator films, superconducting films' },
  { key: 'pld', name: 'PLD', pLo: 1e-5, pHi: 30, uses: 'complex oxides: cuprate superconductors, SrTiO₃, magnetic oxides' },
  { key: 'cvd', name: 'Low pressure CVD', pLo: 10, pHi: 100, uses: 'polysilicon, silicon nitride, graphene on copper, TMDs' },
  { key: 'movpe', name: 'MOVPE', pLo: 1e3, pHi: 1e5, uses: 'III-V lasers, LEDs and transistors in production' },
]

/** Beam or flowing gas, judged at the method's highest working pressure. */
export const transport = (m, L = CELL.L) => (meanFreePath(m.pHi) > L ? 'Beam' : meanFreePath(m.pLo) > L ? 'Beam at low pressure, gas at high' : 'Flowing gas')

/** The pressure at which the mean free path equals the throw L. */
export const beamPressure = (L = CELL.L) => meanFreePath(1) / L

/** PLD on SrTiO₃: an assumed 0.02 nm per pulse at 5 Hz, cubic cell 0.3905 nm. */
export const PLD = { perPulse: 0.02, rate: 5, cell: 0.3905, laser: 248 }
export const pulsesPerCell = (p = PLD) => p.cell / p.perPulse
export const secondsPerCell = (p = PLD) => pulsesPerCell(p) / p.rate
