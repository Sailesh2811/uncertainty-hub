import type { LaserId } from "./lasers";

/**
 * Atomic data for each ion species: masses, level structure, transitions,
 * decay branching, and which laser drives which transition. Everything the
 * level diagram, the cooling model and the Lamb-Dicke parameter need.
 *
 * Sources: Olmschenk et al., PRA 76, 052314 (2007) for 171Yb+; Roos, PhD
 * thesis, Innsbruck (2000) and Hempel, PhD thesis, Innsbruck (2014) for 40Ca+;
 * Dietrich et al., PRA 81, 032516 (2010) and Fisher et al. for Ba+;
 * Safronova and Safronova, PRA 83, 012503 (2011) for lifetimes; NIST Atomic
 * Spectra Database for level energies (diagram scale only, rounded).
 * Level energies are approximate and used only to place levels vertically.
 */

export type SpeciesId = "yb171" | "ca40" | "ba138" | "ba137" | "sr88";

export type Sublevel = {
  id: string;
  label: string;
  /** Offset within the manifold, GHz. */
  offsetGhz: number;
};

export type Level = {
  id: string;
  /** Spectroscopic label, for example 2S1/2. */
  label: string;
  /** Diagram column. */
  column: "S" | "P" | "D" | "F" | "virtual";
  /** Level energy above the ground level, cm^-1 (rounded). */
  energyCm: number;
  lifetime?: string;
  sublevels?: Sublevel[];
  virtual?: boolean;
};

export type TransitionRole = "cooling" | "detection" | "repump" | "qubit" | "raman" | "pumping" | "quench" | "microwave";

export type Transition = {
  id: string;
  label: string;
  from: string;
  to: string;
  fromSub?: string;
  toSub?: string;
  laser: LaserId;
  role: TransitionRole;
  /** Natural linewidth of the transition (decay rate of the upper level), MHz. */
  linewidthMHz?: number;
  /** Override text where the linewidth is better said in other units. */
  linewidthText?: string;
  purpose: string;
};

export type Branching = { from: string; to: string; fraction: number };

export type Species = {
  id: SpeciesId;
  symbol: string;
  element: string;
  massAmu: number;
  nuclearSpin: string;
  role: "qubit" | "coolant";
  /** One line on why the species is used. */
  why: string;
  qubit: {
    kind: "hyperfine clock" | "optical" | "hyperfine" | "Zeeman";
    description: string;
    /** Qubit |0> and |1> as written on screen. */
    zero: string;
    one: string;
    frequencyGHz?: number;
    wavelengthNm?: number;
    /** Which logical state is bright under detection light. */
    bright: "zero" | "one";
    /** First-order field sensitivity statement. */
    fieldSensitivity: string;
  };
  gate: {
    kind: "raman" | "optical" | "microwave";
    laser: LaserId | null;
    /** Wavelength that sets the Lamb-Dicke parameter, m. */
    wavelengthM: number;
    /** Effective wavevector projection on the trap axis, in units of 2 pi / wavelength. */
    projection: number;
    note: string;
  };
  cooling: {
    transition: string;
    laser: LaserId;
    wavelengthNm: number;
    gammaMHz: number;
    /** Probability that a P decay lands in the metastable D level. */
    branchingToD: number;
    repump: LaserId | null;
  };
  photoionisation: { lasers: LaserId[]; description: string };
  levels: Level[];
  transitions: Transition[];
  branching: Branching[];
  notes: string[];
};

