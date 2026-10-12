import type { LaserId } from "./lasers";
import { ATOMS, ATOM_IDS, DEFAULT_ATOM, type AtomId } from "@lab-na/config/defaults";

/**
 * Atomic data for each species the machine can hold: level structure, the
 * transitions, and which laser drives which transition. Everything the level
 * diagram, the cooling model and the Rydberg model need beyond the numbers
 * in `config/defaults.ts` (masses, linewidths and wavelengths of the dipole
 * lines, hyperfine splittings and Rydberg series parameters live there so
 * the physics modules can read them).
 *
 * Sources: Steck, "Rubidium 87 D Line Data" (2019) and "Cesium D Line Data"
 * (2024) for the alkalis; Kozlov et al. and Safronova et al. for Yb and Sr
 * lifetimes; Madjarov et al., Nat. Phys. 16, 857 (2020) for Sr; Ma et al.,
 * Nature 622, 279 (2023) and Wu et al., Nat. Commun. 13, 4657 (2022) for the
 * Yb nuclear spin qubit and erasure conversion; NIST Atomic Spectra Database
 * for level energies. Level energies place levels vertically in the diagram
 * and are rounded. Rydberg levels sit within a fraction of a cm^-1 of the
 * ionization limit and are drawn on a broken axis.
 */

export type SpeciesId = AtomId;
export { ATOM_IDS, DEFAULT_ATOM };

export type Sublevel = {
  id: string;
  label: string;
  /** Offset within the manifold, GHz. */
  offsetGhz: number;
};

export type Level = {
  id: string;
  /** Spectroscopic label, for example 5S1/2. */
  label: string;
  /** Diagram column. */
  column: "S" | "P" | "metastable" | "intermediate" | "rydberg" | "virtual";
  /** Level energy above the ground level, cm^-1 (rounded). */
  energyCm: number;
  lifetime?: string;
  sublevels?: Sublevel[];
  virtual?: boolean;
};

export type TransitionRole =
  | "cooling"
  | "repump"
  | "pumping"
  | "d1"
  | "imaging"
  | "pushout"
  | "qubit"
  | "raman"
  | "rydberg-lower"
  | "rydberg-upper"
  | "rydberg"
  | "clock"
  | "erasure"
  | "tweezer";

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
  linewidthMhz?: number;
  /** Override text where the linewidth is better said in other units. */
  linewidthText?: string;
  purpose: string;
};

export type AtomSpecies = {
  id: AtomId;
  symbol: string;
  element: string;
  massAmu: number;
  nuclearSpin: string;
  /** One line on why the species is used. */
  why: string;
  qubit: {
    kind: "hyperfine clock" | "nuclear spin" | "optical clock";
    description: string;
    /** Qubit |0> and |1> as written on screen. */
    zero: string;
    one: string;
    frequencyGhz?: number;
    wavelengthNm?: number;
    fieldSensitivity: string;
  };
  cooling: { transition: string; laser: LaserId; wavelengthNm: number; gammaMhz: number; repump: LaserId | null };
  rydberg: {
    state: string;
    /** Principal quantum number of the default state. */
    n: number;
    /** Lasers of the excitation, lower leg first. Single-photon excitation lists one. */
    lasers: LaserId[];
    ladder: "two-photon" | "single-photon";
    note: string;
  };
  tweezer: { laser: LaserId; wavelengthNm: number; note: string };
  /** The idea of a magic wavelength for this species, in one place. */
  magic: string;
  /** Erasure conversion, where the species supports it. */
  erasure: string | null;
  levels: Level[];
  transitions: Transition[];
  notes: string[];
};

