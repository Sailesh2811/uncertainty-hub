/**
 * Every default the simulations and the scene start from, in one place.
 *
 * Nothing else in the app embeds a physical constant of the machine: panels,
 * builders and sequences read these values. All are typical numbers from the
 * neutral atom literature, not measurements of a particular apparatus. The
 * physics modules take these as plain arguments, so tests can vary them.
 *
 * Units: SI unless the name says otherwise (`Nm`, `Mhz`, `K`, `Gauss`).
 */

const um = 1e-6;
const MHz = 1e6;

export type AtomId = "rb87" | "cs133" | "yb171" | "sr88";

/** One dipole-allowed line out of the ground state, used for the light shift. */
export type Line = {
  label: string;
  wavelengthNm: number;
  /** Natural linewidth Gamma / 2 pi, MHz. */
  gammaMhz: number;
  /**
   * Share of the scalar ground state polarizability sum rule carried by the
   * line, (2J'+1) / (2J+1) / 3. The two lines of an alkali sum to one:
   * D2 carries 2/3 and D1 carries 1/3. For a J = 0 ground state it is 1.
   */
  weight: number;
};

export type AtomConst = {
  id: AtomId;
  symbol: string;
  massAmu: number;
  nuclearSpin: number;
  /** Lines used for the tweezer light shift and photon scattering. */
  lines: Line[];
  /** Cooling and imaging line, an entry of `lines`. */
  coolingLine: number;
  /** Ground-state hyperfine splitting, GHz. Zero when the qubit is not a hyperfine pair. */
  hyperfineGhz: number;
  /** Natural isotopic abundance, the fraction of vapor that is this isotope. */
  abundance: number;
  /** Alkali only: gap between the cycling excited level and the one below it, MHz (sets the repump need). */
  excitedGapMhz: number;
  /**
   * Rydberg series. The upper leg of the excitation starts from `fromCm1` (5P3/2
   * for Rb, 6P3/2 for Cs, the 3P0 metastable level for Yb and Sr) and ends in
   * nS; the ionization limit and the quantum defect fix n*.
   */
  rydberg: {
    series: string;
    quantumDefect: number;
    lifetimeTau0Ns: number;
    lifetimeExponent: number;
    fromLabel: string;
    fromCm1: number;
    ionizationCm1: number;
  };
};

/**
 * Atomic data. Rb-87 and Cs-133: Steck, "Rubidium 87 D Line Data" and
 * "Cesium D Line Data" (2019, 2024). Yb-171 and Sr-88 line data: Kozlov and
 * Porsev; Madjarov et al., Nat. Phys. 16, 857 (2020); Ma et al., Nature 622,
 * 279 (2023). Rydberg quantum defects: Li et al., PRA 67, 052502 (2003) for
 * Rb, Weber and Sansonetti, PRA 35, 4650 (1987) for Cs; Yb and Sr triplet
 * series values are approximate. Rydberg radiative lifetime parameters: Beterov
 * et al., PRA 79, 052504 (2009), tau = tau0 (n*)^alpha at zero temperature.
 */