const YB171: Species = {
  id: "yb171",
  symbol: "171Yb+",
  element: "Ytterbium",
  massAmu: 170.936,
  nuclearSpin: "1/2",
  role: "qubit",
  why: "A nuclear spin of one half gives a hyperfine clock qubit with no first-order magnetic field sensitivity, and every laser it needs is a convenient diode or doubled diode.",
  qubit: {
    kind: "hyperfine clock",
    description: "The 12.6428 GHz splitting of the 2S1/2 ground state, between F=0 and F=1, both with mF=0.",
    zero: "2S1/2 F=0, mF=0",
    one: "2S1/2 F=1, mF=0",
    frequencyGHz: 12.6428,
    bright: "one",
    fieldSensitivity: "Second order: 310.8 Hz per gauss squared. The mF=±1 states are first order at 1.4 MHz per gauss.",
  },
  gate: {
    kind: "raman",
    laser: "raman-355",
    wavelengthM: 355e-9,
    projection: Math.SQRT2,
    note: "Two 355 nm beams crossed at 90 degrees. Their difference frequency spans the 12.6 GHz gap, so a single mode-locked laser provides both. The momentum kick is the difference of the two wavevectors.",
  },
  cooling: {
    transition: "yb-cool",
    laser: "cool-369",
    wavelengthNm: 369.5,
    gammaMHz: 19.6,
    branchingToD: 0.005,
    repump: "repump-935",
  },
  photoionisation: {
    lasers: ["pi-399", "ionise-369"],
    description: "A 398.9 nm photon takes neutral ytterbium from 1S0 to 1P1. A second photon at 369.5 nm or shorter lifts the electron over the ionization threshold.",
  },
  levels: [
    {
      id: "S1/2",
      label: "2S1/2",
      column: "S",
      energyCm: 0,
      sublevels: [
        { id: "S-F0", label: "F=0", offsetGhz: 0 },
        { id: "S-F1", label: "F=1", offsetGhz: 12.6428 },
      ],
    },
    {
      id: "P1/2",
      label: "2P1/2",
      column: "P",
      energyCm: 27062,
      lifetime: "8.1 ns",
      sublevels: [
        { id: "P-F0", label: "F=0", offsetGhz: 0 },
        { id: "P-F1", label: "F=1", offsetGhz: 2.105 },
      ],
    },
    {
      id: "D3/2",
      label: "2D3/2",
      column: "D",
      energyCm: 22961,
      lifetime: "52.7 ms",
      sublevels: [
        { id: "D-F1", label: "F=1", offsetGhz: 0 },
        { id: "D-F2", label: "F=2", offsetGhz: 0.86 },
      ],
    },
    { id: "D[3/2]1/2", label: "3[3/2]1/2", column: "P", energyCm: 33654, lifetime: "37 ns" },
    { id: "F7/2", label: "2F7/2", column: "F", energyCm: 21419, lifetime: "years" },
    { id: "virtual", label: "Virtual level", column: "virtual", energyCm: 27062 + 1100, virtual: true },
  ],
  transitions: [
    {
      id: "yb-cool",
      label: "S1/2 to P1/2, cycling",
      from: "S1/2",
      to: "P1/2",
      fromSub: "S-F1",
      toSub: "P-F0",
      laser: "cool-369",
      role: "cooling",
      linewidthMHz: 19.6,
      purpose: "Doppler cooling and state detection. From F=1 the light can only excite F'=0, which decays only back to F=1, so the ion cycles and scatters millions of photons a second. The F=0 state is far off resonance and stays dark.",
    },
    {
      id: "yb-detect",
      label: "Detection on the cycling line",
      from: "S1/2",
      to: "P1/2",
      fromSub: "S-F1",
      toSub: "P-F0",
      laser: "cool-369",
      role: "detection",
      linewidthMHz: 19.6,
      purpose: "The same light, tuned to resonance and shone for a few hundred microseconds. Bright means qubit state 1, dark means 0.",
    },
    {
      id: "yb-pump",
      label: "Optical pumping into F=0",
      from: "S1/2",
      to: "P1/2",
      fromSub: "S-F1",
      toSub: "P-F1",
      laser: "cool-369",
      role: "pumping",
      linewidthMHz: 19.6,
      purpose: "A 2.1 GHz sideband on the 369.5 nm light lifts F=1 to the F'=1 level, which can decay into F=0. F=0 has no resonant light, so the ion ends up there with about 99.9 percent probability. This is state preparation.",
    },
    {
      id: "yb-cool-repump",
      label: "F=0 repump during cooling",
      from: "S1/2",
      to: "P1/2",
      fromSub: "S-F0",
      toSub: "P-F1",
      laser: "cool-369",
      role: "repump",
      linewidthMHz: 19.6,
      purpose: "Off-resonant excitation sometimes drops the ion into F=0. A 14.7 GHz sideband on the cooling beam puts it back so cooling continues.",
    },
    {
      id: "yb-repump",
      label: "D3/2 repump",
      from: "D3/2",
      to: "D[3/2]1/2",
      laser: "repump-935",
      role: "repump",
      linewidthMHz: 4.2,
      purpose: "About one in 200 excitations decays to the long-lived 2D3/2 level. The 935 nm laser lifts the ion from there to a short-lived level that decays back to 2S1/2. Without it the ion goes dark within milliseconds. A 3.07 GHz sideband covers both hyperfine levels.",
    },
    {
      id: "yb-raman-a",
      label: "Raman beam 1",
      from: "S1/2",
      to: "virtual",
      fromSub: "S-F0",
      laser: "raman-355",
      role: "raman",
      linewidthText: "Detuned about 33 THz",
      purpose: "One of the two 355 nm beams. Alone it does nothing useful, because it is far from every level.",
    },
    {
      id: "yb-raman-b",
      label: "Raman beam 2",
      from: "S1/2",
      to: "virtual",
      fromSub: "S-F1",
      laser: "raman-355",
      role: "raman",
      linewidthText: "Detuned about 33 THz",
      purpose: "The second beam. When the two differ in frequency by 12.6428 GHz they drive F=0 to F=1 together, through the virtual level, with almost no real excitation.",
    },
    {
      id: "yb-microwave",
      label: "Hyperfine qubit transition",
      from: "S1/2",
      to: "S1/2",
      fromSub: "S-F0",
      toSub: "S-F1",
      laser: "microwave",
      role: "microwave",
      linewidthText: "Limited by coherence, seconds or longer",
      purpose: "Direct microwave driving of the qubit. Highly reliable and cheap, but it cannot address one ion in a chain and has no momentum kick, so it does not couple to motion.",
    },
  ],
  branching: [
    { from: "P1/2", to: "S1/2", fraction: 0.995 },
    { from: "P1/2", to: "D3/2", fraction: 0.005 },
  ],
  notes: [
    "The 2F7/2 level is reached by collisions or off-resonant excitation. It lives for years, so an ion that falls in must be cleared with a 638 nm laser.",
    "Isotope 174Yb+ has no nuclear spin and no hyperfine structure. It is used for Zeeman qubits and as a cooling partner.",
  ],
};

