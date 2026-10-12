/**
 * Fundamental constants, SI units (CODATA 2018 exact or recommended values).
 */
export const HBAR = 1.054571817e-34; // J s
export const H_PLANCK = 6.62607015e-34; // J s
export const KB = 1.380649e-23; // J / K
export const E_CHARGE = 1.602176634e-19; // C
export const EPS0 = 8.8541878128e-12; // F / m
export const AMU = 1.66053906660e-27; // kg
export const C_LIGHT = 299792458; // m / s
export const MU_B = 9.2740100783e-24; // J / T, Bohr magneton
export const TWO_PI = 2 * Math.PI;

/** Coulomb constant 1 / (4 pi eps0). */
export const K_COULOMB = 1 / (4 * Math.PI * EPS0);

/** Bohr radius, m. */
export const BOHR_RADIUS = 5.29177210903e-11;
/** Fine structure constant. */
export const ALPHA_FS = 1 / 137.035999084;
/** Hartree energy, J. */
export const HARTREE = 4.3597447222071e-18;
/** Atomic unit of time, s. */
export const AU_TIME = HBAR / HARTREE;
/** Nuclear magneton over h, Hz per gauss. */
export const MU_N_HZ_PER_GAUSS = 762.2594;
/** Bohr magneton over h, Hz per gauss. */
export const MU_B_HZ_PER_GAUSS = 1.39962449361e6;