const RB87: AtomSpecies = {
  id: "rb87",
  symbol: "87Rb",
  element: "Rubidium",
  massAmu: ATOMS.rb87.massAmu,
  nuclearSpin: "3/2",
  why: "Every laser it needs is a cheap diode or a doubled diode, the 6.8 GHz clock splitting is easy to drive with microwaves, and tens of thousands of atoms are loaded in a few seconds from a dispenser.",
  qubit: {
    kind: "hyperfine clock",
    description: "The 6.834682 GHz splitting of the 5S1/2 ground state, between F=1 and F=2, both with mF=0.",
    zero: "5S1/2 F=1, mF=0",
    one: "5S1/2 F=2, mF=0",
    frequencyGhz: 6.834682,
    fieldSensitivity: "Second order: 575 Hz per gauss squared. The mF=±1 states are first order at 0.7 MHz per gauss.",
  },
  cooling: { transition: "rb-cool", laser: "cool-780", wavelengthNm: 780.24, gammaMhz: 6.07, repump: "repump-780" },
  rydberg: {
    state: "70S1/2",
    n: 70,
    lasers: ["ryd-780", "ryd-480"],
    ladder: "two-photon",
    note: "A 780 nm photon takes the atom to 5P3/2, detuned by about 1 GHz so the intermediate level is never populated, and a 480 nm photon completes the climb to 70S. An alternative ladder through 6P3/2 uses 420 nm and 1013 nm.",
  },
  tweezer: {
    laser: "tweezer-850",
    wavelengthNm: 850,
    note: "Red of both D lines, so the light shift pulls atoms into the focus. Between the lines near 790 nm the shift changes sign.",
  },
  magic: "For the 6.8 GHz hyperfine pair there is no wavelength where both states shift equally, because the two states differ by the hyperfine splitting over the detuning. The differential shift is a fraction of about 2 times 10 to the minus 4 of the trap depth, and it sets the dephasing time T2*. Cooling the atoms or using a trap that is shallower at the atom reduces it.",
  erasure: null,
  levels: [
    {
      id: "S1/2",
      label: "5S1/2",
      column: "S",
      energyCm: 0,
      sublevels: [
        { id: "S-F1", label: "F=1", offsetGhz: 0 },
        { id: "S-F2", label: "F=2", offsetGhz: 6.834682 },
      ],
    },
    {
      id: "P1/2",
      label: "5P1/2",
      column: "P",
      energyCm: 12579,
      lifetime: "27.7 ns",
      sublevels: [
        { id: "P12-F1", label: "F'=1", offsetGhz: 0 },
        { id: "P12-F2", label: "F'=2", offsetGhz: 0.8178 },
      ],
    },
    {
      id: "P3/2",
      label: "5P3/2",
      column: "P",
      energyCm: 12817,
      lifetime: "26.2 ns",
      sublevels: [
        { id: "P32-F0", label: "F'=0", offsetGhz: 0 },
        { id: "P32-F1", label: "F'=1", offsetGhz: 0.0722 },
        { id: "P32-F2", label: "F'=2", offsetGhz: 0.2299 },
        { id: "P32-F3", label: "F'=3", offsetGhz: 0.4968 },
      ],
    },
    { id: "6P3/2", label: "6P3/2", column: "intermediate", energyCm: 23793, lifetime: "120 ns" },
    { id: "nS", label: "70S1/2", column: "rydberg", energyCm: 33666, lifetime: "about 150 µs at 300 K" },
    { id: "virtual", label: "Virtual level, about 1 GHz below 5P3/2", column: "virtual", energyCm: 12817 - 0.033, virtual: true },
  ],
  transitions: [
    {
      id: "rb-cool",
      label: "F=2 to F'=3, cycling",
      from: "S1/2",
      to: "P3/2",
      fromSub: "S-F2",
      toSub: "P32-F3",
      laser: "cool-780",
      role: "cooling",
      linewidthMhz: 6.07,
      purpose: "Magneto-optical trapping and Doppler cooling. From F=2 circularly polarized light can only excite F'=3, which decays only back to F=2, so the atom scatters millions of photons a second without leaving the cycle.",
    },
    {
      id: "rb-repump",
      label: "F=1 to F'=2, repump",
      from: "S1/2",
      to: "P3/2",
      fromSub: "S-F1",
      toSub: "P32-F2",
      laser: "repump-780",
      role: "repump",
      linewidthMhz: 6.07,
      purpose: "Brings atoms back to the cycle. Light on F=2 to F'=3 is 267 MHz away from F'=2, but it still excites it about once in a thousand scatters, and F'=2 can decay to F=1, where the atom goes dark. The repump returns it.",
    },
    {
      id: "rb-image",
      label: "Imaging on the cycling line",
      from: "S1/2",
      to: "P3/2",
      fromSub: "S-F2",
      toSub: "P32-F3",
      laser: "image-780",
      role: "imaging",
      linewidthMhz: 6.07,
      purpose: "Fluorescence imaging. An atom in a tweezer scatters light for 10 to 30 ms while the camera counts photons; the light is tuned below resonance so it also cools, which keeps the atom in the trap.",
    },
    {
      id: "rb-pushout",
      label: "Push-out on F=2",
      from: "S1/2",
      to: "P3/2",
      fromSub: "S-F2",
      toSub: "P32-F3",
      laser: "pushout-780",
      role: "pushout",
      linewidthMhz: 6.07,
      purpose: "State-selective readout. A strong resonant pulse heats atoms in F=2 out of the trap within microseconds and leaves atoms in F=1 untouched, so the later image shows only atoms that were in F=1.",
    },
    {
      id: "rb-d1",
      label: "D1 gray molasses",
      from: "S1/2",
      to: "P1/2",
      fromSub: "S-F2",
      toSub: "P12-F2",
      laser: "d1-795",
      role: "d1",
      linewidthMhz: 5.75,
      purpose: "Sub-Doppler cooling. Light slightly above resonance on F=2 to F'=2 pumps atoms into dark states where they do not scatter, and moving atoms are pumped back to the bright state at the top of the potential hill, so they lose energy. It reaches about 10 µK and also loads tweezers better than a plain MOT.",
    },
    {
      id: "rb-pump",
      label: "Optical pumping to mF=0",
      from: "S1/2",
      to: "P3/2",
      fromSub: "S-F2",
      toSub: "P32-F2",
      laser: "pump-780",
      role: "pumping",
      linewidthMhz: 6.07,
      purpose: "State preparation. Pi-polarized light on F=2 to F'=2 cannot excite the mF=0 to mF'=0 transition, so every atom ends up in F=2, mF=0, the upper clock state, after a few scatters.",
    },
    {
      id: "rb-qubit",
      label: "6.8 GHz clock transition",
      from: "S1/2",
      to: "S1/2",
      fromSub: "S-F1",
      toSub: "S-F2",
      laser: "microwave",
      role: "qubit",
      linewidthText: "Hertz or below",
      purpose: "The qubit. A microwave field from a nearby antenna rotates every atom at once; a locally steered Raman beam can rotate one atom. The mF=0 states are insensitive to magnetic field to first order.",
    },
    {
      id: "rb-raman",
      label: "Raman beams near the D1 line",
      from: "S1/2",
      to: "S1/2",
      fromSub: "S-F1",
      toSub: "S-F2",
      laser: "raman-795",
      role: "raman",
      linewidthText: "Set by the detuning",
      purpose: "Single-qubit gates on chosen atoms. Two tones 6.8 GHz apart, detuned tens of GHz from the D1 line, drive the clock transition through a virtual level. A beam steered by an AOD addresses one atom at a time.",
    },
    {
      id: "rb-rydberg-lower",
      label: "Lower leg: 5S toward 5P3/2",
      from: "S1/2",
      to: "virtual",
      fromSub: "S-F2",
      laser: "ryd-780",
      role: "rydberg-lower",
      linewidthMhz: 6.07,
      purpose: "First step of the Rydberg excitation. The light is detuned about 1 GHz from the intermediate level, so the atom absorbs a 780 nm and a 480 nm photon together and the 5P3/2 level is almost never populated.",
    },
    {
      id: "rb-rydberg-upper",
      label: "Upper leg: 5P3/2 to 70S",
      from: "virtual",
      to: "nS",
      laser: "ryd-480",
      role: "rydberg-upper",
      linewidthText: "Rydberg level width of order 1 kHz",
      purpose: "Second step. The 480 nm beam is tightly focused on the array and carries most of the difficulty of the machine: it needs watts of power to reach a few MHz of two-photon Rabi frequency and a stable frequency to a few kHz.",
    },
    {
      id: "rb-alt-lower",
      label: "Alternative lower leg: 5S to 6P3/2",
      from: "S1/2",
      to: "6P3/2",
      laser: "ryd-420",
      role: "rydberg-lower",
      linewidthMhz: 1.5,
      purpose: "The alternative ladder uses 420 nm and 1013 nm through 6P3/2, which is narrower and allows a larger detuning at the same power, at the price of weaker dipole matrix elements.",
    },
    {
      id: "rb-alt-upper",
      label: "Alternative upper leg: 6P3/2 to 70S",
      from: "6P3/2",
      to: "nS",
      laser: "ryd-1013",
      role: "rydberg-upper",
      linewidthText: "Rydberg level width of order 1 kHz",
      purpose: "Infrared leg of the alternative ladder, available from high-power fiber amplifiers.",
    },
  ],
  notes: [
    "The default qubit uses the mF=0 states of the two hyperfine levels, which are first-order insensitive to magnetic field.",
    "A bias field of a few gauss defines the quantization axis and splits the Zeeman sublevels so optical pumping and Raman pulses can address them.",
  ],
};