const CA40: Species = {
  id: "ca40",
  symbol: "40Ca+",
  element: "Calcium",
  massAmu: 39.9626,
  nuclearSpin: "0",
  role: "qubit",
  why: "An optical qubit between the ground state and a long-lived D level, driven directly by one narrow laser, with lasers all within reach of diodes.",
  qubit: {
    kind: "optical",
    description: "The S1/2 to D5/2 quadrupole transition at 729 nm. The excited state lives for 1.17 seconds.",
    zero: "S1/2 mJ=-1/2",
    one: "D5/2 mJ=-1/2",
    wavelengthNm: 729.147,
    bright: "zero",
    fieldSensitivity: "First order, a few MHz per gauss. Needs magnetic shielding and a laser stable below 1 Hz.",
  },
  gate: {
    kind: "optical",
    laser: "qubit-729",
    wavelengthM: 729.147e-9,
    projection: 1,
    note: "A single 729 nm beam along the trap axis. The optical wavelength is long, so the Lamb-Dicke parameter is small for a given frequency, but the transition is narrow enough to resolve the motional sidebands directly.",
  },
  cooling: {
    transition: "ca-cool",
    laser: "cool-397",
    wavelengthNm: 396.847,
    gammaMHz: 22.4,
    branchingToD: 0.0653,
    repump: "repump-866",
  },
  photoionisation: {
    lasers: ["pi-422"],
    description: "A 422.7 nm photon excites neutral calcium from 4s2 1S0 to 4s4p 1P1, and a violet photon near 375 nm or 389 nm ionizes it.",
  },
  levels: [
    { id: "S1/2", label: "4S1/2", column: "S", energyCm: 0 },
    { id: "P1/2", label: "4P1/2", column: "P", energyCm: 25191, lifetime: "7.1 ns" },
    { id: "P3/2", label: "4P3/2", column: "P", energyCm: 25414, lifetime: "6.9 ns" },
    { id: "D3/2", label: "3D3/2", column: "D", energyCm: 13650, lifetime: "1.2 s" },
    { id: "D5/2", label: "3D5/2", column: "D", energyCm: 13711, lifetime: "1.17 s" },
  ],
  transitions: [
    {
      id: "ca-cool",
      label: "S1/2 to P1/2",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-397",
      role: "cooling",
      linewidthMHz: 22.4,
      purpose: "Doppler cooling and detection. A single dipole transition, so detection light scatters when the ion is in S1/2 and nothing when it has been shelved to D5/2.",
    },
    {
      id: "ca-repump-866",
      label: "D3/2 to P1/2",
      from: "D3/2",
      to: "P1/2",
      laser: "repump-866",
      role: "repump",
      linewidthMHz: 22.4,
      purpose: "About 6.5 percent of decays from P1/2 go to D3/2. The 866 nm laser clears them so the cycle keeps running.",
    },
    {
      id: "ca-qubit",
      label: "Optical qubit",
      from: "S1/2",
      to: "D5/2",
      laser: "qubit-729",
      role: "qubit",
      linewidthText: "0.14 Hz natural linewidth",
      purpose: "Qubit rotations and the sideband transitions used for cooling and entangling gates, in a single narrow laser line.",
    },
    {
      id: "ca-quench",
      label: "D5/2 to P3/2",
      from: "D5/2",
      to: "P3/2",
      laser: "quench-854",
      role: "quench",
      linewidthMHz: 23.1,
      purpose: "Empties D5/2 quickly by pumping it to P3/2, which decays to S1/2. Used to reset the qubit and during sideband cooling.",
    },
    {
      id: "ca-pump",
      label: "Optical pumping",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-397",
      role: "pumping",
      linewidthMHz: 22.4,
      purpose: "Circularly polarized 397 nm light along the magnetic field pumps the ion into one Zeeman sublevel of S1/2, the starting state of every experiment.",
    },
  ],
  branching: [
    { from: "P1/2", to: "S1/2", fraction: 0.9347 },
    { from: "P1/2", to: "D3/2", fraction: 0.0653 },
    { from: "P3/2", to: "S1/2", fraction: 0.9347 },
  ],
  notes: [
    "The D5/2 lifetime sets the ceiling on coherence, about 1.2 seconds, unless the qubit is encoded in two ground-state Zeeman levels instead.",
    "Ca+ pairs with Sr+ as a coolant: the Sr+ wavelengths do not touch the Ca+ transitions, so cooling the Sr+ ion leaves the qubit ion undisturbed.",
  ],
};