export const ATOMS: Record<AtomId, AtomConst> = {
  rb87: {
    id: "rb87",
    symbol: "87Rb",
    massAmu: 86.909180527,
    nuclearSpin: 1.5,
    lines: [
      { label: "D2", wavelengthNm: 780.241209686, gammaMhz: 6.0666, weight: 2 / 3 },
      { label: "D1", wavelengthNm: 794.97885, gammaMhz: 5.746, weight: 1 / 3 },
    ],
    coolingLine: 0,
    hyperfineGhz: 6.834682610904,
    abundance: 0.2783,
    excitedGapMhz: 266.65,
    rydberg: { series: "nS1/2", quantumDefect: 3.1311804, lifetimeTau0Ns: 1.43, lifetimeExponent: 2.94, fromLabel: "5P3/2", fromCm1: 12816.545, ionizationCm1: 33690.81 },
  },
  cs133: {
    id: "cs133",
    symbol: "133Cs",
    massAmu: 132.905451933,
    nuclearSpin: 3.5,
    lines: [
      { label: "D2", wavelengthNm: 852.34727582, gammaMhz: 5.2227, weight: 2 / 3 },
      { label: "D1", wavelengthNm: 894.59295986, gammaMhz: 4.5612, weight: 1 / 3 },
    ],
    coolingLine: 0,
    hyperfineGhz: 9.19263177,
    abundance: 1,
    excitedGapMhz: 201.29,
    rydberg: { series: "nS1/2", quantumDefect: 4.0493532, lifetimeTau0Ns: 1.43, lifetimeExponent: 2.96, fromLabel: "6P3/2", fromCm1: 11732.307, ionizationCm1: 31406.468 },
  },
  yb171: {
    id: "yb171",
    symbol: "171Yb",
    massAmu: 170.936325,
    nuclearSpin: 0.5,
    lines: [
      { label: "1S0 to 1P1", wavelengthNm: 398.911, gammaMhz: 28.9, weight: 1 },
      { label: "1S0 to 3P1", wavelengthNm: 555.802, gammaMhz: 0.182, weight: 1 },
    ],
    coolingLine: 1,
    hyperfineGhz: 0,
    abundance: 0.1431,
    excitedGapMhz: 0,
    rydberg: { series: "nS 3S1", quantumDefect: 4.4, lifetimeTau0Ns: 1.4, lifetimeExponent: 3.0, fromLabel: "6s6p 3P0", fromCm1: 17288.439, ionizationCm1: 50443.07 },
  },
  sr88: {
    id: "sr88",
    symbol: "88Sr",
    massAmu: 87.9056,
    nuclearSpin: 0,
    lines: [
      { label: "1S0 to 1P1", wavelengthNm: 460.862, gammaMhz: 32.0, weight: 1 },
      { label: "1S0 to 3P1", wavelengthNm: 689.449, gammaMhz: 0.00748, weight: 1 },
    ],
    coolingLine: 1,
    hyperfineGhz: 0,
    abundance: 0.8258,
    excitedGapMhz: 0,
    rydberg: { series: "nS 3S1", quantumDefect: 3.37, lifetimeTau0Ns: 1.4, lifetimeExponent: 3.0, fromLabel: "5s5p 3P0", fromCm1: 14317.507, ionizationCm1: 45932.2 },
  },
};

export const ATOM_IDS = Object.keys(ATOMS) as AtomId[];

/** Default species. */
export const DEFAULT_ATOM: AtomId = "rb87";

/**
 * Optical tweezer. 800 to 1064 nm red-detuned light focused by a high-NA
 * objective. Waist near 0.9 micrometers and depth near 1 mK are typical of
 * rubidium arrays (Endres et al., Science 354, 1024 (2016); Barredo et al.,
 * Science 354, 1021 (2016)). 850 nm is a common default because it is far
 * enough from the D lines for low scattering and still bright with common
 * Ti:sapphire and diode sources.
 */
export const TWEEZER = {
  wavelengthNm: 850,
  wavelengthRangeNm: [800, 1064] as [number, number],
  waistM: 0.9 * um,
  waistRangeM: [0.5 * um, 2 * um] as [number, number],
  /** Trap depth the default power is chosen for, K (as U / kB). */
  depthK: 1e-3,
  depthRangeK: [0.1e-3, 3e-3] as [number, number],
  /** Atom temperature after cooling, K. */
  temperatureK: 10e-6,
  temperatureRangeK: [1e-6, 200e-6] as [number, number],
  /** Objective numerical aperture. */
  na: 0.6,
  naRange: [0.3, 0.8] as [number, number],
} as const;

/**
 * Magneto-optical trap. Detuning of 2 to 3 linewidths, 10 to 20 G/cm gradient
 * and about 1 cm beams are standard for rubidium (Metcalf and van der Straten,
 * Laser Cooling and Trapping, 1999; Steck data).
 */
export const MOT = {
  detuningOverGamma: -2.5,
  detuningRange: [-6, -0.5] as [number, number],
  /** Saturation intensity ratio per beam, I / Isat. */
  saturationPerBeam: 1.5,
  saturationRange: [0.2, 6] as [number, number],
  /** Axial field gradient, G/cm. */
  gradientGaussPerCm: 12,
  gradientRange: [2, 30] as [number, number],
  beamRadiusM: 0.01,
  /** Alkali vapor partial pressure in the cell during loading, mbar (dispenser running). */
  vaporPressureMbar: 1e-9,
  vaporRange: [1e-11, 1e-7] as [number, number],
  /** Cell temperature, K. */
  temperatureK: 300,
  /** Residual-gas pressure that sets the MOT lifetime, mbar. */
  backgroundMbar: 1e-10,
  /** Capture cross section scale that sets the loading rate prefactor. */
  loadingTimeS: 5,
  /** Compressed MOT: detuning and gradient raised for a few ms. */
  compressed: { detuningOverGamma: -5, gradientGaussPerCm: 25, durationS: 20e-3 },
} as const;