const CS133: AtomSpecies = {
  id: "cs133",
  symbol: "133Cs",
  element: "Caesium",
  massAmu: ATOMS.cs133.massAmu,
  nuclearSpin: "7/2",
  why: "The 9.19 GHz clock splitting defines the second, and the cooling light is at 852 nm, where high-power amplifiers and ultralow-loss optics are easy to buy. Its larger mass and nuclear spin make the hyperfine structure richer.",
  qubit: {
    kind: "hyperfine clock",
    description: "The 9.192631770 GHz splitting of the 6S1/2 ground state, between F=3 and F=4, both with mF=0.",
    zero: "6S1/2 F=3, mF=0",
    one: "6S1/2 F=4, mF=0",
    frequencyGhz: 9.19263177,
    fieldSensitivity: "Second order: 427 Hz per gauss squared. The mF=±1 states are first order at 0.35 MHz per gauss.",
  },
  cooling: { transition: "cs-cool", laser: "cool-852", wavelengthNm: 852.35, gammaMhz: 5.22, repump: null },
  rydberg: {
    state: "70S1/2",
    n: 70,
    lasers: ["cool-852", "ryd-509"],
    ladder: "two-photon",
    note: "852 nm to 6P3/2 and about 509 nm to nS. A single UV photon near 319 nm from the ground state to nP is the alternative.",
  },
  tweezer: { laser: "tweezer-850", wavelengthNm: 1064, note: "1064 nm is red of both D lines by more than 150 nm, so scattering is very low even at high power." },
  magic: "As for rubidium, the hyperfine pair has no exact magic wavelength; the differential shift is the hyperfine splitting over the detuning, about 4 times 10 to the minus 4 at 1064 nm.",
  erasure: null,
  levels: [
    {
      id: "S1/2",
      label: "6S1/2",
      column: "S",
      energyCm: 0,
      sublevels: [
        { id: "S-F3", label: "F=3", offsetGhz: 0 },
        { id: "S-F4", label: "F=4", offsetGhz: 9.19263177 },
      ],
    },
    {
      id: "P1/2",
      label: "6P1/2",
      column: "P",
      energyCm: 11178,
      lifetime: "34.9 ns",
      sublevels: [
        { id: "P12-F3", label: "F'=3", offsetGhz: 0 },
        { id: "P12-F4", label: "F'=4", offsetGhz: 1.1673 },
      ],
    },
    {
      id: "P3/2",
      label: "6P3/2",
      column: "P",
      energyCm: 11732,
      lifetime: "30.4 ns",
      sublevels: [
        { id: "P32-F2", label: "F'=2", offsetGhz: 0 },
        { id: "P32-F3", label: "F'=3", offsetGhz: 0.1512 },
        { id: "P32-F4", label: "F'=4", offsetGhz: 0.3525 },
        { id: "P32-F5", label: "F'=5", offsetGhz: 0.6035 },
      ],
    },
    { id: "nS", label: "70S1/2", column: "rydberg", energyCm: 31381, lifetime: "about 150 µs at 300 K" },
    { id: "virtual", label: "Virtual level, about 1 GHz below 6P3/2", column: "virtual", energyCm: 11732 - 0.033, virtual: true },
  ],
  transitions: [
    {
      id: "cs-cool",
      label: "F=4 to F'=5, cycling",
      from: "S1/2",
      to: "P3/2",
      fromSub: "S-F4",
      toSub: "P32-F5",
      laser: "cool-852",
      role: "cooling",
      linewidthMhz: 5.22,
      purpose: "Magneto-optical trapping, Doppler cooling and imaging, the same cycle as rubidium: F=4 to F'=5 decays only back to F=4.",
    },
    {
      id: "cs-d1",
      label: "D1 gray molasses",
      from: "S1/2",
      to: "P1/2",
      fromSub: "S-F4",
      toSub: "P12-F4",
      laser: "d1-894",
      role: "d1",
      linewidthMhz: 4.56,
      purpose: "Sub-Doppler cooling to a few microkelvin, followed by loading of tweezers.",
    },
    {
      id: "cs-qubit",
      label: "9.19 GHz clock transition",
      from: "S1/2",
      to: "S1/2",
      fromSub: "S-F3",
      toSub: "S-F4",
      laser: "microwave",
      role: "qubit",
      linewidthText: "Hertz or below",
      purpose: "The hyperfine clock qubit, driven by microwaves or a Raman pair.",
    },
    {
      id: "cs-rydberg-upper",
      label: "Upper leg: 6P3/2 to nS",
      from: "virtual",
      to: "nS",
      laser: "ryd-509",
      role: "rydberg-upper",
      linewidthText: "Rydberg level width of order 1 kHz",
      purpose: "The second photon of the two-photon excitation, paired with the 852 nm light detuned from 6P3/2.",
    },
  ],
  notes: ["Cs atoms are heavier, so their Doppler temperature is lower and their trap frequencies are lower at the same depth."],
};