const BA138: Species = {
  id: "ba138",
  symbol: "138Ba+",
  element: "Barium",
  massAmu: 137.9052,
  nuclearSpin: "0",
  role: "qubit",
  why: "Visible-light cooling and detection, a heavy mass for slow motion, and both an optical and a Zeeman qubit option. Also the standard coolant for Yb+.",
  qubit: {
    kind: "Zeeman",
    description: "The two mJ=±1/2 levels of the ground state, split by a few MHz at a few gauss. An optical qubit to D5/2 at 1762 nm is the alternative.",
    zero: "S1/2 mJ=-1/2",
    one: "S1/2 mJ=+1/2",
    bright: "zero",
    fieldSensitivity: "First order, 2.8 MHz per gauss. Coherence needs a quiet field or dynamical decoupling.",
  },
  gate: {
    kind: "optical",
    laser: "qubit-1762",
    wavelengthM: 1762e-9,
    projection: 1,
    note: "In the optical qubit the 1762 nm beam resolves the sidebands. A Zeeman qubit would be driven by a Raman pair instead.",
  },
  cooling: {
    transition: "ba-cool",
    laser: "cool-493",
    wavelengthNm: 493.4,
    gammaMHz: 15.1,
    branchingToD: 0.244,
    repump: "repump-650",
  },
  photoionisation: {
    lasers: ["pi-553"],
    description: "A 553.5 nm photon excites neutral barium from 1S0 to 1P1, and a second violet photon ionizes it.",
  },
  levels: [
    { id: "S1/2", label: "6S1/2", column: "S", energyCm: 0 },
    { id: "P1/2", label: "6P1/2", column: "P", energyCm: 20262, lifetime: "7.9 ns" },
    { id: "D3/2", label: "5D3/2", column: "D", energyCm: 4874, lifetime: "80 s" },
    { id: "D5/2", label: "5D5/2", column: "D", energyCm: 5675, lifetime: "30 s" },
  ],
  transitions: [
    {
      id: "ba-cool",
      label: "S1/2 to P1/2",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-493",
      role: "cooling",
      linewidthMHz: 15.1,
      purpose: "Doppler cooling and detection in visible light, which is easier to handle than ultraviolet.",
    },
    {
      id: "ba-repump",
      label: "D3/2 to P1/2",
      from: "D3/2",
      to: "P1/2",
      laser: "repump-650",
      role: "repump",
      linewidthMHz: 15.1,
      purpose: "A quarter of P1/2 decays go to D3/2, so the repump is as essential as the cooling laser and must be on at all times.",
    },
    {
      id: "ba-qubit",
      label: "Optical qubit",
      from: "S1/2",
      to: "D5/2",
      laser: "qubit-1762",
      role: "qubit",
      linewidthText: "5 mHz natural linewidth",
      purpose: "The narrow quadrupole line, an alternative to the Zeeman qubit.",
    },
    {
      id: "ba-pump",
      label: "Optical pumping",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-493",
      role: "pumping",
      linewidthMHz: 15.1,
      purpose: "Circularly polarized 493 nm light pumps the ion into one Zeeman sublevel to prepare the qubit.",
    },
  ],
  branching: [
    { from: "P1/2", to: "S1/2", fraction: 0.756 },
    { from: "P1/2", to: "D3/2", fraction: 0.244 },
  ],
  notes: [
    "Ba+ is a common sympathetic coolant for Yb+. Its wavelengths are 120 nm or more from every Yb+ line, so scattered light from the coolant does not disturb the Yb+ qubit.",
  ],
};

