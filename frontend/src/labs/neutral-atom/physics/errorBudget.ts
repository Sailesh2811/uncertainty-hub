/**
 * Error and loss budget of a neutral atom circuit.
 *
 * Each term is the infidelity one mechanism would cause on its own. The
 * entangling-gate terms come from the Rydberg gate dynamics in `cz.ts`
 * (finite blockade, decay, Doppler, laser noise, timing), not from fitted
 * formulas; the intermediate state scattering comes from the two-photon
 * model in `rydberg.ts`. Loss, imaging and addressing terms are short
 * analytic estimates with their sources in the notes. The circuit estimate
 * multiplies (1 - term) over the mechanisms weighted by how many times each
 * occurs, which is the standard first-order accounting. The panel says this
 * is a simplified model.
 */
import { ATOMS, CIRCUIT, IMAGING, NOISE, RYDBERG, REARRANGE, VACUUM, type AtomId } from "../config/defaults";
import { TWO_PI, KB } from "./constants";
import { c6OverHbar, blockadeRadius, vanDerWaals, rydbergLifetime, twoPhoton, legsForEffectiveRabi, dopplerSigma } from "./rydberg";
import { errorBreakdown } from "./cz";
import { imagingPerformance, type ImagingInput } from "./imaging";
import { backgroundLossRate } from "./vacuum";
import { differentialEta } from "./tweezer";

export type BudgetInput = {
  atom: AtomId;
  n: number;
  /** Effective Rabi frequency of the gate, rad/s. */
  omega: number;
  protocol: "jaksch" | "optimal";
  /** Detuning of the two-photon drive from the intermediate state, rad/s. */
  intermediateDetuning: number;
  /** Linewidth of the intermediate state, rad/s. */
  gammaIntermediate: number;
  /** Ratio lower-leg to upper-leg Rabi frequency. */
  legRatio: number;
  temperatureK: number;
  cryo: boolean;
  /** Distance between the two atoms of a gate, m. */
  pairSpacing: number;
  /** Relative rms intensity noise, laser frequency noise rms (rad/s), relative timing error. */
  intensityNoise: number;
  laserNoise: number;
  timing: number;
  pressureMbar: number;
  /** Depth of the storage tweezers, K. */
  depthK: number;
  imaging: ImagingInput;
  /** Probability that rearrangement delivers a defect-free array. */
  pDefectFree: number;
  /** Local addressing beam waist and the distance to the nearest neighbour, m. */
  addressWaist: number;
  addressSpacing: number;
  /** Rabi frequency of the global single-qubit drive, rad/s, and the tweezer wavelength for the light shift. */
  singleRabi: number;
  tweezerWavelength: number;
  circuit: {
    qubits: number;
    singleQubit: number;
    twoQubit: number;
    threeQubit: number;
    measurements: number;
    moves: number;
    totalTimeS: number;
  };
};

export type BudgetTerm = {
  id: string;
  label: string;
  /** Infidelity per entangling gate for gate terms; for the circuit view the total over the circuit. */
  infidelity: number;
  group: "gate" | "loss" | "readout" | "array" | "single";
  note: string;
};

export type Budget = {
  /** Per CZ gate. */
  gateTerms: BudgetTerm[];
  /** Over the whole circuit, first order. */
  circuitTerms: BudgetTerm[];
  czFidelity: number;
  gateTimeS: number;
  blockadeRatio: number;
  blockadeRadiusM: number;
  rydbergLifetimeS: number;
  scatterRate: number;
  oneQubitError: number;
  circuitFidelity: number;
};

/** Defaults for a budget built from the config. */
export function defaultBudgetInput(): BudgetInput {
  return {
    atom: "rb87",
    n: RYDBERG.n,
    omega: TWO_PI * RYDBERG.rabiHz,
    protocol: "optimal",
    intermediateDetuning: TWO_PI * RYDBERG.intermediateDetuningHz,
    gammaIntermediate: TWO_PI * 6.0666e6,
    legRatio: RYDBERG.lowerRabiHz / RYDBERG.upperRabiHz,
    temperatureK: 10e-6,
    cryo: false,
    pairSpacing: RYDBERG.gatePairSpacingM,
    intensityNoise: NOISE.intensity,
    laserNoise: TWO_PI * 2e3,
    timing: NOISE.timing,
    pressureMbar: VACUUM.pressureMbar,
    depthK: 1e-3,
    imaging: {
      detector: IMAGING.detector,
      scatterRate: IMAGING.scatterRate,
      efficiency: IMAGING.efficiency,
      exposureS: IMAGING.exposureS,
      background: IMAGING.background,
      readNoise: IMAGING.readNoiseElectrons,
      lossPerSecond: IMAGING.lossPerSecond,
    },
    pDefectFree: 0.98,
    addressWaist: 1.2e-6,
    addressSpacing: 5e-6,
    singleRabi: TWO_PI * 100e3,
    tweezerWavelength: 850e-9,
    circuit: { qubits: 4, singleQubit: 8, twoQubit: 3, threeQubit: 0, measurements: 4, moves: 24, totalTimeS: 3e-3 },
  };
}

/** Intensity of a Gaussian addressing beam at distance d, relative to the peak. */
export function crosstalkIntensity(waist: number, distance: number): number {
  return Math.exp((-2 * distance * distance) / (waist * waist));
}

