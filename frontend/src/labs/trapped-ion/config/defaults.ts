/**
 * Every default the simulations and the scene start from, in one place.
 *
 * Nothing else in the app embeds a physical constant of the machine: panels,
 * builders and sequences read these values. All are typical numbers from the
 * trapped-ion literature, not measurements of a particular apparatus. Sources
 * are given next to the values; the data layer (`data/species.ts`) holds the
 * atomic constants for each species.
 */

import type { SurfaceGeometry } from "@lab-ti/physics/potentials";

const um = 1e-6;
const MHz = 1e6;

/** Default species and chain. */
export const CHAIN = {
  species: "yb171" as const,
  /** Ions in the default chain. */
  count: 4,
  maxCount: 32,
  /** Index of the ions used for the demonstration gate. */
  gatePair: [1, 2] as [number, number],
} as const;

/**
 * Linear trap frequencies. Axial 0.3 to 1 MHz and radial 2 to 3 MHz are the
 * typical ranges for chains of tens of ions (Wineland et al., J. Res. NIST
 * 103, 259 (1998); Brownnutt et al., RMP 87, 1419 (2015)).
 */
export const TRAP = {
  axialHz: 0.5 * MHz,
  radialHz: 2.5 * MHz,
  /** Bounds of the sliders. */
  axialRangeHz: [0.2 * MHz, 1.5 * MHz] as [number, number],
  radialRangeHz: [0.5 * MHz, 5 * MHz] as [number, number],
} as const;

/**
 * Four-rod (blade) trap. The RF is delivered through a helical resonator
 * that steps the amplifier output up to a few hundred volts at 20 to 50 MHz
 * (Siverns et al., Appl. Phys. B 107, 921 (2012)).
 */
export const ROD_TRAP = {
  /** Distance from the axis to the electrodes, m. */
  r0: 0.25e-3,
  rfHz: 30 * MHz,
  rfVolts: 450,
  dcBiasVolts: 0,
  /** Slider ranges. */
  rfRangeHz: [10 * MHz, 60 * MHz] as [number, number],
  rfVoltsRange: [0, 900] as [number, number],
  dcBiasRange: [-5, 5] as [number, number],
  /** Stray field slider, V/m. */
  strayRange: [0, 300] as [number, number],
} as const;

/**
 * Five-wire surface-electrode chip trap: RF rails either side of a central
 * strip carrying the segmented DC electrodes. Dimensions are typical of
 * chips used for Yb+ and Ca+ (ion height 50 to 100 micrometres). Tuned so
 * the model of `physics/potentials.ts` gives a radial frequency near 2.4 MHz.
 */
export const SURFACE_TRAP = {
  rfHz: 22 * MHz,
  rfVolts: 45,
  rfVoltsRange: [0, 90] as [number, number],
  /** Width of the central DC strip, m. */
  centreWidth: 50 * um,
  /** Width of each RF rail, m. */
  railWidth: 80 * um,
  /** Length of one DC segment along the axis and the gap pitch, m. */
  segmentLength: 100 * um,
  segmentPitch: 110 * um,
  segments: 11,
  /** Largest DAC output, V (typical multi-channel DAC board, +-10 V). */
  dacLimitVolts: 10,
  /** RF rails extend over the whole segmented region, m. */
  railLength: 3 * 1e-3,
} as const;

/** Builds the electrode geometry the potential model evaluates. */
export function surfaceGeometry(segments: number = SURFACE_TRAP.segments): SurfaceGeometry {
  const S = SURFACE_TRAP;
  const dc = Array.from({ length: segments }, (_, i) => {
    const centre = (i - (segments - 1) / 2) * S.segmentPitch;
    return { x1: centre - S.segmentLength / 2, x2: centre + S.segmentLength / 2, y1: -S.centreWidth / 2, y2: S.centreWidth / 2 };
  });
  const half = S.railLength / 2;
  const rf = [
    { x1: -half, x2: half, y1: -(S.centreWidth / 2 + S.railWidth), y2: -S.centreWidth / 2 },
    { x1: -half, x2: half, y1: S.centreWidth / 2, y2: S.centreWidth / 2 + S.railWidth },
  ];
  return { dc, rf, height: 51 * um };
}

/**
 * Cooling and state preparation. 171Yb+ detection and Doppler cooling use the
 * 369.5 nm S1/2 to P1/2 line with linewidth 19.6 MHz; repump 935 nm
 * (Olmschenk et al., PRA 76, 052314 (2007)).
 */