const BA137: Species = {
  id: "ba137",
  symbol: "137Ba+",
  element: "Barium",
  massAmu: 136.9058,
  nuclearSpin: "3/2",
  role: "qubit",
  why: "A hyperfine clock qubit in a visible-wavelength ion. The extra hyperfine structure makes cooling and detection need sidebands, but the qubit is as protected as in Yb+.",
  qubit: {
    kind: "hyperfine clock",
    description: "The 8.0377 GHz splitting between F=1 and F=2 in the ground state, both with mF=0.",
    zero: "S1/2 F=1, mF=0",
    one: "S1/2 F=2, mF=0",
    frequencyGHz: 8.0377,
    bright: "one",
    fieldSensitivity: "Second order, 3.1 kHz per gauss squared. The mF=±1 states are first order.",
  },
  gate: {
    kind: "raman",
    laser: null,
    wavelengthM: 532e-9,
    projection: Math.SQRT2,
    note: "Raman beams near 532 nm, or microwave gradient gates that need no laser at all.",
  },
  cooling: {
    transition: "ba137-cool",
    laser: "cool-493",
    wavelengthNm: 493.4,
    gammaMHz: 15.1,
    branchingToD: 0.244,
    repump: "repump-650",
  },
  photoionisation: {
    lasers: ["pi-553"],
    description: "Isotope-selective: the first step at 553.5 nm is tuned to the 137Ba line, a few tens of MHz from 138Ba.",
  },
  levels: [
    {
      id: "S1/2",
      label: "6S1/2",
      column: "S",
      energyCm: 0,
      sublevels: [
        { id: "S-F1", label: "F=1", offsetGhz: 0 },
        { id: "S-F2", label: "F=2", offsetGhz: 8.0377 },
      ],
    },
    { id: "P1/2", label: "6P1/2", column: "P", energyCm: 20262, lifetime: "7.9 ns" },
    { id: "D3/2", label: "5D3/2", column: "D", energyCm: 4874, lifetime: "80 s" },
  ],
  transitions: [
    {
      id: "ba137-cool",
      label: "S1/2 to P1/2",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-493",
      role: "cooling",
      linewidthMHz: 15.1,
      purpose: "Cooling and detection, with sidebands to cover both ground hyperfine levels.",
    },
    {
      id: "ba137-repump",
      label: "D3/2 to P1/2",
      from: "D3/2",
      to: "P1/2",
      laser: "repump-650",
      role: "repump",
      linewidthMHz: 15.1,
      purpose: "Returns the ion from the metastable level.",
    },
    {
      id: "ba137-clock",
      label: "Hyperfine clock transition",
      from: "S1/2",
      to: "S1/2",
      fromSub: "S-F1",
      toSub: "S-F2",
      laser: "microwave",
      role: "microwave",
      linewidthText: "Coherence-limited",
      purpose: "Microwave or Raman driving of the clock qubit.",
    },
    {
      id: "ba137-pump",
      label: "Optical pumping",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-493",
      role: "pumping",
      linewidthMHz: 15.1,
      purpose: "493 nm light with a sideband that leaves one clock state dark pumps the ion into F=1, mF=0 or F=2, mF=0.",
    },
  ],
  branching: [
    { from: "P1/2", to: "S1/2", fraction: 0.756 },
    { from: "P1/2", to: "D3/2", fraction: 0.244 },
  ],
  notes: ["The nuclear spin of 3/2 gives sixteen ground-state sublevels to keep track of, which is why the beams carry sidebands."],
};