const YB171: AtomSpecies = {
  id: "yb171",
  symbol: "171Yb",
  element: "Ytterbium",
  massAmu: ATOMS.yb171.massAmu,
  nuclearSpin: "1/2",
  why: "The qubit is the nuclear spin of the closed-shell ground state, so it has no hyperfine coupling to light and lives for seconds; the metastable 3P0 level gives a second, optical qubit and makes errors detectable.",
  qubit: {
    kind: "nuclear spin",
    description: "The two nuclear spin states mF=±1/2 of 1S0. Their splitting is set by the bias field, about 750 Hz per gauss, and is driven by radio-frequency pulses or by Raman pulses through 3P1.",
    zero: "1S0, mF=-1/2",
    one: "1S0, mF=+1/2",
    fieldSensitivity: "First order but tiny: 750 Hz per gauss, 1000 times smaller than an electron spin, so a 1 mG field noise matters little.",
  },
  cooling: { transition: "yb-mot", laser: "mot-556", wavelengthNm: 555.8, gammaMhz: 0.182, repump: null },
  rydberg: {
    state: "6s74s 3S1",
    n: 74,
    lasers: ["ryd-302"],
    ladder: "single-photon",
    note: "One 302 nm UV photon takes the atom from the metastable 3P0 level to a Rydberg level. The ground state is first shelved to 3P0 with the 578 nm clock laser.",
  },
  tweezer: { laser: "tweezer-850", wavelengthNm: 532, note: "532 nm is a common choice; the nuclear spin qubit is nearly insensitive to the tweezer light." },
  magic: "The nuclear spin qubit in 1S0 has almost no differential light shift. The optical clock transition 1S0 to 3P0 has a magic wavelength near 759 nm where both levels shift equally, so the trap does not dephase the clock.",
  erasure:
    "After a gate, an atom that decayed from the Rydberg state is not in the qubit manifold. Because the metastable and ground levels can be told apart by fluorescence, a check can flag those atoms as erased instead of leaving a hidden error.",
  levels: [
    { id: "S0", label: "1S0", column: "S", energyCm: 0, sublevels: [{ id: "S0-m", label: "mF=±1/2", offsetGhz: 0 }] },
    { id: "P1", label: "1P1", column: "P", energyCm: 25068, lifetime: "5.5 ns" },
    { id: "3P1", label: "3P1", column: "metastable", energyCm: 17992, lifetime: "0.87 µs" },
    { id: "3P0", label: "3P0", column: "metastable", energyCm: 17288, lifetime: "about 20 s" },
    { id: "3S1", label: "6s7s 3S1", column: "intermediate", energyCm: 32695, lifetime: "13 ns" },
    { id: "nS", label: "6s74s 3S1", column: "rydberg", energyCm: 50420, lifetime: "about 100 µs" },
  ],
  transitions: [
    {
      id: "yb-detect",
      label: "1S0 to 1P1, imaging",
      from: "S0",
      to: "P1",
      laser: "mot-399",
      role: "imaging",
      linewidthMhz: 28.9,
      purpose: "Fast fluorescence imaging and the first MOT stage; the transition is broad, so many photons are collected per millisecond.",
    },
    {
      id: "yb-mot",
      label: "1S0 to 3P1, narrow-line MOT",
      from: "S0",
      to: "3P1",
      laser: "mot-556",
      role: "cooling",
      linewidthMhz: 0.182,
      purpose: "Second MOT stage and cooling in the tweezers. The 182 kHz linewidth gives a Doppler limit of a few microkelvin.",
    },
    {
      id: "yb-clock",
      label: "1S0 to 3P0, shelving",
      from: "S0",
      to: "3P0",
      laser: "clock-578",
      role: "clock",
      linewidthText: "About 40 mHz",
      purpose: "Moves the qubit into the metastable level, where the Rydberg laser can reach it, and back.",
    },
    {
      id: "yb-erase",
      label: "3P0 to 3S1, erasure check",
      from: "3P0",
      to: "3S1",
      laser: "erase-649",
      role: "erasure",
      linewidthText: "About 12 MHz",
      purpose: "Detects atoms that stayed in the metastable level: a successful gate leaves them in the ground state, so fluorescence from 3P0 after the gate flags an error as an erasure.",
    },
    {
      id: "yb-rydberg",
      label: "3P0 to Rydberg, UV",
      from: "3P0",
      to: "nS",
      laser: "ryd-302",
      role: "rydberg",
      linewidthText: "Rydberg level width of order 1 kHz",
      purpose: "Single-photon excitation to a Rydberg level; no intermediate-level scattering, but the UV laser needs good optics and power.",
    },
  ],
  notes: ["The even isotope 174Yb has no nuclear spin and no hyperfine structure; the odd isotope 171Yb has the qubit."],
};

