/**
 * Coherence of a hyperfine qubit held in a tweezer.
 *
 * Three effects set the Ramsey (T2*) and echo (T2) times:
 *  - the differential light shift of the two hyperfine states, which depends
 *    on the atom's position in the trap and so on its thermal energy
 *    (Kuhr et al., PRA 72, 023406 (2005)); a spin echo removes the static
 *    part;
 *  - magnetic field noise, through the second-order clock shift
 *    (575 Hz/G^2 for the Rb-87 |1,0> to |2,0> transition) or the first-order
 *    Zeeman shift (0.7 MHz/G) for the stretched states;
 *  - atom loss, which ends the experiment.
 *
 * SIMPLIFIED MODEL, and the panel says so: the light-shift decay uses the
 * characteristic function of a thermal potential energy in a 3D harmonic
 * trap, (1 + (t / tau)^2)^(-3/4); the echo time is set by slow heating of the
 * atom, which changes the light shift between the two halves of the echo.
 */
import { HBAR, KB, TWO_PI } from "./constants";
import { ATOMS, type AtomConst, type AtomId } from "../config/defaults";
import { differentialEta, dephasingT2Star } from "./tweezer";

const resolve = (atom: AtomId | AtomConst): AtomConst => (typeof atom === "string" ? ATOMS[atom] : atom);

/** Second-order Zeeman coefficient of the mF = 0 clock transition, Hz/G^2 (Steck). */
export function clockCoefficient(atom: AtomId | AtomConst): number {
  switch (resolve(atom).id) {
    case "rb87":
      return 575.15;
    case "cs133":
      return 427.45;
    default:
      return 0;
  }
}

/** First-order Zeeman sensitivity of the stretched states, Hz/G (g_F mu_B per state, difference of the two). */
export function zeemanCoefficient(atom: AtomId | AtomConst): number {
  switch (resolve(atom).id) {
    case "rb87":
      return 0.7e6;
    case "cs133":
      return 0.35e6;
    default:
      return 0;
  }
}

export type QubitStates = "clock" | "stretched";

/** rms detuning noise in rad/s from field noise sigmaB (gauss) at bias B. */
export function magneticSigma(atom: AtomId | AtomConst, states: QubitStates, fieldGauss: number, sigmaFieldGauss: number): number {
  if (states === "stretched") return TWO_PI * zeemanCoefficient(atom) * sigmaFieldGauss;
  return TWO_PI * 2 * clockCoefficient(atom) * fieldGauss * sigmaFieldGauss;
}

export type CoherenceInput = {
  atom: AtomId | AtomConst;
  wavelength: number;
  /** Trap depth, J. */
  depthJ: number;
  temperature: number;
  fieldGauss: number;
  fieldNoiseGauss: number;
  states: QubitStates;
  /** Heating rate of the atom in the trap, K/s. */
  heatingKPerS: number;
  /** Atom lifetime, s. */
  lifetimeS: number;
};

export type Coherence = {
  eta: number;
  /** 1/e time of the thermal light shift dephasing, s. */
  t2LightShift: number;
  /** 1/e time of the magnetic dephasing, s. */
  t2Magnetic: number;
  /** Combined Ramsey 1/e time, s. */
  t2Star: number;
  /** Echo 1/e time from slow heating, s. */
  t2Echo: number;
  lifetime: number;
  sigmaMagnetic: number;
  /** Ramsey contrast at time t. */
  ramsey: (t: number) => number;
  /** Echo contrast at total time t. */
  echo: (t: number) => number;
};

/** Contrast of a thermal ensemble with differential shift proportional to the potential energy, normalised so it equals 1/e at t2. */
export function thermalContrast(t: number, t2: number): number {
  if (!Number.isFinite(t2)) return 1;
  // (1 + (t / tau)^2)^(-3/4) = 1/e at t = t2.
  const tau = t2 / Math.sqrt(Math.exp(4 / 3) - 1);
  return Math.pow(1 + (t / tau) * (t / tau), -0.75);
}

export function coherence(input: CoherenceInput): Coherence {
  const a = resolve(input.atom);
  const eta = differentialEta(a, input.wavelength);
  const t2LightShift = dephasingT2Star(a, input.wavelength, input.temperature);
  const sigmaMagnetic = magneticSigma(a, input.states, input.fieldGauss, input.fieldNoiseGauss);
  const t2Magnetic = sigmaMagnetic > 0 ? Math.SQRT2 / sigmaMagnetic : Infinity;
  const gaussianMag = (t: number) => Math.exp(-0.5 * (sigmaMagnetic * t) ** 2);
  const survive = (t: number) => Math.exp(-t / input.lifetimeS);
  const ramsey = (t: number) => thermalContrast(t, t2LightShift) * gaussianMag(t) * survive(t);
  // Echo: the light shift drifts by eta kB dT between the halves; phase ~ eta kB heating t^2 / (4 hbar).
  const t2Echo = eta > 0 && input.heatingKPerS > 0 ? Math.sqrt((4 * HBAR) / (eta * KB * input.heatingKPerS)) : Infinity;
  // Fast magnetic noise survives an echo; take a tenth of the slow noise as the part above the echo bandwidth.
  const echoMag = (t: number) => Math.exp(-0.5 * (0.1 * sigmaMagnetic * t) ** 2);
  const echo = (t: number) => (Number.isFinite(t2Echo) ? Math.exp(-((t / t2Echo) ** 2)) : 1) * echoMag(t) * survive(t);
  let t2Star = 0;
  // Find the 1/e time of the combined Ramsey contrast.
  let lo = 1e-9;
  let hi = 1e3;
  if (ramsey(hi) > Math.exp(-1)) t2Star = hi;
  else {
    for (let i = 0; i < 80; i += 1) {
      const mid = Math.sqrt(lo * hi);
      if (ramsey(mid) > Math.exp(-1)) lo = mid;
      else hi = mid;
    }
    t2Star = Math.sqrt(lo * hi);
  }
  return { eta, t2LightShift, t2Magnetic, t2Star, t2Echo, lifetime: input.lifetimeS, sigmaMagnetic, ramsey, echo };
}

/** Samples a contrast function on a log or linear grid of times. */
export function sampleContrast(f: (t: number) => number, times: number[]): Float64Array {
  return Float64Array.from(times, f);
}

/**
 * Doppler dephasing of a two-photon Raman drive on a hyperfine qubit:
 * sigma = k_eff sqrt(kB T / m) with k_eff the difference of the two beam
 * wavevectors projected on the beam axis. A copropagating pair has k_eff
 * near zero (about 2 pi times the hyperfine frequency over c); counter-
 * propagating beams give twice the optical wavevector.
 */
export function ramanDopplerSigma(atom: AtomId | AtomConst, wavelengthNm: number, geometry: "copropagating" | "counter", temperature: number): number {
  const a = resolve(atom);
  const k = (TWO_PI / (wavelengthNm * 1e-9));
  const keff = geometry === "counter" ? 2 * k : (TWO_PI * a.hyperfineGhz * 1e9) / 299792458;
  return keff * Math.sqrt((KB * temperature) / (a.massAmu * 1.66053906660e-27));
}