/** Compute the budget. The gate terms integrate the Rydberg dynamics, so a call takes a fraction of a second. */
export function errorBudget(input: BudgetInput): Budget {
  const atom = ATOMS[input.atom];
  const c6 = c6OverHbar(atom, input.n);
  const V = vanDerWaals(c6, input.pairSpacing);
  const lifetime = rydbergLifetime(atom, input.n, input.cryo ? RYDBERG.cryoTemperatureK : RYDBERG.temperatureK).total;
  const legs = legsForEffectiveRabi(input.omega, input.intermediateDetuning, input.legRatio);
  const tp = twoPhoton({ omega1: legs.omega1, omega2: legs.omega2, delta: input.intermediateDetuning, gammaIntermediate: input.gammaIntermediate });
  const keff = RYDBERG.keffPerM;
  const sigmaD = dopplerSigma(keff, input.temperatureK, atom.massAmu);
  const gate = errorBreakdown({
    protocol: input.protocol,
    omega: input.omega,
    V,
    gamma: 1 / lifetime,
    noise: { sigmaDoppler: sigmaD, sigmaLaser: input.laserNoise, sigmaAmp: input.intensityNoise, timing: input.timing },
    scatterRate: tp.scatterRate,
  });
  const gateTerms: BudgetTerm[] = gate.terms.map((t) => ({
    id: t.id,
    label: t.label,
    infidelity: t.infidelity,
    group: "gate",
    note:
      t.id === "blockade"
        ? `V / Omega = ${(V / input.omega).toFixed(0)} at ${(input.pairSpacing * 1e6).toFixed(1)} um; error scales as (Omega / V)^2`
        : t.id === "decay"
          ? `Rydberg lifetime ${(lifetime * 1e6).toFixed(0)} us over a ${(gate.gateTimeS * 1e6).toFixed(2)} us gate`
          : t.id === "doppler"
            ? `sigma = k_eff sqrt(kB T / m) = 2 pi x ${(sigmaD / TWO_PI / 1e3).toFixed(1)} kHz`
            : t.id === "scattering"
              ? `Photon scattering from the intermediate state at ${(input.intermediateDetuning / TWO_PI / 1e9).toFixed(1)} GHz detuning`
              : "Quasi-static noise averaged over its distribution",
  }));
  // Single-qubit error: crosstalk of the addressing beam onto the nearest neighbour plus the inhomogeneous
  // differential light shift during a global pulse of Rabi frequency singleRabi.
  const ratio = crosstalkIntensity(input.addressWaist, input.addressSpacing);
  const crosstalkError = Math.pow(Math.PI / 2, 2) * ratio;
  const eta = differentialEta(atom, input.tweezerWavelength);
  const sigmaLs = (eta * KB * input.temperatureK) / 1.0545718e-34;
  const lightShiftError = Math.pow(Math.PI * sigmaLs / (2 * input.singleRabi), 2) / 2;
  const oneQubit = crosstalkError + lightShiftError;

  // Loss and readout.
  const c = input.circuit;
  const lossRate = backgroundLossRate(input.pressureMbar, input.depthK);
  const lossVacuum = 1 - Math.exp(-c.qubits * lossRate * c.totalTimeS);
  const lossMoves = 1 - Math.pow(1 - REARRANGE.moveLoss, c.moves);
  const imaging = imagingPerformance(input.imaging);
  const lossImaging = 1 - Math.pow(imaging.survival, c.measurements);
  const readout = c.measurements * (1 - imaging.fidelity);
  const array = 1 - input.pDefectFree;
  const cczFactor = 2;
  const circuitTerms: BudgetTerm[] = [
    ...gateTerms.map((t) => ({
      ...t,
      infidelity: t.infidelity * (c.twoQubit + cczFactor * c.threeQubit),
      note: t.note,
    })),
    { id: "single", label: "Single-qubit gates", infidelity: oneQubit * c.singleQubit, group: "single", note: `Addressing crosstalk ${ratio.toExponential(1)} onto a neighbour, plus light shift inhomogeneity` },
    { id: "loss-vacuum", label: "Atom loss: vacuum", infidelity: lossVacuum, group: "loss", note: `Background collisions at ${input.pressureMbar.toExponential(0)} mbar for ${(c.totalTimeS * 1e3).toFixed(2)} ms` },
    { id: "loss-moves", label: "Atom loss: transport", infidelity: lossMoves, group: "loss", note: `${c.moves} atom moves at ${(REARRANGE.moveLoss * 100).toFixed(2)} percent each` },
    { id: "loss-imaging", label: "Atom loss: imaging", infidelity: lossImaging, group: "loss", note: "Heating out of the tweezer while imaging" },
    { id: "readout", label: "Measurement error", infidelity: readout, group: "readout", note: `Detection fidelity ${(imaging.fidelity * 100).toFixed(2)} percent per atom` },
    { id: "array", label: "Array filling", infidelity: array, group: "array", note: "Probability that rearrangement leaves a defect" },
  ];
  const product = circuitTerms.reduce((p, t) => p * (1 - Math.min(1, t.infidelity)), 1);
  return {
    gateTerms,
    circuitTerms,
    czFidelity: gate.totalFidelity,
    gateTimeS: gate.gateTimeS,
    blockadeRatio: V / input.omega,
    blockadeRadiusM: blockadeRadius(c6, input.omega),
    rydbergLifetimeS: lifetime,
    scatterRate: tp.scatterRate,
    oneQubitError: oneQubit,
    circuitFidelity: Math.max(0, product),
  };
}

/** Circuit sizes from a compiled schedule, for feeding the budget. */
export function circuitSizes(s: { twoQubitGates: number; threeQubitGates: number; singleQubitPulses: number; moves: number; totalTimeS: number }, qubits: number, measurements: number): BudgetInput["circuit"] {
  return { qubits, singleQubit: s.singleQubitPulses, twoQubit: s.twoQubitGates, threeQubit: s.threeQubitGates, measurements, moves: s.moves, totalTimeS: s.totalTimeS };
}

export const defaultCircuitSize = CIRCUIT;