/**
 * Sub-Doppler stage. Polarization gradient cooling and D1 gray molasses
 * reach roughly 10 microkelvin (Dalibard and Cohen-Tannoudji, JOSA B 6,
 * 2023 (1989); Rosi et al., Sci. Rep. 8, 1301 (2018); Salomon et al.,
 * EPL 104, 63002 (2013)).
 */
export const SUBDOPPLER = {
  /** Polarization gradient cooling, lin-perp-lin: k_B T = c hbar Omega^2 / |delta|, c = 1/8 (Dalibard and Cohen-Tannoudji 1989). */
  pgc: { detuningOverGamma: -8, saturationPerBeam: 1, coefficient: 1 / 8 },
  /** D1 gray molasses on the blue side of F=2 to F'=2: a smaller coefficient, same scaling. */
  gray: { detuningOverGamma: 6, saturationPerBeam: 1, coefficient: 1 / 16 },
  /** Sub-Doppler temperatures do not fall below about ten recoil temperatures in this model. */
  floorInRecoils: 10,
  durationS: 10e-3,
  /** Raman sideband cooling in the tweezer. */
  sideband: { durationS: 5e-3, quenchLinewidthHz: 30e3, rabiHz: 50e3 },
} as const;

/**
 * Loading and rearrangement. Light-assisted collisions limit the loading of
 * each tweezer to 0 or 1 atoms with probability about one half (Schlosser et
 * al., Nature 411, 1024 (2001)). Enhanced loading by blue-detuned light
 * reaches 80 to 90 percent (Brown et al., PRX 9, 011057 (2019)). Move losses
 * of 0.1 to 1 percent per move and tweezer speeds of order 0.1 micrometer per
 * microsecond are reported in Endres 2016 and Barredo 2016.
 */
export const LOADING = {
  /** Mean number of atoms the cloud would load per site without collisions. */
  meanAtoms: 1.5,
  /** Collisional blockade: pair loss makes the fill probability at most one half. */
  fillLimit: 0.5,
  enhancedFill: 0.85,
  /** Loading time, s. */
  durationS: 0.1,
} as const;

export const ARRAY = {
  /** Default array geometry and sizes. */
  geometry: "square" as const,
  rows: 5,
  cols: 5,
  spacingM: 4 * um,
  spacingRangeM: [2 * um, 10 * um] as [number, number],
  /** Largest array the 3D view instantiates. */
  maxSites: 4096,
} as const;

export const REARRANGE = {
  /** Time to move one atom by one site at the default spacing, s. */
  hopTimeS: 100e-6,
  /** Probability to lose an atom in one move (pick up, carry, drop), per move. */
  moveLoss: 0.002,
  /** Extra loss per lattice spacing travelled. */
  hopLoss: 0.0003,
  /** Time to ramp a transport tweezer up and down around a move, s. */
  pickDropS: 40e-6,
  /** Loss in the imaging step used to find the atoms, per atom. */
  imagingLoss: 0.01,
  /** Time of one rearrangement image, s. */
  imageTimeS: 10e-3,
  /** AOD frequency tones the row and column sweeps can address at once. */
  maxTones: 64,
  /** Rearrangement cycles allowed. */
  maxCycles: 3,
} as const;

/**
 * Rydberg physics. Two-photon excitation through 5P3/2 with about 1 GHz
 * intermediate detuning, an effective two-photon Rabi frequency of a few MHz,
 * and 70S as the Rydberg state follow Levine et al., PRL 123, 170503 (2019)
 * and Evered et al., Nature 622, 268 (2023).
 */
