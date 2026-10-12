import { AMU, E_CHARGE, EPS0, KB, TWO_PI } from "./constants";
import { clockSensitivity, type Transition } from "./qubit";
import { msFidelity, idealCoupling } from "./msGate";

/**
 * Two-qubit gate error budget.
 *
 * Each term is the infidelity the named mechanism would cause on its own;
 * the total is their sum, which is the standard first-order accounting (it
 * overestimates slightly when terms are large). Terms that come from the
 * gate dynamics (heating, motional residue, intensity noise) are computed
 * with the Molmer-Sorensen model in `msGate.ts`, not from a fitted formula.
 * The rest are short analytic estimates, listed with their sources. The
 * panel says the budget is a simplified model.
 */

export type BudgetInput = {
  /** Gate duration, s. */
  gateTime: number;
  /** Lamb-Dicke parameter of the gate mode. */
  eta: number;
  /** Mean phonon number of the gate mode before the gate. */
  nbar: number;
  /** Heating rate of the gate mode, quanta per second. */
  heatingRate: number;
  /** Error in the gate detuning, rad/s. */
  detuningError: number;
  /** Relative rms drive-amplitude noise (laser intensity noise), slow. */
  intensityNoise: number;
  /** Rms phase error between the two Raman beams, rad. */
  phaseNoise: number;
  /** Rms magnetic field noise, gauss. */
  fieldNoiseGauss: number;
  /** Bias field, gauss. */
  fieldBiasGauss: number;
  transition: Transition;
  /** 1/e^2 waist of the addressing beam at the ions, m. */
  beamWaist: number;
  /** Spacing between neighbouring ions, m. */
  ionSpacing: number;
  /** Number of neighbouring ions that see the beam wings. */
  neighbours: number;
  /** Chamber pressure, mbar. */
  pressureMbar: number;
  /** Number of ions in the chain. */
  chainSize: number;
  /** Raman detuning from the excited state, Hz. */
  ramanDetuningHz: number;
  /** Natural linewidth of the excited state, rad/s. */
  gamma: number;
};

export type BudgetTerm = { id: string; label: string; infidelity: number; note: string };

export type Budget = { terms: BudgetTerm[]; total: number; fidelity: number };

/**
 * Langevin capture rate of hydrogen molecules on an ion: k_L = (q / 2 eps0)
 * sqrt(alpha / mu), rate = k_L n with n = P / kB T. Polarisability volume of
 * H2 is 0.81e-30 m^3. About one collision per ion per 45 minutes at
 * 1e-11 mbar.
 */
export function langevinCollisionRate(pressureMbar: number, temperatureK = 300, ionMassAmu = 171): number {
  const alpha = 4 * Math.PI * EPS0 * 0.81e-30;
  const mH2 = 2.016 * AMU;
  const mIon = ionMassAmu * AMU;
  const mu = (mH2 * mIon) / (mH2 + mIon);
  const kL = (E_CHARGE / (2 * EPS0)) * Math.sqrt(alpha / mu);
  const density = (pressureMbar * 100) / (KB * temperatureK);
  return kL * density;
}

/**
 * Typical values for a 171Yb+ chain with a 355 nm Raman gate and a magnetic
 * shield. Sources: Ballance et al. PRL 117, 060504 (2016) and Gaebler et al.
 * PRL 117, 060505 (2016) for gate times and error terms; Brownnutt et al. RMP
 * 87, 1419 (2015) for heating rates; Olmschenk et al. PRA 76, 052314 (2007)
 * for Yb+ atomic data.
 */
export function defaultBudgetInput(): BudgetInput {
  return {
    gateTime: 30e-6,
    eta: 0.1,
    nbar: 0.05,
    heatingRate: 50,
    detuningError: TWO_PI * 200,
    intensityNoise: 0.002,
    phaseNoise: 0.003,
    fieldNoiseGauss: 2e-5,
    fieldBiasGauss: 5,
    transition: "clock",
    beamWaist: 1.8e-6,
    ionSpacing: 4.5e-6,
    neighbours: 2,
    pressureMbar: 1e-11,
    chainSize: 2,
    ramanDetuningHz: 33e12,
    gamma: TWO_PI * 19.6e6,
  };
}

