import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the atom stage: the level structure of the atom and the
 * transitions that each laser drives. Numbers come from `data/atoms.ts` and
 * `config/defaults.ts`.
 */
export const ATOM_CONTENT: Record<string, ContentRecord> = {
  "atom-model": {
    tagline: "One rubidium-87 atom: a core, one outer electron, and the levels the lasers use.",
    summary:
      "A rubidium atom has 37 electrons, 36 of them in closed shells, and one outer electron that does everything. Its levels are labeled by the orbit of that electron: 5S is the ground state, 5P the first excited level that the cooling light reaches, and nS Rydberg levels near ionization. The ground state splits into two hyperfine levels, F=1 and F=2, 6.8 GHz apart, which are the qubit. Switch species in the panel to see caesium, ytterbium and strontium.",
    why: "Every laser in the machine is tuned to one transition of this level scheme, so reading the diagram tells you what each beam is for, and why the atom is chosen as it is.",
    whatBreaks:
      "An atom that lands in a level the lasers do not address goes dark and is lost from the experiment, which is why the repump, the optical pumping and the push-out are all designed around the level structure.",
    engineering:
      "The levels used are the ones whose transitions have convenient lasers: 780 nm and 795 nm diodes for the alkali D lines, a 480 nm laser for the Rydberg step, and 6.8 GHz microwaves for the qubit. Hover over a transition to see its laser and light the beam in the 3D scene.",
    quantities: [
      { label: "Mass", value: "86.909", unit: "amu", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Nuclear spin", value: "3/2", class: "typical" },
      { label: "Hyperfine splitting of the ground state", value: "6.834682", unit: "GHz", class: "typical" },
    ],
  },

  "qubit-states": {
    tagline: "F=1 and F=2 of the ground state, both with mF=0, 6.834682 GHz apart.",
    summary:
      "The qubit is stored in the two hyperfine levels of 5S1/2: |0> is F=1, mF=0 and |1> is F=2, mF=0. Their frequency is nearly independent of magnetic field, 575 hertz per gauss squared, so the qubit is protected from field noise. A microwave pulse rotates the state on the Bloch sphere, shown in the panel with |0> at the bottom and |1> at the top, with the Rabi, Ramsey and echo curves.",
    why: "The ground-state levels do not decay, and the mF=0 states are not shifted by a magnetic field to first order, so the qubit lives for milliseconds to seconds. The limit is set by the tweezers: they shift the two levels differently, by 2.4e-4 of the 21 MHz depth, about 5 kHz.",
    whatBreaks:
      "A drifting bias field changes the qubit frequency at second order. The tweezer light shift varies with the atom's position, so a hotter atom dephases faster, with T2* of 6 milliseconds at 10 microkelvin.",
    engineering:
      "A bias field of a few gauss along the tweezer polarization defines the axis. Microwaves at 6.834682 GHz rotate all atoms with a Rabi frequency of about 20 kHz, and a locally steered Raman beam rotates one atom. Spin echo pulses restore the coherence lost to the static spread of the light shift.",
    physics:
      "A resonant drive of Rabi frequency Omega rotates the Bloch vector about the drive axis by Omega t, and a detuning delta tilts the axis so the rotation rate is sqrt(Omega^2 + delta^2). The tweezer shifts the qubit frequency by eta U(r) / hbar, with eta = omega_hf / Delta_eff = 2.4e-4. For a thermal atom the potential energy is spread with a distribution of mean 3/2 kB T, so the Ramsey contrast decays as (1 + (t / tau)^2)^(-3/4) and falls to 1/e at T2* = 0.97 times 2 hbar / (eta kB T). An echo removes the static part and leaves the drift from heating.",
    mathematics:
      "P(|1>) = (Omega^2 / W^2) sin^2(W t / 2), W = sqrt(Omega^2 + delta^2). T2* = 0.97 * 2 hbar / (eta kB T). Clock shift = 575 Hz/G^2 times B^2.",
    simplifiedModel:
      "The qubit is a two-level system with quasi-static Gaussian detuning noise. The Ramsey decay uses the thermal distribution of the potential energy in a 3D harmonic trap, and the echo time is set by the heating rate alone.",
    quantities: [
      { label: "Qubit frequency", value: "6.834682", unit: "GHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Clock sensitivity", value: "575", unit: "Hz/G^2", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "T2* at 10 µK", value: "about 6", unit: "ms", class: "approximate", note: "Computed in the app", source: "Kuhr et al., PRA 72, 023406 (2005)" },
      { label: "Echo T2", value: "about 0.5", unit: "s", class: "approximate", note: "Computed in the app for 0.5 µK/s heating" },
    ],
  },

  "excited-states": {
    tagline: "5P1/2 and 5P3/2, the levels that the cooling and D1 light reach.",
    summary:
      "The first excited levels are the two fine-structure levels of 5P: 5P1/2 at 795 nm and 5P3/2 at 780 nm. 5P3/2 has four hyperfine levels, F'=0 to 3, spread over 497 MHz. The cooling light drives F=2 to F'=3, which can only decay back to F=2, so the atom cycles. 5P1/2 has two levels, 817.8 MHz apart, and is used for gray molasses and Raman beams.",
    why: "These are the levels that scatter light, so they decide how the atom is cooled, imaged and pumped. Their short lifetimes, 26 and 28 nanoseconds, are what make photon scattering fast.",
    whatBreaks:
      "A beam tuned to the wrong hyperfine level excites a different decay path, and atoms leak into the dark level. Off-resonant excitation of F'=2 does that at about one scatter in a thousand.",
    engineering:
      "The lasers are locked to these levels with saturated absorption in a vapor cell, which shows the hyperfine lines and gives crossover resonances to lock to.",
    quantities: [
      { label: "5P3/2 lifetime", value: "26.2", unit: "ns", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "5P1/2 lifetime", value: "27.7", unit: "ns", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "F'=3 to F'=2 spacing", value: "267", unit: "MHz", class: "typical" },
    ],
  },

  "rydberg-state": {
    tagline: "70S1/2: an electron 0.36 micrometers from the core, with a lifetime of about 130 microseconds.",
    summary:
      "The Rydberg state is reached by a two-photon excitation, 780 nm plus 480 nm, and lies 24.5 wavenumbers below the ionization limit. Its orbit is 0.36 micrometers in radius, 1300 times that of the ground state, and its interaction with a neighbor is strong enough to shift it by 210 MHz at 4 micrometers. The panel shows the interaction, the blockade radius and the lifetime against n and the Rabi frequency.",
    why: "Atoms in the ground state hardly interact, and a CZ gate needs a controlled interaction. A Rydberg atom provides it, and the blockade radius is the distance over which one excited atom prevents another from being excited.",
    whatBreaks:
      "A Rydberg atom lives only about 130 microseconds at 300 K, so gates must be much shorter. Blackbody radiation moves it to neighboring levels, and the state decays out of the qubit manifold, which is lost or detected as an erasure.",
    engineering:
      "The excitation uses an intermediate-state detuning of about 1 GHz and a pair of lasers locked to a cavity. A high principal quantum number gives a large C6 and a long lifetime but a weaker coupling and more sensitivity to fields. A cell at 4 K lengthens the lifetime to 330 microseconds.",
    physics:
      "The energy of an nS level is -Ry / n*^2 below the ionization limit, with n* = n - delta and delta = 3.131 for rubidium. The radius scales as n*^2, the lifetime as n*^2.94, the polarizability as n*^7 and C6 as n*^11. The blackbody rate is 4 alpha^3 kB T / (3 n*^2) in atomic units, giving 4500 per second at 300 K for n=70, which together with the radiative rate of 3000 per second gives the 130 microsecond total.",
    mathematics:
      "R = (3/2) n*^2 a0. tau_rad = tau0 n*^alpha. Gamma_BBR = 4 alpha_fs^3 kB T / (3 n*^2) in atomic units. V = C6 / r^6, C6 proportional to n*^11. R_b = (C6 / (hbar Omega))^(1/6).",
    simplifiedModel:
      "C6 is a single approximate table value scaled with n*^11, and the lifetime is the zero-temperature scaling law plus the blackbody rate. Pair-state resonances near particular n are not included.",
    quantities: [
      { label: "Orbit radius at n=70", value: "0.36", unit: "µm", class: "approximate" },
      { label: "Lifetime at 300 K", value: "about 130", unit: "µs", class: "approximate", source: "Beterov et al., PRA 79, 052504 (2009)" },
      { label: "Lifetime at 4 K", value: "about 330", unit: "µs", class: "approximate" },
      { label: "Quantum defect of nS", value: "3.13", class: "typical", source: "Li et al., PRA 67, 052502 (2003)" },
    ],
  },

  "cooling-transition": {
    tagline: "F=2 to F'=3 at 780.24 nm: the cycling line for cooling, imaging and push-out.",
    summary:
      "The cycling transition is the 5S1/2 F=2 to 5P3/2 F'=3 line at 780.24 nm, with a natural linewidth of 6.07 MHz. With circularly polarized light the atom can only go to F'=3 and can only return to F=2, so it scatters photons without limit. Tuned below the line it cools, tuned on resonance it fluoresces, and a strong pulse pushes F=2 atoms out of the trap.",
    why: "It is the transition on which every step of preparation, imaging and state-selective readout is done.",
    whatBreaks:
      "Without the repump, atoms leak to F=1 and disappear from the cycle. If the polarization is not circular, the atom can go to other levels.",
    engineering:
      "The light is at 780.24 nm and is shaped by AOMs into the MOT, imaging and push-out beams. The detunings are -2.5 linewidths for the MOT, a few linewidths for imaging, and zero for the push-out.",
    quantities: [
      { label: "Wavelength", value: "780.24", unit: "nm", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Linewidth", value: "6.07", unit: "MHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Saturation intensity (cycling)", value: "1.67", unit: "mW/cm^2", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
    ],
  },

  "repump-transition": {
    tagline: "F=1 to F'=2: the light that brings atoms back into the cycle.",
    summary:
      "F'=2 can decay to both F=1 and F=2, so an atom excited to it by the cooling light has about a half chance of landing in F=1, where the cooling light cannot see it. A repump on F=1 to F'=2 lifts it again. In ytterbium and strontium an equivalent repump returns atoms from the metastable levels.",
    why: "Without it, every atom would be lost from the cooling cycle within a few thousand scatters.",
    whatBreaks:
      "A weak or detuned repump makes the cloud fade and the fluorescence drop during imaging, which looks like loss of atoms.",
    engineering:
      "A 6.8 GHz sideband of the cooling laser from a fiber EOM, or a separate laser locked to the line. A few milliwatts over the cloud is enough.",
    quantities: [
      { label: "Leak per scatter", value: "about 1e-3", class: "approximate" },
      { label: "Frequency offset from the cooling light", value: "6.835", unit: "GHz", class: "typical" },
    ],
  },

  "d1-transition": {
    tagline: "F=2 to F'=2 on the D1 line, 795 nm: gray molasses and Raman beams.",
    summary:
      "The D1 line, 5S1/2 to 5P1/2, at 794.98 nm has a linewidth of 5.75 MHz. Light slightly above F=2 to F'=2, together with the repump, pumps atoms into dark superpositions of F=1 and F=2 where they do not scatter, and cools to about 9 microkelvin. Far detuned, the same laser makes Raman pairs for single-qubit gates.",
    why: "It gives sub-Doppler cooling without a magnetic-field-sensitive dependence and a clean Raman gate between the hyperfine levels.",
    whatBreaks:
      "A drifting detuning turns cooling into heating, and a phase error between the Raman tones reduces the contrast of rotations.",
    engineering:
      "A diode laser at 795 nm with a fiber EOM for the repump sideband and an AOM for the detuning, locked to a vapor cell.",
    quantities: [
      { label: "Wavelength", value: "794.98", unit: "nm", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Linewidth", value: "5.75", unit: "MHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
    ],
  },

  "pumping-transition": {
    tagline: "Pi-polarized light on F=2 to F'=2 that puts every atom in F=2, mF=0.",
    summary:
      "Pi-polarized light cannot drive the mF=0 to mF'=0 transition between two F=2 levels, so atoms that reach F=2, mF=0 stay there, and all others are pumped into it after a few scatters. The repump takes care of F=1. After about 100 microseconds all the atoms are in the upper clock state.",
    why: "Before a computation the qubits must all start in the same state with a high fidelity, and optical pumping does that without touching the atoms individually.",
    whatBreaks:
      "A tilted or imperfect polarization drives some atoms out of the dark state and the preparation fidelity falls. A bias field that is not along the beam adds the same error.",
    engineering:
      "A beam of a few microwatts per square millimeter, sent along the bias field with a polarizer, and the repump from the cooling beams, for about 100 microseconds.",
    quantities: [
      { label: "Pumping time", value: "about 100", unit: "µs", class: "typical" },
      { label: "Preparation fidelity", value: "above 99", unit: "percent", class: "typical" },
    ],
  },

  "qubit-transition": {
    tagline: "A 6.834682 GHz microwave transition between F=1 and F=2, mF=0 to mF=0.",
    summary:
      "The clock transition is driven by microwaves from the antenna outside the cell. A pi pulse at 20 kHz Rabi frequency takes 25 microseconds. The transition is insensitive to magnetic field at first order and has a linewidth far below a hertz, so the limit on its coherence is the tweezer light shift. The panel shows Rabi oscillations on the Bloch sphere.",
    why: "A global microwave rotation is the simplest and most uniform single-qubit gate.",
    whatBreaks:
      "A detuning from the clock frequency tilts the rotation axis, and the Rabi oscillation loses contrast. The light shift detunes atoms by different amounts according to their positions.",
    engineering:
      "A synthesizer with an IQ modulator drives an amplifier and antenna, and the FPGA gates the pulse. The frequency is calibrated by Ramsey spectroscopy on the atoms themselves.",
    physics:
      "The mF=0 states shift only at second order in the field, 575 Hz per gauss squared, so a 3 G bias with 1 mG noise gives 3.5 Hz of frequency noise. The tweezer shifts the two states by different amounts, and that is what sets T2*.",
    quantities: [
      { label: "Frequency", value: "6.834682", unit: "GHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Rabi frequency", value: "about 20", unit: "kHz", class: "typical" },
    ],
  },

  "raman-transition": {
    tagline: "Two 795 nm beams, 6.8 GHz apart in frequency, that rotate one chosen atom.",
    summary:
      "A Raman transition drives the hyperfine qubit through a virtual level detuned tens of GHz from the D1 line. The effective Rabi frequency is the product of the two single-photon frequencies over twice the detuning. Steered by an AOD to one atom with a waist near a micrometer, it rotates that atom alone, which a global microwave pulse cannot.",
    why: "Single-qubit gates on chosen atoms need a field that is local. A focused beam is local at the micrometer scale, and the Raman pair is the way to make it act on a microwave transition.",
    whatBreaks:
      "Light from the beam's wings reaches the neighbors, which rotates them by a small angle, a crosstalk error of order e^(-2 d^2 / w^2). The beam also scatters photons, at a rate that falls with detuning.",
    engineering:
      "One laser and two AOM tones, or two phase-locked lasers, detuned 10 to 100 GHz from the line. The beam goes through the AOD and the objective and is focused to a waist of 1 to 2 micrometers.",
    quantities: [
      { label: "Raman Rabi frequency", value: "about 500", unit: "kHz", class: "typical" },
      { label: "Detuning from the D1 line", value: "10 to 100", unit: "GHz", class: "architecture-dependent" },
    ],
  },

  "rydberg-transition": {
    tagline: "A two-photon climb from 5S through 5P3/2 to 70S, 780 nm plus 480 nm.",
    summary:
      "The excitation uses two lasers, the lower leg at 780 nm and the upper leg at 479.6 nm, detuned about 1 GHz from the intermediate level so that it is only virtually populated. The effective Rabi frequency is 4 MHz for single-photon Rabi frequencies of 120 and 66 MHz. An alternative ladder uses 420 nm and 1013 nm through 6P3/2. In ytterbium and strontium one ultraviolet photon does it.",
    why: "It is the only way to reach a Rydberg state in rubidium with convenient lasers, and the detuning is the knob that trades scattering for power.",
    whatBreaks:
      "The atom scatters from the intermediate level at the rate (Omega1^2 + Omega2^2) Gamma / (8 Delta^2), 2 percent per gate at 1 GHz. The two beams have light shifts that move the two-photon resonance and must be cancelled.",
    engineering:
      "Both lasers are locked to the cavity, the beams counter-propagate to minimize the Doppler shift, and each has its own AOM. The panel varies the detuning and the legs and shows the effective Rabi frequency and the scattering.",
    physics:
      "Adiabatic elimination of the intermediate state gives Omega_eff = Omega1 Omega2 / (2 Delta), and light shifts Omega1^2 / (4 Delta) and Omega2^2 / (4 Delta) on the ground and Rydberg states. The two-photon resonance moves by their difference. The Doppler shift of the pair is k_eff v with k_eff the wavevector difference, 5.0 per micrometer for counter-propagating beams.",
    quantities: [
      { label: "Wavelengths", value: "780.24 and 479.6", unit: "nm", class: "approximate" },
      { label: "Effective Rabi frequency", value: "4", unit: "MHz", class: "typical", source: "Levine et al., PRL 123, 170503 (2019)" },
      { label: "Alternative ladder", value: "420.3 and 1012.8", unit: "nm", class: "approximate" },
    ],
  },
};