const SR88: AtomSpecies = {
  id: "sr88",
  symbol: "88Sr",
  element: "Strontium",
  massAmu: ATOMS.sr88.massAmu,
  nuclearSpin: "0",
  why: "The 7.5 kHz line at 689 nm cools atoms to a microkelvin, an 813 nm tweezer at the magic wavelength leaves the optical clock transition undisturbed, and the clock qubit lives for seconds.",
  qubit: {
    kind: "optical clock",
    description: "The 698 nm transition between 1S0 and 3P0, driven by a cavity-stabilized laser. The odd isotope 87Sr offers a nuclear spin qubit as well.",
    zero: "5s2 1S0",
    one: "5s5p 3P0",
    wavelengthNm: 698.4,
    fieldSensitivity: "Very small: the clock levels are both spin-zero, so only the weak induced Zeeman shift remains.",
  },
  cooling: { transition: "sr-mot", laser: "mot-689", wavelengthNm: 689.45, gammaMhz: 0.00748, repump: "repump-679" },
  rydberg: {
    state: "5s61s 3S1",
    n: 61,
    lasers: ["ryd-317"],
    ladder: "single-photon",
    note: "One 317 nm UV photon from 3P0. The doubly excited core also gives a second route to detect the Rydberg state by autoionization.",
  },
  tweezer: { laser: "tweezer-813", wavelengthNm: 813.4, note: "The magic wavelength of the 1S0 to 3P0 clock transition: both levels shift together, so the trap does not dephase the optical qubit." },
  magic: "At 813.4 nm the light shifts of 1S0 and 3P0 are equal, so the optical qubit frequency does not depend on the trap depth. This is the idea of a magic wavelength, and strontium optical clocks and tweezer qubits both use it.",
  erasure:
    "Rydberg decay and other leaks leave the atom outside the 1S0 and 3P0 pair. Imaging in a state-selective way after the gate then separates correct outcomes from erasures.",
  levels: [
    { id: "S0", label: "5s2 1S0", column: "S", energyCm: 0 },
    { id: "P1", label: "5s5p 1P1", column: "P", energyCm: 21698, lifetime: "5.2 ns" },
    { id: "3P1", label: "5s5p 3P1", column: "metastable", energyCm: 14504, lifetime: "21 µs" },
    { id: "3P0", label: "5s5p 3P0", column: "metastable", energyCm: 14318, lifetime: "minutes (87Sr)" },
    { id: "3S1", label: "5s6s 3S1", column: "intermediate", energyCm: 29039, lifetime: "15 ns" },
    { id: "nS", label: "5s61s 3S1", column: "rydberg", energyCm: 45900, lifetime: "about 100 µs" },
  ],
  transitions: [
    {
      id: "sr-image",
      label: "1S0 to 1P1, imaging",
      from: "S0",
      to: "P1",
      laser: "cool-461",
      role: "imaging",
      linewidthMhz: 32,
      purpose: "First MOT stage, slowing and fast fluorescence imaging on a broad line.",
    },
    {
      id: "sr-mot",
      label: "1S0 to 3P1, narrow-line cooling",
      from: "S0",
      to: "3P1",
      laser: "mot-689",
      role: "cooling",
      linewidthMhz: 0.00748,
      purpose: "Second MOT stage and cooling in the tweezers. The 7.5 kHz line has a Doppler limit near 0.2 µK, a thousand times colder than the broad blue line allows.",
    },
    {
      id: "sr-clock",
      label: "1S0 to 3P0, optical qubit",
      from: "S0",
      to: "3P0",
      laser: "clock-698",
      role: "qubit",
      linewidthText: "Millihertz",
      purpose: "The qubit transition, driven by a laser locked to an ultrastable cavity.",
    },
    {
      id: "sr-repump",
      label: "3P0 to 3S1, repump",
      from: "3P0",
      to: "3S1",
      laser: "repump-679",
      role: "repump",
      linewidthMhz: 10,
      purpose: "Returns atoms that fall into the metastable states during cooling.",
    },
    {
      id: "sr-rydberg",
      label: "3P0 to Rydberg, UV",
      from: "3P0",
      to: "nS",
      laser: "ryd-317",
      role: "rydberg",
      linewidthText: "Rydberg level width of order 1 kHz",
      purpose: "Single-photon excitation from the metastable level to a Rydberg level.",
    },
  ],
  notes: ["88Sr has no nuclear spin, so the qubit is optical. 87Sr (nuclear spin 9/2) adds nuclear spin qubits at the cost of hyperfine structure."],
};