export const RYDBERG = {
  n: 70,
  nRange: [30, 100] as [number, number],
  /** Effective Rabi frequency Omega / 2 pi, Hz. */
  rabiHz: 4 * MHz,
  rabiRangeHz: [0.5 * MHz, 15 * MHz] as [number, number],
  /** Lower and upper leg Rabi frequencies / 2 pi for the two-photon drive, Hz. */
  lowerRabiHz: 120 * MHz,
  upperRabiHz: 66 * MHz,
  /** Intermediate state detuning / 2 pi, Hz. */
  intermediateDetuningHz: 1e9,
  temperatureK: 300,
  /** 4 K cell variant temperature. */
  cryoTemperatureK: 4,
  /** Doppler dephasing: effective wavevector of the two-photon drive, 1/m (counter-propagating 780 and 480 nm). */
  keffPerM: 2 * Math.PI * (1 / 480e-9 - 1 / 780.24e-9),
  /** Distance between the two atoms of the demonstration gate, m. */
  gatePairSpacingM: 3 * um,
} as const;

/**
 * Approximate van der Waals coefficients, |C6| / h in GHz micrometer^6, for
 * nS pair states, with the n^11 scaling the code applies for other n. Values
 * are approximate (the rubidium anchor follows Saffman, Walker and Molmer,
 * Rev. Mod. Phys. 82, 2313 (2010) and the ARC package, Sibalic et al., Comput.
 * Phys. Commun. 220, 319 (2017), to within tens of percent; the other species are order-of-magnitude). All nS
 * pairs are treated as repulsive. Use for scaling and blockade geometry, not
 * for quantitative predictions at a particular n.
 */
export const C6_TABLE: Record<AtomId, { n: number; c6GhzUm6: number; confidence: "approximate" | "order of magnitude" }> = {
  rb87: { n: 70, c6GhzUm6: 860, confidence: "approximate" },
  cs133: { n: 70, c6GhzUm6: 1100, confidence: "order of magnitude" },
  yb171: { n: 74, c6GhzUm6: 400, confidence: "order of magnitude" },
  sr88: { n: 61, c6GhzUm6: 150, confidence: "order of magnitude" },
};

/** Qubit control. Hyperfine clock qubit with a few gauss quantisation field. */
export const QUBIT = {
  fieldGauss: 3,
  fieldRangeGauss: [0.5, 15] as [number, number],
  /** Global microwave Rabi frequency, Hz. */
  microwaveRabiHz: 20e3,
  /** Raman or local-addressing single-qubit Rabi frequency, Hz. */
  ramanRabiHz: 500e3,
  rabiRangeHz: [5e3, 1e6] as [number, number],
  detuningRangeHz: [-200e3, 200e3] as [number, number],
  ramseyMaxS: 6e-3,
  /** Fast dephasing rate from laser phase and fast field noise, 1/s. */
  gammaPhi: 0.2,
  /** Magnetic noise, gauss rms. */
  fieldNoiseGauss: 1e-3,
  fieldNoiseRangeGauss: [1e-5, 1e-1] as [number, number],
} as const;

/** Fluorescence imaging. High-NA objective, about 5 percent overall detection efficiency. */
export const IMAGING = {
  detector: "scmos" as "scmos" | "emccd",
  exposureS: 20e-3,
  exposureRangeS: [2e-3, 60e-3] as [number, number],
  /** Scattered photon rate per atom while imaging in PGC light, 1/s. */
  scatterRate: 3e5,
  /** Overall detection efficiency: solid angle, optics and quantum efficiency. */
  efficiency: 0.05,
  efficiencyRange: [0.005, 0.2] as [number, number],
  /** Background counts per site per exposure. */
  background: 3,
  /** sCMOS read noise, electrons rms; EMCCD has about unity effective read noise after gain. */
  readNoiseElectrons: 1.5,
  emccdReadNoise: 0.2,
  /** Probability to lose an atom per second of imaging at the default scatter rate (heating out of 1 mK tweezers). */
  lossPerSecond: 0.3,
  pushOutFidelity: 0.998,
} as const;

/** Vacuum. */
export const VACUUM = {
  pressureMbar: 1e-11,
  pressureRangeMbar: [1e-12, 1e-8] as [number, number],
  temperatureK: 300,
  /** Pressure in the 4 K cell variant. */
  cryoPressureMbar: 1e-13,
  /** Lifetime scale: a 1 mK tweezer at 1e-11 mbar room-temperature gas holds an atom for tens of seconds. */
  lifetimeAnchorS: 50,
  anchorDepthK: 1e-3,
} as const;

