/**
 * Rydberg atom basics: interaction strength, blockade radius, lifetime, the
 * two-photon drive and the Doppler dephasing it suffers.
 *
 * SIMPLIFIED MODEL, and the panels say so. C6 is not computed from the
 * pair-state spectrum. It comes from one approximate table value per species
 * (`C6_TABLE` in the config), scaled with n*^11, the leading dependence of
 * the van der Waals coefficient (Saffman, Walker and Molmer, Rev. Mod. Phys.
 * 82, 2313 (2010); Browaeys and Lahaye, Nat. Phys. 16, 132 (2020)). Real C6
 * values vary with the state and with pair-state resonances near particular
 * n by large factors, so use the numbers for scaling and geometry, not for
 * predictions at a given n.
 */
import { ALPHA_FS, AU_TIME, C_LIGHT, HARTREE, KB, TWO_PI, AMU } from "./constants";
import { ATOMS, C6_TABLE, type AtomConst, type AtomId } from "../config/defaults";

const resolve = (atom: AtomId | AtomConst): AtomConst => (typeof atom === "string" ? ATOMS[atom] : atom);

/** Rydberg constant for infinite nuclear mass, cm^-1. */
const RYDBERG_CM1 = 109737.31568;
/** Electron mass in amu. */
const ELECTRON_MASS_AMU = 5.48579909e-4;

/** Effective principal quantum number n* = n - delta. */
export function effectiveN(atom: AtomId | AtomConst, n: number): number {
  return n - resolve(atom).rydberg.quantumDefect;
}

/** Mass-corrected Rydberg constant, cm^-1. */
function rydbergConstant(atom: AtomConst): number {
  return RYDBERG_CM1 / (1 + ELECTRON_MASS_AMU / atom.massAmu);
}

/** Wavelength of the upper leg from the intermediate (or metastable) level to nS, nm. */
export function upperLegWavelengthNm(atom: AtomId | AtomConst, n: number): number {
  const a = resolve(atom);
  const ns = effectiveN(a, n);
  const wavenumber = a.rydberg.ionizationCm1 - rydbergConstant(a) / (ns * ns) - a.rydberg.fromCm1;
  return 1e7 / wavenumber;
}

/**
 * Alternative rubidium ladder through 6P3/2: 420 nm from the ground state and
 * about 1013 nm to nS (Levine et al. 2019). Energy of 6P3/2 is 23792.6 cm^-1.
 */
export function alternativeLadderNm(n: number): { lowerNm: number; upperNm: number } {
  const a = ATOMS.rb87;
  const sixP = 23792.6;
  const ns = effectiveN(a, n);
  const upper = a.rydberg.ionizationCm1 - rydbergConstant(a) / (ns * ns) - sixP;
  return { lowerNm: 1e7 / sixP, upperNm: 1e7 / upper };
}

/** |C6| / hbar, rad/s m^6, scaled from the tabulated anchor with (n*)^11. */
export function c6OverHbar(atom: AtomId | AtomConst, n: number): number {
  const a = resolve(atom);
  const row = C6_TABLE[a.id];
  const ratio = effectiveN(a, n) / effectiveN(a, row.n);
  const hertzUm6 = row.c6GhzUm6 * 1e9 * Math.pow(ratio, 11);
  return TWO_PI * hertzUm6 * 1e-36;
}

/** Van der Waals interaction V(r) = C6 / (hbar r^6), rad/s. Repulsive, as for the nS series. */
export function vanDerWaals(c6: number, r: number): number {
  return c6 / Math.pow(r, 6);
}

/** Blockade radius R_b = (|C6| / (hbar Omega))^(1/6), m, for Rabi frequency omega in rad/s. */
export function blockadeRadius(c6: number, omega: number): number {
  return Math.pow(c6 / omega, 1 / 6);
}

/** Rabi frequency at which the blockade radius equals r, rad/s. */
export function rabiForBlockadeRadius(c6: number, r: number): number {
  return c6 / Math.pow(r, 6);
}

export type Lifetime = {
  /** Spontaneous decay at zero temperature, s. */
  radiative: number;
  /** Blackbody-induced decay and transitions to neighbouring levels, s. */
  blackbody: number;
  /** Combined effective lifetime, s. */
  total: number;
};