export const SPECIES: Record<AtomId, AtomSpecies> = { rb87: RB87, cs133: CS133, yb171: YB171, sr88: SR88 };

/** The component in the atom stage that a transition role belongs to. */
export function transitionComponent(role: TransitionRole): string {
  switch (role) {
    case "cooling":
    case "imaging":
    case "pushout":
      return "cooling-transition";
    case "repump":
    case "erasure":
      return "repump-transition";
    case "pumping":
      return "pumping-transition";
    case "d1":
      return "d1-transition";
    case "qubit":
    case "clock":
      return "qubit-transition";
    case "raman":
      return "raman-transition";
    case "rydberg-lower":
    case "rydberg-upper":
    case "rydberg":
      return "rydberg-transition";
    case "tweezer":
      return "qubit-transition";
  }
}

/** The laser or source in the lab that drives a transition role, for the link back to the machine. */
export function sourceComponent(role: TransitionRole): string {
  switch (role) {
    case "cooling":
    case "repump":
    case "pumping":
    case "imaging":
    case "pushout":
    case "clock":
    case "erasure":
      return "laser-cooling";
    case "d1":
    case "raman":
      return "laser-d1";
    case "rydberg-lower":
      return "laser-rydberg-lower";
    case "rydberg-upper":
    case "rydberg":
      return "laser-rydberg-upper";
    case "qubit":
      return "microwave-source";
    case "tweezer":
      return "laser-tweezer";
  }
}