/** Zoned architecture and circuit scheduling. */
export const CIRCUIT = {
  maxQubits: 10,
  /** Optical pumping into the qubit state at the start of a shot, s. */
  initS: 100e-6,
  /** Atoms the AOD pair moves in one parallel batch. */
  moveBatch: 16,
  /** Rydberg CCZ pulse is longer than CZ because three atoms share the excitation, s. */
  cczS: 0.7e-6,
  /** Entangling zone width, m, and the margin of the pair pitch over the blockade radius. */
  zoneWidthM: 400e-6,
  pitchMargin: 1.1,
  shots: 500,
  seed: 20260101,
  /** Single-qubit gate times, s: global microwave or Raman, and locally addressed. */
  globalPulseS: 50e-6,
  localPulseS: 2e-6,
  /** Move between zones, s. */
  zoneMoveS: 200e-6,
  /** Mid-circuit measurement of an ancilla: image plus cleanup, s. */
  measureS: 1e-3,
  /** Rydberg CZ pulse duration, s (about 7.6 / Omega for the optimal pulse). */
  czS: 0.4e-6,
  zones: { storageSpacingM: 6 * um, entangleSpacingM: 3 * um, zoneGapM: 30 * um },
} as const;

/** Error budget inputs beyond those above. */
export const NOISE = {
  intensity: 0.005,
  intensityRange: [0, 0.05] as [number, number],
  /** Rydberg laser phase noise: servo-bump integrated, relative. */
  phase: 0.002,
  phaseRange: [0, 0.05] as [number, number],
  /** Timing error on the pulse, relative to the gate time. */
  timing: 0.002,
  timingRange: [0, 0.05] as [number, number],
  /** Beam position crosstalk: addressing waist and distance in units of the waist. */
  crosstalk: 1e-4,
} as const;

/** Scaling references. */
export const SCALING = {
  /** Peak power per tweezer for the default depth, estimated in code. */
  laserPowerW: 20,
  /** Objective field of view diameter, m (about 0.5 mm for NA 0.5 to 0.7 objectives that stay diffraction-limited). */
  fieldOfViewM: 0.5e-3,
  /** SLM pixels along one side, and pixel pitch, m. */
  slmPixels: 1024,
  slmPitchM: 12.5e-6,
  /** AOD: maximum number of resolvable spots along one axis (time-bandwidth product). */
  aodSpotsPerAxis: 64,
  /** Demonstrated reference points. */
  reference: {
    arraySizeLarge: 6100,
    twoQubitFidelity: 0.995,
  },
} as const;

/**
 * Analog mode: a programmable Omega(t), Delta(t) sweep on a chain or a
 * lattice (Bernien et al., Nature 551, 579 (2017); Ebadi et al., Science 376,
 * 1209 (2022)).
 */
export const ANALOG = {
  omegaHz: 2 * MHz,
  omegaRangeHz: [0.5 * MHz, 6 * MHz] as [number, number],
  /** Largest detuning of the sweep in units of Omega. */
  deltaOverOmega: 2,
  deltaRange: [0.5, 6] as [number, number],
  durationUs: 4,
  durationRangeUs: [0.5, 12] as [number, number],
  /** Atoms of the default chain and the largest system solved. */
  atoms: 9,
  maxAtoms: 24,
  /** Largest system solved exactly in the full basis. */
  maxFullAtoms: 14,
  shots: 500,
} as const;

/** Defaults of the cooling stages after the MOT, from the SUBDOPPLER and MOT blocks. */
export const COOLING_STAGES = {
  cmot: { detuningOverGamma: MOT.compressed.detuningOverGamma, saturationPerBeam: 0.5, gradientGaussPerCm: MOT.compressed.gradientGaussPerCm, durationMs: MOT.compressed.durationS * 1e3 },
  pgc: { detuningOverGamma: SUBDOPPLER.pgc.detuningOverGamma, saturationPerBeam: SUBDOPPLER.pgc.saturationPerBeam, durationMs: SUBDOPPLER.durationS * 1e3 },
  gray: { detuningOverGamma: SUBDOPPLER.gray.detuningOverGamma, saturationPerBeam: SUBDOPPLER.gray.saturationPerBeam, durationMs: SUBDOPPLER.durationS * 1e3 },
  /** Temperature of the vapor before capture, K. */
  startTemperatureK: 300,
} as const;