const SR88: Species = {
  id: "sr88",
  symbol: "88Sr+",
  element: "Strontium",
  massAmu: 87.9056,
  nuclearSpin: "0",
  role: "coolant",
  why: "Used to cool calcium crystals. Its wavelengths are far from every Ca+ line, so scattering from the coolant does not disturb Ca+ qubits.",
  qubit: {
    kind: "optical",
    description: "The S1/2 to D5/2 line at 674 nm, similar to Ca+ but not normally used as the qubit when it serves as a coolant.",
    zero: "S1/2 mJ=-1/2",
    one: "D5/2 mJ=-1/2",
    wavelengthNm: 674,
    bright: "zero",
    fieldSensitivity: "First order.",
  },
  gate: {
    kind: "optical",
    laser: "qubit-674",
    wavelengthM: 674e-9,
    projection: 1,
    note: "Sr+ is a qubit ion in some labs and a coolant in others.",
  },
  cooling: {
    transition: "sr-cool",
    laser: "cool-422",
    wavelengthNm: 421.67,
    gammaMHz: 20.2,
    branchingToD: 0.0725,
    repump: "repump-1092",
  },
  photoionisation: {
    lasers: [],
    description: "Two-photon photoionization of neutral strontium with 461 nm and a violet laser.",
  },
  levels: [
    { id: "S1/2", label: "5S1/2", column: "S", energyCm: 0 },
    { id: "P1/2", label: "5P1/2", column: "P", energyCm: 23715, lifetime: "7.4 ns" },
    { id: "D3/2", label: "4D3/2", column: "D", energyCm: 14556, lifetime: "0.4 s" },
    { id: "D5/2", label: "4D5/2", column: "D", energyCm: 14836, lifetime: "0.4 s" },
  ],
  transitions: [
    {
      id: "sr-cool",
      label: "S1/2 to P1/2",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-422",
      role: "cooling",
      linewidthMHz: 20.2,
      purpose: "Doppler cooling of the coolant ion.",
    },
    {
      id: "sr-repump",
      label: "D3/2 to P1/2",
      from: "D3/2",
      to: "P1/2",
      laser: "repump-1092",
      role: "repump",
      linewidthMHz: 20.2,
      purpose: "Returns the ion from the metastable level.",
    },
    {
      id: "sr-pump",
      label: "Optical pumping",
      from: "S1/2",
      to: "P1/2",
      laser: "cool-422",
      role: "pumping",
      linewidthMHz: 20.2,
      purpose: "Circularly polarized 422 nm light pumps the ion into one Zeeman sublevel.",
    },
    {
      id: "sr-qubit",
      label: "Optical qubit",
      from: "S1/2",
      to: "D5/2",
      laser: "qubit-674",
      role: "qubit",
      linewidthText: "0.4 Hz natural linewidth",
      purpose: "The narrow quadrupole line, used for the qubit when strontium is a qubit ion rather than a coolant.",
    },
  ],
  branching: [
    { from: "P1/2", to: "S1/2", fraction: 0.9275 },
    { from: "P1/2", to: "D3/2", fraction: 0.0725 },
  ],
  notes: ["Strontium is 88 amu, less than half the mass of Yb+. Mixed chains need the mass-weighted modes of `physics/ionChain.ts`."],
};

export const SPECIES: Record<SpeciesId, Species> = {
  yb171: YB171,
  ca40: CA40,
  ba138: BA138,
  ba137: BA137,
  sr88: SR88,
};

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

export const species = (id: SpeciesId): Species => SPECIES[id];

/**
 * Coolant partners: the species whose lasers leave the qubit ion alone.
 * Yb+ is cooled by Ba+, Ca+ by Sr+.
 */
export const COOLANT_FOR: Partial<Record<SpeciesId, SpeciesId>> = {
  yb171: "ba138",
  ca40: "sr88",
  ba137: "ba138",
};

/** Lamb-Dicke effective wavevector, 1/m, for a species' entangling gate. */
export const gateWavevector = (s: Species) => ((2 * Math.PI) / s.gate.wavelengthM) * s.gate.projection;

/** The component in the atom stage that a transition role belongs to. */
export function transitionComponent(role: TransitionRole): string {
  switch (role) {
    case "cooling":
    case "detection":
      return "cooling-transition";
    case "repump":
    case "quench":
      return "repump-transition";
    case "pumping":
      return "pumping-transition";
    case "qubit":
    case "microwave":
      return "qubit-transition";
    case "raman":
      return "raman-transition";
  }
}