/**
 * Radiative lifetime tau0 (n*)^alpha (Beterov et al., PRA 79, 052504 (2009))
 * plus the blackbody rate 4 alpha^3 kB T / (3 n*^2) in atomic units
 * (Gallagher and Cooke, PRL 42, 835 (1979)). Cooling the cell to 4 K removes
 * the blackbody part, roughly doubling the lifetime of an n = 70 level.
 */
export function rydbergLifetime(atom: AtomId | AtomConst, n: number, temperatureK: number): Lifetime {
  const a = resolve(atom);
  const ns = effectiveN(a, n);
  const radiative = a.rydberg.lifetimeTau0Ns * 1e-9 * Math.pow(ns, a.rydberg.lifetimeExponent);
  const rateAu = (4 * Math.pow(ALPHA_FS, 3) * ((KB * temperatureK) / HARTREE)) / (3 * ns * ns);
  const bbRate = rateAu / AU_TIME;
  const blackbody = 1 / bbRate;
  return { radiative, blackbody, total: 1 / (1 / radiative + bbRate) };
}

/** Mean orbit radius, m: (3/2) n*^2 a0 for a hydrogenic state. */
export function orbitRadius(atom: AtomId | AtomConst, n: number): number {
  const ns = effectiveN(atom, n);
  return 1.5 * ns * ns * 5.29177210903e-11;
}

/** Size of the ground state on the same scale, m. The ground state has n* near 1.8 for Rb. */
export function groundOrbitRadius(atom: AtomId | AtomConst): number {
  const a = resolve(atom);
  // n* of the lowest S state: the principal quantum number of the valence shell minus the defect.
  const valence: Record<AtomId, number> = { rb87: 5, cs133: 6, yb171: 6, sr88: 5 };
  const ns = valence[a.id] - a.rydberg.quantumDefect;
  return 1.5 * Math.max(ns, 1) * Math.max(ns, 1) * 5.29177210903e-11;
}

export type TwoPhoton = {
  /** Effective Rabi frequency Omega1 Omega2 / (2 Delta), rad/s. */
  omegaEff: number;
  /** AC Stark shift of the ground state, rad/s. */
  shiftGround: number;
  /** AC Stark shift of the Rydberg state, rad/s. */
  shiftRydberg: number;
  /** Shift of the two-photon resonance, rad/s, to be compensated by the laser detuning. */
  resonanceShift: number;
  /** Photon scattering rate from the intermediate state during the drive, 1/s. */
  scatterRate: number;
  /** Mean population of the intermediate state, averaged over a pi pulse. */
  intermediatePopulation: number;
};

/**
 * Adiabatic elimination of the intermediate state for a ladder g - e - r
 * with single-photon Rabi frequencies omega1 (g-e) and omega2 (e-r) and
 * detuning delta from e (rad/s, valid when delta >> omega1, omega2, gamma).
 * The intermediate state population is about (omega1^2 + omega2^2) / (8
 * delta^2) averaged over an oscillation, which sets the photon scattering.
 */
export function twoPhoton(args: { omega1: number; omega2: number; delta: number; gammaIntermediate: number }): TwoPhoton {
  const { omega1, omega2, delta, gammaIntermediate } = args;
  const pop = (omega1 * omega1 + omega2 * omega2) / (8 * delta * delta);
  return {
    omegaEff: (omega1 * omega2) / (2 * delta),
    shiftGround: (omega1 * omega1) / (4 * delta),
    shiftRydberg: (omega2 * omega2) / (4 * delta),
    resonanceShift: (omega1 * omega1 - omega2 * omega2) / (4 * delta),
    scatterRate: gammaIntermediate * pop,
    intermediatePopulation: pop,
  };
}

/** Lower and upper Rabi frequencies (rad/s) needed for a target effective frequency, for a given ratio omega1 / omega2. */
export function legsForEffectiveRabi(omegaEff: number, delta: number, ratio: number): { omega1: number; omega2: number } {
  const omega2 = Math.sqrt((2 * delta * omegaEff) / ratio);
  return { omega1: ratio * omega2, omega2 };
}

/**
 * rms Doppler detuning of the two-photon drive for atoms at temperature T,
 * sigma = k_eff sqrt(kB T / m), rad/s.
 */
export function dopplerSigma(keff: number, temperatureK: number, massAmu: number): number {
  return keff * Math.sqrt((KB * temperatureK) / (massAmu * AMU));
}

/** Frequency of the speed of light in vacuum divided by the wavelength, Hz. */
export function frequencyOf(wavelengthNm: number): number {
  return C_LIGHT / (wavelengthNm * 1e-9);
}
