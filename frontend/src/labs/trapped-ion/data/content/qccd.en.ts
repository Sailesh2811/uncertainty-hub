import type { ContentRecord } from "../schema";

/**
 * Prose for the multi-zone chip (the QCCD architecture) and its parts.
 * Numbers come from `config/defaults.ts` (SHUTTLING, SURFACE_TRAP, GATE) and
 * from the trapped-ion literature; none is a measurement of one apparatus.
 */
export const QCCD_CONTENT: Record<string, ContentRecord> = {
  "qccd-chip": {
    tagline: "A chip with many trapping zones where ions are stored, moved and brought together to gate.",
    summary:
      "The quantum charge-coupled device (QCCD) idea is to keep ions in many small groups across one chip instead of in one long chain. A few ions sit in each zone, and ions are shuttled to a gate zone when two of them must interact. The default zone holds 2 ions, one hop between zones takes about 100 µs, and separating a pair takes about 200 µs.",
    why: "A single chain gets harder to use as it grows, because its motional modes crowd together and every mode must be cooled. Splitting the register into small zones keeps each gate on a short chain, and moving ions is how any pair can be reached.",
    whatBreaks:
      "If transport leaves ions hot or loses one, the next gate has a lower fidelity or the circuit stalls while the chip recools and reloads. Operators see motional heating after moves, and gate error that grows with the number of hops.",
    engineering:
      "The chip is a surface-electrode trap: RF rails create a line of low RF field about 50 to 100 µm above the surface, and many DC electrodes (here 11 segments at a pitch of 110 µm) shape the axial wells. Each zone has its own bundle of DC channels driven by multi-channel DAC boards at roughly ±10 V. Light is delivered only to the zones that need it, for example Raman beams to the gate zone and photoionization beams to the loading zone. The cost is a large electrode count and wiring (each added electrode is a wire off the chip), plus the time spent moving, which adds to every circuit. Trapped-ion QCCD machines have run in practice, for example Pino et al., Nature 592, 209 (2021).",
    physics:
      "Ions in a segmented trap sit at the minimum of the sum of the RF pseudopotential and the DC axial potential. Changing the DC voltages on neighboring segments moves the minimum along the chip, and the ion follows it as long as the change is slow compared with the oscillation period (about 1 µs at 1 MHz). Faster moves excite the ion's motion. Two ions in a shared well are coupled through the Coulomb force, which gives the motional modes that carry the gate interaction.",
    quantities: [
      { label: "Ions per zone (compiler default)", value: "2", class: "architecture-dependent" },
      { label: "Zone-to-zone hop", value: "100", unit: "µs", class: "typical", note: "Default used by the circuit compiler.", source: "config/defaults.ts SHUTTLING.hopS" },
      { label: "Separating a pair", value: "200", unit: "µs", class: "typical", note: "Splitting a two-ion crystal into two single-ion wells." },
      { label: "DC segment pitch", value: "110", unit: "µm", class: "typical", note: "Surface chips use roughly 50 to 200 µm." },
    ],
    simplifiedModel:
      "The shuttle widget solves minimum-norm segment voltages for a moving well in a single axial line; real waveforms hold radial frequencies and the RF null as well.",
    conceptualNote:
      "The drawing is a schematic of the chip layout. Real chips have many more electrodes, and zone sizes are a few hundred micrometers.",
  },

  "loading-zone": {
    tagline: "The zone where a neutral atomic beam is ionized and the first ions are caught.",
    summary:
      "Fresh ions enter the chip here. Neutral atoms from the oven drift across the zone and two photoionization lasers (399 nm and 369.5 nm for Yb) strip one electron from each. The new ion is born near room temperature and is cooled before it is passed on to the storage zones.",
    why: "Atoms must be loaded somewhere, and the oven spray coats electrodes with metal and adds stray charge. Keeping loading in one corner of the chip protects the zones where gates happen.",
    whatBreaks:
      "If the oven, the ionization light or the trap depth is wrong, no ions load, or ions load slowly and one is lost during a move. A coated or charged electrode near the zone shifts the well, which is seen as a changed axial frequency and an ion that sits off position.",
    engineering:
      "The loading zone is placed in line with a slot or aperture through which the atomic beam passes from the oven, with the beam crossing the ion position at right angles to the laser beams to limit Doppler broadening. The trap is made as deep as the electrodes allow so that ions at about 1000 K, the default loaded temperature in the model, can be captured. The 399 nm and 369.5 nm light is violet and ultraviolet: the 369.5 nm light is invisible in reality (the 3D scene shows stylized colors). After loading the ion is Doppler cooled and moved out; loading rarely happens during a circuit.",
    physics:
      "Photoionization of ytterbium is a two-step process. A 398.9 nm photon drives the neutral atom from the 1S0 ground state to the 1P1 level, and a second photon at 369.5 nm or shorter lifts the electron over the ionization threshold. The first step is resonant, so tuning the 399 nm laser to the isotope's line loads one isotope selectively. Once charged, the ion feels the trap's electric fields and is caught if its kinetic energy is below the trap depth.",
    quantities: [
      { label: "First-step wavelength (Yb)", value: "398.9", unit: "nm", class: "typical", source: "data/species.ts, photoionization" },
      { label: "Second-step wavelength (Yb)", value: "369.5", unit: "nm", class: "typical", note: "Any wavelength at or below about this value ionizes." },
      { label: "Ion temperature at loading", value: "1000", unit: "K", class: "illustrative", note: "Default in the cooling model before Doppler cooling." },
    ],
  },

  "storage-zone": {
    tagline: "A quiet zone where idle qubits wait, away from the lasers and from gate activity.",
    summary:
      "Qubits that are not in use are parked in storage zones. No gate light reaches them, so their state is protected, and the clock qubit of 171Yb+ is insensitive to magnetic field noise at first order. When a circuit needs two of them, they are moved to a gate zone.",
    why: "If every ion sat in the gate zone, every beam would hit every ion. Storage lets the machine hold many qubits while only a few are interacting, which is the point of the architecture.",
    whatBreaks:
      "Slow heating or stray fields shift the well, and an ion left too long can warm up, so it needs recooling before its next gate. Unwanted laser light that leaks into storage shows up as lost coherence on idle qubits.",
    engineering:
      "A storage zone is usually just a few DC segments with a gently confining well and low heating, away from the beams and from the junctions. The qubit is held in a state that does not depend on the first order magnetic field, so that field gradients across the chip matter less. Cooling beam light is used at intervals so that the zone's ions stay cold, or a coolant ion is stored with them. The number of storage zones is limited by how many electrodes and DAC channels the chip can carry.",
    physics:
      "The 171Yb+ clock states F=0 and F=1 (both mF=0) shift with magnetic field only to second order, at 310.8 Hz per gauss squared. At the default 5 gauss that is about 7.8 kHz in absolute terms, and a field noise of a few micro-gauss changes it by much less than a hertz. Coherence of seconds to minutes has been reported with dynamical decoupling (Wang et al., Nature Photonics 11, 646 (2017)). Idle ions are not illuminated, so they scatter no light in storage.",
    quantities: [
      { label: "Clock shift with field", value: "310.8", unit: "Hz/G²", class: "typical", note: "Second order Zeeman, 171Yb+.", source: "data/species.ts" },
      { label: "Coherence of a clock qubit", value: "seconds to minutes", class: "approximate", note: "With dynamical decoupling and magnetic shielding.", source: "Wang et al., Nat. Photonics 11, 646 (2017)" },
    ],
  },

  "gate-zone": {
    tagline: "The zone where ions are held in one well and laser beams entangle them.",
    summary:
      "The gate zone is where two-qubit gates happen. A pair of ions is moved into one well, the Raman beams (355 nm, ultraviolet and invisible in reality) are crossed on them, and a Molmer-Sorensen gate takes about 30 µs. After the gate the ions are separated and sent back to storage.",
    why: "Entangling gates need an intense, well-aligned set of laser beams and a very quiet trap. Concentrating the gate light in a few zones means the delicate optics need to cover only part of the chip.",
    whatBreaks:
      "Heating of the ions' motion in the gate zone, stray fields and beam pointing drift all show up as a lower gate fidelity. An operator sees entanglement fidelity falling and the heating rate rising.",
    engineering:
      "A gate zone has a deeper, stiffer axial well so that the shared mode frequency is high and the Lamb-Dicke parameter is moderate (about 0.1 for Yb+ at 1 MHz and a 355 nm pair). The Raman beams enter parallel to the chip surface, so they must skim over the electrodes without clipping them and scattering light onto the trap. Surface electrodes heat ions faster than rod traps, so zone design pays attention to electrode material and surface cleanliness. The default two-qubit gate time is 30 µs.",
    physics:
      "In a Molmer-Sorensen gate a bichromatic drive detuned by delta from a motional sideband gives a force on the ions that depends on their spin. The path of the ion's motion in phase space is a loop that closes at tau = 2 pi / delta, so the motion disentangles from the spins at the end. The area enclosed by the loop becomes a phase that entangles the spins, and the entangling angle reaches pi/4 when the coupling g equals delta / 4. The gate works on any pair in the zone because the ions share the same motional modes.",
    mathematics:
      "Loop closes at tau = 2 pi / delta, where delta is the detuning from the sideband. The entangling angle is chi(tau) = 4 pi g1 g2 / delta^2, where g1 and g2 are the coupling strengths of the two ions; it equals pi/4 when g1 = g2 = delta / 4.",
    quantities: [
      { label: "Two-qubit gate time", value: "30", unit: "µs", class: "typical", note: "Tens of microseconds in recent experiments.", source: "Ballance et al., PRL 117, 060504 (2016); Gaebler et al., PRL 117, 060505 (2016)" },
      { label: "Raman wavelength", value: "355", unit: "nm", class: "typical", note: "Ultraviolet, invisible in reality." },
      { label: "Heating rate of the gate mode", value: "50", unit: "quanta/s", class: "illustrative", note: "Default in the gate model; real surface traps range over several orders of magnitude." },
    ],
  },

  "x-junction": {
    tagline: "A four-way crossing where ions can turn between two lanes of the chip.",
    summary:
      "An X junction joins four lanes of electrodes so an ion can move straight on or turn a corner. This lets zones be arranged in two dimensions instead of one line. The junction is the hardest part of the chip to move through, because the RF field is distorted there.",
    why: "In a line, an ion can only reach its two neighbors without passing through others. With junctions, any zone can be reached, and a 2D grid of zones can be built.",
    whatBreaks:
      "A badly tuned junction waveform heats the ion on every pass, so the ion must be recooled with a coolant ion afterwards, and the hop takes longer. An ion may be lost at the crossing if the RF null is not followed. Operators see added motional quanta after each transit.",
    engineering:
      "The first X junctions (Blakestad et al., PRL 102, 153002 (2009); PRA 84, 032314 (2011)) used electrodes laid out in an X pattern, with the RF rails altered so that the RF null passes through the crossing. Because the RF null has to bend at the crossing, the pseudopotential is rougher there, which gives heating and micromotion. Waveforms are optimized with many constraints (radial frequency, tilt, ion height) and take hundreds of microseconds. A Y or T junction is an alternative, trading symmetry for fewer electrodes.",
    physics:
      "Away from a junction the RF field makes a straight line of zero field, and the ion sits on it. At the crossing, the RF null has to bend, and the shape of the RF electrodes there makes the pseudopotential distorted, so the ion's equilibrium height and its radial frequencies change as it passes. If these change too quickly compared with the oscillation period, the ion's motion is excited. The shuttle widget shows the axial part only: the well follows a minimum-jerk profile and the voltages are found by a minimum-norm solution.",
    mathematics:
      "Well position: x(t) = x0 + L s(t / T), with s(u) = 10 u^3 - 15 u^4 + 6 u^5 the minimum-jerk profile; L is the distance and T the duration. Voltages satisfy phi'(x) = 0 and phi''(x) = curvature at that position.",
    quantities: [
      { label: "Transit time through a junction", value: "tens to hundreds", unit: "µs", class: "approximate", source: "Blakestad et al., PRA 84, 032314 (2011)" },
      { label: "Hop time used by the compiler", value: "100", unit: "µs", class: "typical", source: "config/defaults.ts SHUTTLING.hopS" },
    ],
    simplifiedModel:
      "Voltages are a minimum-norm solution for the axial potential only; real waveforms also hold radial frequencies, tilt angles and the RF null over many more constraints.",
  },

  "y-junction": {
    tagline: "A three-way split that links the loading arm to the rest of the chip.",
    summary:
      "A Y junction joins three lanes. In this chip it ties the loading arm to the X junction, so freshly loaded ions can be routed into the main network. It uses fewer electrodes than an X junction but gives the same routing ability for a branching layout.",
    why: "Not every layout needs a four-way crossing. A Y junction keeps the loading zone off the main path so that the oven spray does not reach the gate zones.",
    whatBreaks:
      "As at any junction, the wrong waveform heats the ion. An asymmetric junction is more sensitive to stray fields in its arm, which an operator sees as one direction heating more than another.",
    engineering:
      "Y junctions have been built on surface chips (for example Moehring et al., New J. Phys. 13, 075018 (2011), and Shu et al., PRA 89, 062308 (2014)) with the RF electrodes shaped to keep the null continuous through the split. The geometry makes the three arms less symmetric than an X junction, and each arm needs its own set of segments. The crossing time is a few tens of microseconds to a few hundred microseconds. A three-way junction cuts the electrode count a little compared with a four-way one.",
    physics:
      "As in the X junction, the RF null must connect three lines, and its path bends. The ion is moved with the well, and heating comes from the changes in the pseudopotential along the path. The same principles apply: move slowly compared with the period of the ion's oscillation, and pick waveforms that keep the ion on the null.",
    quantities: [
      { label: "Lanes joined", value: "3", class: "architecture-dependent" },
      { label: "Crossing time", value: "tens to hundreds", unit: "µs", class: "approximate" },
    ],
  },

  "transport-lane": {
    tagline: "A row of DC electrodes along which a voltage well carries ions from zone to zone.",
    summary:
      "The lane is the straight section between zones. To move an ion, the voltages on neighboring segments are changed so the potential well slides along the lane, carrying the ion with it. The default demonstration moves an ion four segment pitches (440 µm) in 60 µs.",
    why: "Ions cannot be picked up and carried like parts on a belt. Moving the potential well is the only way to bring distant qubits together, and doing it fast and cold is what makes the architecture practical.",
    whatBreaks:
      "A move that is too fast leaves the ion with extra motional energy, and a move that is too slow adds to circuit time. Operators see excess phonons in the transported ion, which show up as lower gate fidelity or a need for longer recooling.",
    engineering:
      "The transport waveform is a smooth set of voltages (the model uses a minimum-jerk path) that keeps the well curvature, and so the axial frequency (default 1 MHz), constant during the move. Voltages are set by DAC boards, with analog filters on the trap side to cut noise near the ion's frequencies. Long moves are split into hops between zones, and the compiler assumes 100 µs per hop. Excitation grows steeply when the duration approaches a few oscillation periods, so there is a trade-off between speed and heating.",
    physics:
      "An ion in a moving harmonic well is a driven oscillator. When the well position changes slowly compared with the period 2 pi / omega, the ion follows adiabatically and ends with little excess energy. A fast move leaves the ion oscillating in the well at the end, which is excess motional energy of the order of hbar omega times the excess phonon number. The widget integrates the ion's classical motion in the time-dependent potential to estimate that energy.",
    mathematics:
      "Equation of motion: m x'' = -m omega^2 (x - x_well(t)), where x is the ion position, omega the axial frequency and x_well the commanded well position. Excess phonon number = E_left / (hbar omega), where E_left is the energy in the well after the move.",
    quantities: [
      { label: "Distance in the demonstration", value: "440", unit: "µm", class: "illustrative", note: "Four DC segment pitches of 110 µm." },
      { label: "Duration in the demonstration", value: "60", unit: "µs", class: "illustrative", source: "config/defaults.ts SHUTTLING.durationS" },
      { label: "Axial frequency during transport", value: "1", unit: "MHz", class: "typical" },
    ],
    simplifiedModel:
      "The excitation is a classical estimate: the right scale for hot transport, and a lower bound for the quanta added to a ground-state ion.",
  },

  "coolant-ion": {
    tagline: "A second-species ion that is cooled by light and takes heat from its neighbor.",
    summary:
      "Moving ions heats them, and the cooling light would disturb a qubit that is mid-computation. A coolant ion of another species sits next to the qubit ion and is cooled with its own wavelengths. The two ions share motion through the Coulomb force, so the coolant takes heat out of the qubit ion's motion. Common pairs are Ba+ with Yb+, and Sr+ with Ca+.",
    why: "Cooling the qubit ion directly would scatter photons from it and destroy the stored quantum information. A different species can be cooled by light that the qubit ion does not respond to.",
    whatBreaks:
      "Without recooling, motional heating from transport and from the trap's electric noise builds up, and the gate fidelity falls with each move. If the coolant is lost or the cooling laser drifts, an operator sees the motional temperature (and so the gate error) rising during the circuit.",
    engineering:
      "The coolant is loaded together with the qubit ions and moved with them, so a zone holds a qubit and a coolant ion. The coolant needs its own cooling and repump lasers (Ba+ uses 493.4 nm and 650 nm light), at wavelengths at least 120 nm from any Yb+ line, which is why scattered light is harmless. A mismatched mass (171 versus 138 for Yb and Ba) makes the coupling weaker than for equal masses, and the ions have different radial frequencies. Cooling takes tens to hundreds of microseconds per pass.",
    physics:
      "Two ions in one well move together in normal modes, and each mode has some weight on the coolant ion. A mode with weight e (the coolant's component of the mode vector) is cooled at the rate coolantRate times e squared. Cooling the coolant therefore removes energy from every mode in which the coolant takes part, which includes the motion of the qubit ion. With the default coolant damping of 5 x 10^4 per second, a mode fully shared with the coolant relaxes with a time constant of 20 µs.",
    mathematics:
      "Rate of mode m: W_m = W_c e_m^2, where W_c is the coolant's own damping rate and e_m is the coolant ion's component in mode m. Phonon number: nbar_m(t) = nbar_floor + (nbar_0 - nbar_floor) exp(-W_m t).",
    quantities: [
      { label: "Coolant pairs", value: "Ba+ with Yb+, Sr+ with Ca+", class: "typical" },
      { label: "Coolant damping rate (model)", value: "5 x 10^4", unit: "1/s", class: "illustrative", source: "config/defaults.ts SHUTTLING.coolantRate" },
      { label: "Ba+ cooling wavelength", value: "493.4", unit: "nm", class: "typical", source: "data/species.ts" },
    ],
    simplifiedModel:
      "Each mode relaxes as a single exponential at the coolant's share of the damping rate, with a fixed floor; the full cooling dynamics of a mixed-species crystal are not modeled.",
  },

  "waveform-timeline": {
    tagline: "The set of DC voltage ramps that the DAC boards play to move ions.",
    summary:
      "The timeline shows the voltage on each electrode segment as it changes during a move. Neighboring segments ramp up and down in turn so the potential well slides along the chip. The shapes come from a minimum-jerk path for the well and a minimum-norm solution for the voltages, computed in the model for each instant.",
    why: "Transport is only as good as its waveforms. Smooth, well-designed ramps move an ion without exciting it, and the waveforms are the way software controls the physical motion.",
    whatBreaks:
      "DAC noise, a slow filter or a miscalibrated channel gives a motional kick, a shifted axial frequency, or a stray field. Operators see ions that arrive hotter than expected or at the wrong place, and the fix is recalibration of the waveforms.",
    engineering:
      "Waveforms are stored as tables of voltages and played by DAC boards with many channels, typically at a few MS/s to tens of MS/s and ±10 V of range. The outputs go through low-pass filters near the trap, whose cutoff has to be well below the ion's secular frequency so that noise at 1 MHz and above does not drive the ion. Waveforms for each type of move (a hop, a split, a junction crossing) are calibrated once and replayed. The voltages are bounded, and a larger move over a given time can demand more than the DAC offers, a limit the model flags as saturation.",
    physics:
      "Each segment makes a smooth electric potential at the ion's height, and the total is their weighted sum. To place a well at position x with curvature k, the model needs two things: zero slope and the given second derivative at x. That is two linear constraints on the voltages, so the minimum-norm solution is the smallest set of voltages that satisfies them.",
    mathematics:
      "Constraints: sum_k V_k phi_k'(x) = 0 and sum_k V_k phi_k''(x) = curvature, where V_k is the voltage on segment k and phi_k is the potential of that segment at unit voltage. The solution is the smallest sum of V_k squared, clamped to the DAC limit.",
    quantities: [
      { label: "DAC range", value: "±10", unit: "V", class: "typical", source: "config/defaults.ts SURFACE_TRAP.dacLimitVolts" },
      { label: "DAC update rate", value: "1 to 50", unit: "MS/s", class: "approximate", note: "Depends on the board; the rate must be well above the secular frequency." },
      { label: "Segments in the demonstration", value: "11", class: "illustrative" },
    ],
    simplifiedModel:
      "Real waveforms also hold radial frequencies, tilt angles and the RF null, and are optimized over many more constraints (Blakestad et al., PRA 84, 032314 (2011)).",
  },
};