/** Fraction of Raman-scattered photons that leave the qubit subspace or dephase it (Ozeri et al., PRA 75, 042329 (2007)). */
const RAMAN_ERROR_FRACTION = 1;

export function gateBudget(input: BudgetInput): Budget {
  const tau = input.gateTime;
  const delta = TWO_PI / tau;
  const { g1, g2 } = idealCoupling(delta, 1, 1);
  // Per-tone Rabi frequency from g = eta Omega / 2.
  const omega = (2 * g1) / input.eta;
  const mode = (over: Partial<{ detuning: number; nbar: number; heatingRate: number; scale: number }> = {}) => ({
    detuning: over.detuning ?? delta,
    g1: g1 * (over.scale ?? 1),
    g2: g2 * (over.scale ?? 1),
    nbar: over.nbar ?? 0,
    heatingRate: over.heatingRate ?? 0,
  });
  const infid = (modes: ReturnType<typeof mode>[]) =>
    Math.max(0, 1 - msFidelity({ modes, tau, trials: 120, seed: 11 }).fidelity);

  const heating = infid([mode({ heatingRate: input.heatingRate })]);
  const motional = infid([mode({ detuning: delta + input.detuningError, nbar: input.nbar })]);

  // Slow amplitude noise: three-point Gauss-Hermite average over the drive scale.
  const nodes: [number, number][] = [
    [0, 2 / 3],
    [Math.sqrt(3), 1 / 6],
    [-Math.sqrt(3), 1 / 6],
  ];
  let intensity = 0;
  for (const [x, w] of nodes) intensity += w * infid([mode({ scale: 1 + input.intensityNoise * x })]);

  const phase = input.phaseNoise * input.phaseNoise;

  const sens = clockSensitivity({
    fieldGauss: input.fieldBiasGauss,
    sigmaFieldGauss: input.fieldNoiseGauss,
    transition: input.transition,
  });
  const field = (sens.sigmaRadPerS * sens.sigmaRadPerS * tau * tau) / 2;

  const rho = Math.exp(-((input.ionSpacing / input.beamWaist) ** 2));
  const crosstalk = input.neighbours * (rho * (Math.PI / 4)) ** 2;

  const deltaRaman = TWO_PI * input.ramanDetuningHz;
  const scattering = RAMAN_ERROR_FRACTION * 2 * ((input.gamma * omega) / deltaRaman) * tau;

  const collisions = langevinCollisionRate(input.pressureMbar) * input.chainSize * tau;

  const terms: BudgetTerm[] = [
    { id: "heating", label: "Motional heating", infidelity: heating, note: "Random kicks to the gate mode while the spin-dependent force is on." },
    { id: "motional", label: "Residual motion", infidelity: motional, note: "Detuning error leaves the mode displaced; a hot mode makes it worse." },
    { id: "intensity", label: "Laser intensity noise", infidelity: intensity, note: "Wrong drive strength gives the wrong entangling angle." },
    { id: "phase", label: "Laser phase noise", infidelity: phase, note: "Rotates the entangled state about z by the phase error." },
    { id: "field", label: "Magnetic field noise", infidelity: field, note: "Dephases the qubit during the gate; second order on the clock transition." },
    { id: "crosstalk", label: "Neighbour crosstalk", infidelity: crosstalk, note: "Light in the wings of the addressing beam reaches adjacent ions." },
    { id: "scattering", label: "Raman scattering", infidelity: scattering, note: "Photons scattered off the excited state during the Raman drive." },
    { id: "collisions", label: "Background gas", infidelity: collisions, note: "A collision during the gate ruins the gate for the whole chain." },
  ];
  const total = terms.reduce((s, t) => s + t.infidelity, 0);
  return { terms, total, fidelity: 1 - total };
}