export const COOLING = {
  /** Saturation parameter and detuning, in units of the linewidth. */
  saturation: 0.5,
  detuningOverGamma: -0.6,
  saturationRange: [0.05, 5] as [number, number],
  detuningRange: [-3, 1] as [number, number],
  /** Effective D to S return rate set by the 935 nm repump, 1/s. */
  repumpRate: 2e7,
  /** Loaded ion temperature before cooling, K. */
  loadedTemperatureK: 1000,
  /** Sideband cooling on a Raman sideband quenched by optical pumping. */
  sideband: {
    quenchLinewidthHz: 0.1 * MHz,
    rabiHz: 0.2 * MHz,
    durationS: 2e-3,
  },
  /** EIT cooling: control field detuning from the excited state. */
  eit: {
    detuningHz: 60 * MHz,
    durationS: 1e-3,
  },
} as const;

/** Qubit control. Clock qubit with a few gauss quantisation field. */
export const QUBIT = {
  fieldGauss: 5,
  /** Rabi frequency of a microwave pi pulse, Hz. Microwave horn drives are slow (tens of kHz to a few hundred kHz). */
  microwaveRabiHz: 50e3,
  /** Raman single-qubit Rabi frequency, Hz (about 1 microsecond pi pulses). */
  ramanRabiHz: 500e3,
  rabiRangeHz: [5e3, 1e6] as [number, number],
  detuningRangeHz: [-200e3, 200e3] as [number, number],
  /** Ramsey wait times to plot, s. */
  ramseyMaxS: 2e-3,
  /** Fast dephasing rate (laser phase, fast field noise), 1/s. */
  gammaPhi: 0.2,
} as const;

/** Two-qubit gate. Gate times of tens of microseconds (Ballance 2016, Gaebler 2016). */
export const GATE = {
  timeS: 30e-6,
  timeRangeS: [10e-6, 200e-6] as [number, number],
  /** Fractional detuning error range, relative to the gate detuning. */
  detuningErrorRange: [-0.2, 0.2] as [number, number],
  /** Initial mean phonon number of the gate mode. */
  nbar: 0.05,
  nbarRange: [0, 10] as [number, number],
  heatingRate: 50,
  heatingRange: [0, 5000] as [number, number],
} as const;

/** Fluorescence detection. Typical PMT collection from a high-NA objective. */
export const DETECTION = {
  detector: "pmt" as const,
  brightRate: 80e3,
  darkRate: 400,
  timeS: 300e-6,
  timeRangeS: [20e-6, 1e-3] as [number, number],
  /** Off-resonant pumping rates during detection, 1/s. */
  darkToBright: 20,
  brightToDark: 5,
  emccdReadNoise: 0.2,
} as const;

/** Noise sources for the error budget, beyond those in GATE. */
export const NOISE = {
  intensity: 0.002,
  intensityRange: [0, 0.05] as [number, number],
  phase: 0.003,
  phaseRange: [0, 0.1] as [number, number],
  fieldGauss: 2e-5,
  /** Slider range for field noise, gauss rms. */
  fieldRangeGauss: [1e-6, 1e-2] as [number, number],
  beamWaist: 1.8 * um,
  beamWaistRange: [0.8 * um, 6 * um] as [number, number],
  neighbours: 2,
} as const;

/** Vacuum. Ultra-high vacuum of a baked, ion- and getter-pumped system. */
export const VACUUM = {
  pressureMbar: 1e-11,
  pressureRangeMbar: [1e-12, 1e-8] as [number, number],
  temperatureK: 300,
} as const;

/** Transport and QCCD. */
export const SHUTTLING = {
  /** Distance moved in the demonstration, m (four segment pitches). */
  distance: 4 * SURFACE_TRAP.segmentPitch,
  durationS: 60e-6,
  durationRangeS: [2e-6, 300e-6] as [number, number],
  /** Axial frequency held during transport. */
  holdHz: 1 * MHz,
  /** Zone-to-zone hop used by the compiler, s. */
  hopS: 100e-6,
  zoneSize: 2,
  separationDurationS: 200e-6,
  /** Coolant ion damping rate, 1/s. */
  coolantRate: 5e4,
} as const;

/** Circuit composer. */
export const CIRCUIT = {
  maxQubits: 8,
  shots: 500,
  seed: 20260101,
  /** Timing used by the compiler. */
  piTimeS: 2e-6,
  initTimeS: 250e-6,
} as const;

/** Lamb-Dicke geometry for the 355 nm Raman gate: two beams at 90 degrees. */
export const RAMAN = {
  wavelengthM: 355e-9,
  /** Effective wavevector projection on the trap axis relative to k for counter-propagating geometry at 90 degrees. */
  projection: Math.SQRT2,
  /** Detuning from the excited state, Hz (about 33 THz below the 369.5 nm line). */
  detuningHz: 33e12,
} as const;
