import type { LearningModule } from "./types";

/**
 * The curriculum: sixteen reading modules, in order. Modules are the reading
 * surface; the component cards are the reference surface. Numbers follow
 * `config/defaults.ts`, `data/species.ts` and `data/lasers.ts`, and the models
 * described in `src/physics/*.ts`, so what is written here matches what the
 * live widgets compute.
 */
export const MODULES: LearningModule[] = [
  {
    id: "m01-the-machine",
    number: "01",
    title: "The Machine, From Lab to Atom",
    summary:
      "A trapped-ion computer is a room of lasers, electronics and vacuum hardware built around a handful of atoms a few micrometers apart. This module walks inward from the lab to one ion and says what each layer is for.",
    anchor: "ion-computer",
    alsoSee: ["vacuum-chamber", "laser-table", "rf-electronics", "control-system"],
    sections: [
      {
        heading: "Where the qubits live",
        level: "concept",
        body: "The qubits are single charged atoms, 171Yb+ by default, suspended inside an ultra-high vacuum chamber by electric fields. A chain of four ions in the default settings is about 12 micrometers long, far smaller than the chamber around it. Everything else in the lab exists to hold those ions still, cool them, steer light onto them and count the photons they emit. The ions are the only quantum part of the machine, and each one is a natural atom rather than a fabricated circuit.",
      },
      {
        heading: "Five layers, from the room inward",
        level: "engineering",
        body: "The outermost layer is the lab: an optical table on vibration isolation, a laser table, and racks of control electronics. Inside it sits the vacuum chamber, held near 1e-11 mbar by an ion pump and a getter, with viewports for light and feedthroughs for wires. Inside the chamber is the trap, a set of electrodes driven by a radio-frequency (RF) source through a helical resonator, plus a bank of DC voltages. The trap holds a chain of ions, and each ion has its own internal levels that carry the qubit. Lasers reach the ions through windows and the ion light is collected by a lens, while a microwave horn outside the chamber drives the qubit directly.",
      },
      {
        heading: "One experiment, in order",
        level: "concept",
        body: "A run starts with a small oven that sends neutral ytterbium into the trap region, where two lasers ionize one atom at a time. Doppler cooling with 369.5 nm light (ultraviolet, invisible) brings the ion to about 470 microkelvin, and optical pumping then prepares the qubit state |0>. Gates are timed pulses: about 1 microsecond for a Raman single-qubit rotation and 30 microseconds for the default two-qubit gate. At the end the same 369.5 nm light is switched on for about 300 microseconds and the scattered photons are counted, where bright means |1> and dark means |0>. The whole sequence repeats hundreds of times (500 shots by default), because each run returns one random outcome and the answer is a distribution.",
      },
      {
        heading: "The frequency hierarchy that sets the scale",
        level: "physics",
        body: "The machine works because its frequencies are widely separated. The trap RF drive is tens of MHz (30 MHz for the rod trap and 22 MHz for the chip trap in this app), the radial motion of an ion is about 2.5 MHz, and the axial motion is about 0.5 MHz. A 30 microsecond gate lasts about 15 axial periods, so gates follow the slow motion and ignore the fast drive. The ion spacing follows the length scale l = (e^2 / (4 pi eps0 m w_z^2))^(1/3), where e is the electron charge, eps0 the vacuum permittivity, m the ion mass and w_z the axial angular frequency. For 171Yb+ at 0.5 MHz, l is about 4.4 micrometers, which is why neighboring ions can be told apart by a focused beam but not by the eye.",
      },
    ],
    caveat:
      "This module is a map, not the detail. The component cards give the numbers for each part, and the later modules take vacuum, traps, lasers and gates one at a time. Real machines differ widely in layout, and no single apparatus matches this one exactly.",
  },
  {
    id: "m02-why-trapped-ions",
    number: "02",
    title: "Why Trapped Ions",
    summary:
      "Trapped ions are natural qubits: every atom of an isotope is identical, the qubit can stay coherent for seconds to minutes, and gates have reached about 99.9 percent fidelity. The costs are slow gates and a large amount of laser and vacuum hardware.",
    anchor: "ion-chain",
    alsoSee: ["ion-atom", "qubit-states", "normal-modes"],
    sections: [
      {
        heading: "Identical by nature",
        level: "concept",
        body: "Every 171Yb+ ion in the world has the same qubit frequency, 12.6428 GHz, set by atomic structure rather than by fabrication. Two ions in one chain are not two slightly different devices that each need their own calibration. What changes from ion to ion is the local environment, such as the laser intensity at each position and the stray field, not the qubit itself. This also means one machine can be compared with another by the same measured number.",
      },
      {
        heading: "Why coherence can be so long",
        level: "physics",
        body: "A qubit stays coherent as long as nothing in its environment tells the two states apart. The 171Yb+ clock qubit uses two levels with magnetic quantum number mF = 0, whose energy difference depends on the magnetic field only at second order: delta_nu = 310.8 Hz per gauss^2 times B^2, where B is the field in gauss. The sensitivity to a field fluctuation is then d nu / dB = 2 times 310.8 Hz/G^2 times B, which is about 3.1 kHz per gauss at a 5 gauss bias. A field noise of 20 microgauss rms moves the qubit by about 0.06 Hz, roughly 450 times less than for the mF = +-1 states, which shift at 1.4 MHz per gauss. With shielding and spin echoes, coherence times of seconds to minutes are routine, and several minutes have been demonstrated.",
      },
      {
        heading: "High fidelity and every pair",
        level: "engineering",
        body: "Published two-qubit gate fidelities are about 99.9 percent (Ballance et al., PRL 117, 060504 (2016); Gaebler et al., PRL 117, 060505 (2016)), and single-qubit errors of about one part in a million have been reported with microwave drives in 43Ca+. The ions of a chain share a set of vibrational modes, so any two ions can be coupled directly without moving the others (see module 15). Readout by fluorescence is fast, a few hundred microseconds, and its fidelity is well above 99 percent. The cost is the hardware around the ions: ultra-high vacuum, several stabilized lasers, and optics that must hold alignment to micrometers.",
      },
      {
        heading: "An honest comparison with superconducting qubits",
        level: "concept",
        body: "Superconducting qubits are lithographic circuits operated at about 10 mK. Their gates take tens of nanoseconds, coherence times are tens to hundreds of microseconds, and connectivity is usually nearest-neighbor on the chip. Trapped-ion gates take tens to hundreds of microseconds, coherence is seconds to minutes, connectivity is all-to-all within a chain, and the trap sits at room temperature in ultra-high vacuum. Dividing coherence by gate time gives a similar order of magnitude of operations for both, so neither platform wins on that ratio alone. The ion machine runs roughly a thousand times slower per gate, and the superconducting machine must tolerate fabrication spread between devices.",
      },
    ],
    caveat:
      "This module argues for the trapped-ion approach without claiming it will win. Neither platform has demonstrated a path to millions of qubits, and the numbers quoted are typical ranges, not records for every metric.",
  },
  {
    id: "m03-vacuum",
    number: "03",
    title: "Ultra-High Vacuum",
    summary:
      "An ion is held by a shallow electric well, so a collision with a stray gas molecule can ruin a gate or eject the ion. Pumps, a bakeout and careful materials bring the pressure to about 1e-11 mbar, where a given ion is hit about once per 45 minutes.",
    anchor: "vacuum-chamber",
    alsoSee: ["ion-pump", "getter-pump", "bakeout-jacket", "cold-head-variant"],
    sections: [
      {
        heading: "Why the ions need empty space",
        level: "concept",
        body: "The potential that holds an ion is on the order of an electron-volt deep, which is small next to what a fast gas molecule can deliver. At atmospheric pressure the ion would be hit billions of times per second. At 1e-11 mbar and 300 K the gas density is about 2.4e5 molecules per cubic centimeter, a factor of 1e14 below the density of air. Most of what remains is hydrogen, released slowly from the steel walls. The goal of the vacuum system is to make collisions rare enough that a chain survives for hours.",
      },
      {
        heading: "Pumps without moving parts",
        level: "engineering",
        body: "A turbo pump backed by a roughing pump brings the chamber from atmosphere to roughly 1e-8 mbar, and it is then valved off. After that two pumps with no moving parts take over: a sputter-ion pump (20 to 100 L/s, 3 to 7 kV, with a magnet of about 0.1 T) and a non-evaporable getter, which is a porous alloy that chemically binds hydrogen. Ion pumps and getters make no vibration and consume little power, which matters because the ions sit micrometers from their electrodes. An ion gauge reads the pressure, though its lowest readings are limited by x-rays inside the gauge itself.",
      },
      {
        heading: "Bakeout",
        level: "engineering",
        body: "A freshly assembled chamber is not clean; water and hydrocarbons stick to the walls and leak back into the gas for months. The remedy is a bakeout: a heating jacket brings the whole assembly to 150 to 250 C for 3 to 10 days while the pumps run, with a ramp of about 1 K per minute so that glass windows and seals do not crack. The hottest temperature is set by the weakest part, often a viewport coating, a trap substrate or a wire insulation. Getters are activated at 400 to 450 C during the same process. After the bake the pressure falls by several orders of magnitude once the chamber returns to room temperature.",
      },
      {
        heading: "Collisions and the Langevin rate",
        level: "physics",
        body: "A charged ion polarizes an approaching neutral molecule, and the resulting attraction makes capture nearly independent of velocity. The Langevin rate coefficient is k_L = (q / (2 eps0)) sqrt(alpha / mu), and the collision rate is k_L n with n = P / (kB T). Here q is the ion charge, eps0 the vacuum permittivity, alpha the polarizability of the molecule (for H2 a polarizability volume of 0.81e-30 m^3, with alpha = 4 pi eps0 times that volume), mu the reduced mass of ion and molecule, P the pressure, kB the Boltzmann constant and T the gas temperature. At 1e-11 mbar and 300 K this gives about 3.6e-4 collisions per second per ion, or one per 45 minutes. The rate is linear in pressure and in the number of ions, and each collision can melt the crystal, change the ion order or swap the ion for another species, so the chain must be recooled and rechecked.",
      },
      {
        heading: "The optional cryogenic variant",
        level: "engineering",
        body: "Some laboratories cool the trap to 4 to 10 K with a cold head, which is optional and not part of the default room-temperature machine. The cold surfaces freeze out nearly all gas, so the pressure at the ion drops well below what warm pumps reach, and the heating rate of the ion motion falls by orders of magnitude (Brownnutt et al., RMP 87, 1419 (2015)). The price is vibration from the cold head, hours to days for each cooldown, and harder optical and electrical access. Most trapped-ion systems still run warm, and this tutorial uses the warm configuration unless stated.",
      },
    ],
    caveat:
      "This module treats background gas, not outgassing from the trap itself or charging of dielectric surfaces. The pressure and collision numbers are for hydrogen at room temperature; other gases and cold surfaces change both.",
  },
  {
    id: "m04-the-paul-trap",
    number: "04",
    title: "The Paul Trap",
    summary:
      "A static field cannot trap a charge, but an oscillating one can. The ion feels an average inward force from a 20 to 50 MHz RF field, and the Mathieu parameters tell you whether the motion is stable.",
    anchor: "trap-body",
    alsoSee: ["rf-electrodes", "dc-electrodes", "atom-oven", "photoionization-beams"],
    sections: [
      {
        heading: "Why static fields fail and RF works",
        level: "concept",
        body: "Earnshaw's theorem says that a static electric field in free space has no three-dimensional minimum of potential energy, because the potential obeys Laplace's equation. Every static trap is therefore a saddle: it confines along some directions and expels along others. A Paul trap solves this by flipping the saddle many millions of times per second. The ion is pushed in for one half cycle and out for the other, but the inward push happens where the field is weaker, so on average the force points toward the center. The result is a pseudopotential well with a slow secular motion plus a small fast wiggle at the drive frequency.",
      },
      {
        heading: "The Mathieu equation and stability",
        level: "mathematics",
        body: "Each radial direction obeys u'' + (a - 2 q cos 2 xi) u = 0, with xi = Omega t / 2 and u the displacement. The drive parameter is q = 2 Q V / (m r0^2 Omega^2), where Q is the ion charge, V the RF amplitude, m the mass, r0 the distance from the axis to the electrodes and Omega the RF angular frequency. The static parameter a_x = 4 Q U / (m r0^2 Omega^2) - 2 w_z^2 / Omega^2 contains the DC voltage U and the anti-trapping radial part of the axial well with axial frequency w_z. For a = 0 the motion is stable below q of about 0.91, and for small a and q the secular frequency is w = (Omega / 2) sqrt(a + q^2 / 2). With the default rod trap (450 V, r0 = 0.25 mm, 30 MHz, mass 171 amu) q is about 0.23 and the radial frequency is about 2.4 MHz, close to the 2.5 MHz default.",
      },
      {
        heading: "Micromotion",
        level: "physics",
        body: "An ion at the exact RF null feels no drive and moves only secularly. An ion pushed off the null by a stray static field E sits at x = Q E / (m w^2) and then wiggles at the drive frequency with amplitude of about q x / 2. A stray field of 100 V/m shifts a 171Yb+ ion by about 0.23 micrometers at 2.5 MHz and gives a micromotion amplitude near 26 nanometers. That is a modulation index of about 0.4 for 369.5 nm light (ultraviolet, invisible), which puts power into sidebands at the RF frequency, dims the fluorescence and broadens cooling. Operators cancel it by adjusting DC electrode voltages until the sidebands vanish.",
      },
      {
        heading: "Rod traps and chip traps",
        level: "engineering",
        body: "A rod or blade trap uses four electrodes about 0.25 mm from the axis, driven at 30 MHz and about 450 V through a helical resonator. It is deep, has good optical access, and is easy to align, but it holds a single zone and is hard to scale. A surface-electrode chip trap places the ion 50 to 100 micrometers above a planar set of RF rails and segmented DC electrodes, so lower voltages (about 45 V at 22 MHz in the default model) suffice and many zones can be patterned by lithography. The cost is a shallow well and a nearby surface, and heating rates rise steeply as the ion gets closer, roughly as the inverse fourth power of the distance (Brownnutt et al., RMP 87, 1419 (2015)).",
      },
      {
        heading: "Loading by photoionization",
        level: "engineering",
        body: "A small oven heats a tube of ytterbium until a weak beam of neutral atoms crosses the trap region. A 398.9 nm violet laser excites the neutral atom from 1S0 to 1P1, and a second photon at 369.5 nm or shorter (ultraviolet, invisible) lifts the electron over the ionization threshold. The first step is narrow enough to select one isotope, which is how a 171Yb+ chain is loaded from natural ytterbium. Because the atoms enter perpendicular to the laser, the Doppler broadening is small, and the oven can be kept low in power so that the chamber does not get coated.",
      },
    ],
    caveat:
      "The pseudopotential and the lowest-order secular frequency are good only for q below about 0.4. This module does not cover trap fabrication, RF noise, or the full higher-order stability diagram.",
  },
  {
    id: "m05-chain-modes",
    number: "05",
    title: "Chains and Their Modes",
    summary:
      "Ions in a trap repel each other and settle into a line whose spacing and vibrational modes follow from a single length scale. The Lamb-Dicke parameter ties those modes to the laser light.",
    anchor: "ion-chain",
    alsoSee: ["normal-modes", "trap-axis", "ion-crystal", "potential-surface"],
    sections: [
      {
        heading: "A crystal of charges",
        level: "concept",
        body: "Each ion repels its neighbors by the Coulomb force and is pulled toward the center by the axial well. When the radial confinement is much stronger than the axial, the ions stay on the axis and form a line. The spacing is not uniform: in a harmonic well the ions are closest in the middle and farther apart at the ends. For four ions at 0.5 MHz the center gap is about 4.0 micrometers and the outer gaps about 4.3 micrometers.",
      },
      {
        heading: "Length scale and equilibrium",
        level: "mathematics",
        body: "Lengths scale with l = (e^2 / (4 pi eps0 m w_z^2))^(1/3), where e is the electron charge, eps0 the vacuum permittivity, m the ion mass and w_z the axial angular frequency of a single ion. For 171Yb+ at 0.5 MHz this is about 4.35 micrometers, and it falls as w_z^(2/3) and grows as m^(-1/3). In units of l the equilibrium positions u_j satisfy u_j = sum over k < j of 1 / (u_j - u_k)^2 minus sum over k > j of 1 / (u_k - u_j)^2, which balances the trap force against the Coulomb force on ion j. Two ions sit at +-(1/2)^(2/3) l, a spacing of 1.26 l or about 5.5 micrometers. Four ions sit at +-0.454 l and +-1.436 l.",
      },
      {
        heading: "Normal modes",
        level: "physics",
        body: "A chain of N ions has 3N vibrational normal modes, N along each axis. The lowest axial mode is the center-of-mass (COM) mode at w_z, with all ions moving together. The next is the stretch or breathing mode at sqrt(3) w_z, so for two ions the COM mode is 0.5 MHz and the breathing mode is about 0.87 MHz. A radial mode m lies below the radial frequency w_r by w_r,m^2 = w_r^2 - (w_z,m^2 - w_z^2) / 2, where w_z,m is the matching axial mode, so the radial band is compressed just below w_r. Every mode is a harmonic oscillator, and gates and cooling work by exciting or removing quanta of one mode.",
      },
      {
        heading: "The zigzag transition",
        level: "physics",
        body: "If the radial confinement is loosened or the chain is made longer, the lowest radial mode softens and finally reaches zero frequency. At that point the line is no longer stable and the chain buckles into a zigzag. For two ions the threshold is exactly w_r = w_z, and for long chains a fit gives roughly w_r / w_z = 0.73 N^0.86. With the default ratio of 5 the chain stays linear up to about 9 ions. The app's frequency sliders (axial 0.2 to 1.5 MHz, radial 0.5 to 5 MHz) let you cross this boundary.",
      },
      {
        heading: "Lamb-Dicke parameters",
        level: "mathematics",
        body: "The coupling of light to a mode is set by eta_i,m = b_i,m k sqrt(hbar / (2 m w_m)), where b_i,m is the amplitude of ion i in mode m (normalized so that the squares sum to 1 over the ions), k is the component of the laser wavevector along the mode, m the ion mass, w_m the mode angular frequency and hbar the reduced Planck constant. For a 355 nm Raman pair crossed at 90 degrees k is sqrt(2) times 2 pi / 355 nm, about 2.5e7 per meter. For one 171Yb+ ion at 0.5 MHz this gives eta of about 0.19, and for the COM mode of four ions b = 1/2 so eta is about 0.1, which is the default in the gate model. When eta^2 (2 nbar + 1) is much less than 1 the ion is in the Lamb-Dicke regime, where light couples a state to its first motional sidebands with strength eta Omega sqrt(n).",
      },
    ],
    caveat:
      "The chain model treats ions as point charges in a harmonic trap and ignores micromotion. It does not cover zigzag or two-dimensional crystals beyond the transition, or anharmonic traps.",
  },
  {
    id: "m06-lasers-and-colours",
    number: "06",
    title: "Lasers and Colors",
    summary:
      "A 171Yb+ machine uses a handful of wavelengths, each with one job. Most of them are invisible to the eye, and each is shaped by modulators and stabilized to a small fraction of the atomic linewidth.",
    anchor: "laser-cooling",
    alsoSee: ["laser-repump", "laser-raman", "aom-bank", "laser-lock"],
    sections: [
      {
        heading: "Which wavelength does what",
        level: "concept",
        body: "A 398.9 nm violet laser performs the first step of photoionization on neutral ytterbium. The 369.5 nm light (ultraviolet, invisible) does the finishing ionization step, Doppler cooling, optical pumping and detection. A 935.2 nm laser (infrared, invisible) returns the ion from the metastable 2D3/2 level to the cycle. Two beams at 355 nm (ultraviolet, invisible) drive Raman transitions whose difference frequency is the 12.6428 GHz qubit splitting. A separate 12.6428 GHz microwave field drives the same transition directly, and it is not light at all.",
      },
      {
        heading: "Why you cannot see them",
        level: "concept",
        body: "The eye responds from about 380 to 750 nm, so 369.5 nm, 355 nm and 935.2 nm beams are all invisible, and the 3D scene draws them in stylized colors. Operators locate these beams with fluorescent cards, infrared viewers or cameras, and above all with the ion itself, whose scattered 369.5 nm light is the signal. Ultraviolet light is a skin and eye hazard even when invisible, so the beam paths are enclosed. Microwave and RF fields are drawn as ribbons because they are not beams.",
      },
      {
        heading: "How each color is made",
        level: "engineering",
        body: "The 369.5 nm light comes from a 739 nm diode laser frequency-doubled in a crystal. The 935.2 nm light is a diode laser, and the 398.9 nm light is an external-cavity diode laser locked to a neutral ytterbium vapor reference. The 355 nm light is the third harmonic of a mode-locked Nd:YVO4 laser at 1064 nm, with a 76 MHz repetition rate whose comb of teeth provides both Raman tones. Each source is split into several paths, so one laser serves cooling, detection and pumping with different frequencies and powers.",
      },
      {
        heading: "AOMs, EOMs and fibers",
        level: "engineering",
        body: "An acousto-optic modulator (AOM) diffracts light off a sound wave, which shifts its frequency by the drive frequency (typically 80 to 200 MHz) and switches the beam on and off in tens to hundreds of nanoseconds. An electro-optic modulator (EOM) adds sidebands: 2.1 GHz and 14.7 GHz on the 369.5 nm light for optical pumping and for the F = 0 repump during cooling, and 3.07 GHz on the 935.2 nm light to cover both hyperfine levels of 2D3/2. Optical fibers carry the light from the laser table to the chamber, which cleans the beam profile and decouples table motion from beam pointing. Ultraviolet fibers slowly darken with use, so they are consumables.",
      },
      {
        heading: "Locks and how much drift matters",
        level: "physics",
        body: "The 369.5 nm line has a natural width of 2 pi times 19.6 MHz, so a laser that drifts by a few MHz changes the cooling noticeably. The scattering rate of a two-level ion is R = (Gamma / 2) s / (1 + s + (2 Delta / Gamma)^2), where Gamma is the decay rate, s = I / I_sat is the saturation parameter (laser intensity over the saturation intensity) and Delta is the detuning. With the app's defaults (s = 0.5, Delta = -0.6 Gamma) R is about 1e7 photons per second. Locks compare the laser with a stable reference, such as a wavemeter, a vapor cell or a reference cavity, and feed back to the cavity or current. The Raman beams are less sensitive to absolute frequency because only the difference matters, but the 33 THz detuning must still be stable.",
      },
    ],
    caveat:
      "This module covers the lasers of the default 171Yb+ machine. Other species use other wavelengths (module 14), and laser noise and addressing are treated in modules 9 and 12.",
  },
  {
    id: "m07-cooling",
    number: "07",
    title: "Cooling",
    summary:
      "Doppler cooling brings an ion from a loaded temperature near 1000 K to about 470 microkelvin, about 20 vibrational quanta at 0.5 MHz. Sideband and EIT cooling go on to the motional ground state, and a second ion species can do the cooling without disturbing the qubit.",
    anchor: "cooling-beam",
    alsoSee: ["cooling-transition", "repump-transition", "coolant-ion"],
    sections: [
      {
        heading: "Why the ion must be cold",
        level: "concept",
        body: "A freshly loaded ion has a kinetic energy of a thousand kelvin or more, and its motion is large and fast. A hot ion moves far from the beam focus and Doppler-broadens its own transition. Gates need the ion to stay within a small fraction of the laser wavelength so that the Lamb-Dicke condition holds. Cooling therefore comes first in every experiment, and again whenever something heats the ions.",
      },
      {
        heading: "Doppler cooling",
        level: "mathematics",
        body: "The cooling beam is tuned below resonance by about half a linewidth. An ion moving toward the beam sees the light Doppler-shifted closer to resonance, absorbs more photons, and loses momentum, while the re-emitted photons carry away energy in random directions. The balance of this friction and the heating from random recoil sets T_D = hbar Gamma / (2 kB), where hbar is the reduced Planck constant, Gamma the decay rate of the transition and kB the Boltzmann constant. For 171Yb+ with Gamma = 2 pi times 19.6 MHz, T_D is about 470 microkelvin, which at an axial frequency of 0.5 MHz is a mean of about 20 motional quanta, nbar of about Gamma / (2 w). The 369.5 nm light is ultraviolet and invisible.",
      },
      {
        heading: "Repumping keeps the cycle alive",
        level: "engineering",
        body: "About one in 200 excitations of the cooling transition ends in the long-lived 2D3/2 level, and an off-resonant excitation sometimes drops the ion into the F = 0 ground level. Cooling stops when the ion leaves the cycle, so a 935.2 nm laser (infrared, invisible) clears the D level and a 14.7 GHz sideband on the 369.5 nm beam returns the ion from F = 0. In the app model these sidebands are assumed to be present, and the repump rate is 2e7 per second. If either is missing, the ion goes dark within milliseconds and the operator sees the fluorescence fall away.",
      },
      {
        heading: "Sideband and EIT cooling",
        level: "physics",
        body: "To go below the Doppler limit the cooling light must resolve the motional sidebands, which a 19.6 MHz wide line cannot do at 0.5 MHz. In resolved-sideband cooling a Raman or narrow transition is tuned to the red sideband, which removes one quantum per cycle, and an optical-pumping step resets the internal state. The floor is nbar = (Gamma / 2 w)^2, where Gamma is the width of the quenched transition and w the mode frequency, about 0.01 for the app's defaults of 0.1 MHz and 0.5 MHz. EIT cooling uses a control field to create a narrow absorption feature that is placed at the red sideband, cooling many modes at once to nbar = (Gamma / 4 Delta)^2, where Delta is the control-field detuning (60 MHz, giving about 0.007). Both are modeled as a single rate equation for one mode, with the app's durations of 2 ms and 1 ms.",
      },
      {
        heading: "Sympathetic cooling",
        level: "engineering",
        body: "An ion of another species shares the chain modes through the Coulomb force, so cooling it cools the qubit ions as well. For 171Yb+ the usual coolant is 138Ba+ (cooling at 493.4 nm, visible green, repump at 650 nm), whose wavelengths are 120 nm or more from every Yb+ line, so scattered light does not disturb the qubits. Coupling is most effective when the masses are similar, and weaker when the coolant is much lighter or heavier. Sympathetic cooling is also used between the operations of a transport sequence (module 13).",
      },
    ],
    caveat:
      "The Doppler and sideband models are one-dimensional rate equations that reproduce the standard limits, not full master equations. The module does not cover polarization-gradient cooling, laser cooling in the presence of micromotion or cooling of the radial modes in detail.",
  },
  {
    id: "m08-qubit-and-levels",
    number: "08",
    title: "The Qubit and Its Levels",
    summary:
      "The 171Yb+ qubit is the pair of ground-state hyperfine levels separated by 12.6428 GHz. A few lasers prepare it, cycle it and keep it from leaking, and its field insensitivity is why its coherence is so long.",
    anchor: "qubit-states",
    alsoSee: ["pumping-transition", "repump-transition", "metastable-state", "qubit-transition"],
    sections: [
      {
        heading: "The clock qubit",
        level: "concept",
        body: "The state |0> is the 2S1/2 hyperfine level with F = 0 and |1> is the level with F = 1, both with mF = 0. They are separated by 12.6428 GHz and are stable for as long as nothing changes the field they sit in. The |1> state is the bright state because the cooling light can cycle between F = 1 and the excited F' = 0 level. The |0> state is dark because it is 12.6 GHz from the resonance and scatters almost nothing.",
      },
      {
        heading: "Preparation, cycling and repump",
        level: "engineering",
        body: "State preparation uses optical pumping: a 2.1 GHz sideband on the 369.5 nm light (ultraviolet, invisible) lifts F = 1 to F' = 1, which can decay into F = 0. Since no resonant light then touches F = 0, the ion collects there with about 99.9 percent probability. During cooling and detection the ion cycles on F = 1 to F' = 0, and a 14.7 GHz sideband returns any ion that leaks into F = 0. About one excitation in 200 decays to 2D3/2, which lives 52.7 ms, so a 935.2 nm laser (infrared, invisible) with a 3.07 GHz sideband returns it to the cycle.",
      },
      {
        heading: "Leakage",
        level: "concept",
        body: "Leakage means the ion leaves the two qubit levels, so the state is neither |0> nor |1> and the measurement is wrong. The most common route is the 2D3/2 level, which the repump handles. A collision or an off-resonant excitation can also put the ion into 2F7/2, which lives for years and needs a 638 nm laser to clear. The operator sees a leaked ion as a chain that stays dark when it should be bright, and the fix is to detect and recover rather than to correct the state.",
      },
      {
        heading: "Second-order field sensitivity",
        level: "physics",
        body: "Because the nuclear spin is 1/2, the energy of the mF = 0 levels shifts with the field B only at second order: nu = nu0 + 310.8 Hz per gauss^2 times B^2, where nu0 = 12.6428 GHz. A 5 gauss bias field, applied to separate the Zeeman levels and define the quantization axis, shifts the qubit by about 7.8 kHz. The sensitivity is 2 times 310.8 Hz/G^2 times B, or about 3.1 kHz per gauss at 5 gauss, so a noise of 20 microgauss rms moves the qubit by about 0.06 Hz. The mF = +-1 states shift by 1.4 MHz per gauss and are much more sensitive. Magnetic shielding and coils bring the noise down to this level.",
      },
      {
        heading: "Ramsey, echo and coherence",
        level: "mathematics",
        body: "A Ramsey experiment applies a pi/2 pulse, waits a time T, and applies a second pi/2 pulse. The probability of finding |1> is P1 = (1 + C cos(delta T + phi)) / 2, where delta is the detuning of the drive from the qubit, phi is the phase offset between the two pulses and C is the fringe contrast. The contrast decays as C = exp(-T / T2) for a simple dephasing rate, where T2 is the coherence time. A spin echo inserts a pi pulse in the middle of the wait and cancels any static detuning, leaving only noise that changes faster than T. The app's default fast dephasing rate is 0.2 per second, so the 2 ms Ramsey window shows the fringes and almost no decay.",
      },
    ],
    caveat:
      "The module describes the 171Yb+ level scheme only; other species differ (module 14). Hyperfine structure of the excited state, magnetic-field-dependent Zeeman splittings of F = 1 and the full cycling dynamics are simplified.",
  },
  {
    id: "m09-single-qubit-gates",
    number: "09",
    title: "Single-Qubit Gates",
    summary:
      "A single-qubit gate is a rotation of the Bloch vector, driven by a resonant pulse of microwave or Raman light. Z rotations are done in software, and a focused beam picks out one ion in the chain.",
    anchor: "qubit-transition",
    alsoSee: ["raman-transition", "microwave-horn", "addressing-beam", "awg"],
    sections: [
      {
        heading: "Rotations on the Bloch sphere",
        level: "concept",
        body: "A qubit state can be drawn as a point on a sphere whose poles are |0> and |1>. A resonant drive turns the point about an axis in the equatorial plane, with the angle set by pulse area. A pi pulse flips |0> to |1> and a pi/2 pulse puts the state on the equator. The phase of the drive chooses the axis, so x and y rotations differ only in the phase of the pulse.",
      },
      {
        heading: "Rabi oscillations",
        level: "mathematics",
        body: "A drive with Rabi frequency Omega and detuning delta from the qubit has the Hamiltonian H = (delta / 2) sigma_z + (Omega / 2)(cos(phi) sigma_x + sin(phi) sigma_y), where phi is the drive phase. The Bloch vector rotates at the generalized Rabi frequency W = sqrt(Omega^2 + delta^2), and a qubit starting in |0> reaches the probability P1(t) = (Omega^2 / W^2) sin^2(W t / 2). On resonance the pi pulse takes t = pi / Omega, so a microwave Rabi frequency of 2 pi times 50 kHz gives a 10 microsecond pi pulse and a Raman frequency of 2 pi times 500 kHz gives 1 microsecond. A detuning delta lowers the maximum transfer to Omega^2 / W^2, which is why drive frequency must be within a small fraction of Omega.",
      },
      {
        heading: "Microwave versus Raman",
        level: "engineering",
        body: "A microwave horn outside the chamber radiates at 12.6428 GHz, which is a wavelength of 2.4 cm and cannot be focused onto one ion. It drives all the ions together, has no momentum transfer and so does not touch the motion, and is cheap and very stable, with single-qubit errors near one part in a million reported. A Raman drive uses two 355 nm beams (ultraviolet, invisible) whose frequencies differ by 12.6428 GHz, tuned about 33 THz from the excited state. Focusing them selects a single ion and the beam geometry gives a momentum kick, which is required for entangling gates. Its limit is spontaneous scattering of photons from the far-detuned excited state, which falls as the detuning grows.",
      },
      {
        heading: "Individual addressing",
        level: "engineering",
        body: "A beam focused to a waist w of 1.8 micrometers addresses one ion in a chain whose spacing is 4.5 micrometers. The field amplitude at a neighbor at distance d is about exp(-(d / w)^2) of the peak, which is about 0.2 percent for those defaults. Acousto-optic deflectors or arrays of AOMs steer the beam and set its amplitude and phase for each ion. Residual crosstalk is cancelled by composite pulses or by tuning the beam shape, and the stability of the beam position over hours sets how often the system must be recalibrated.",
      },
      {
        heading: "Virtual Z rotations",
        level: "concept",
        body: "A rotation about z does not need a pulse. Adding an angle theta to the phase of all later pulses on the same ion has exactly the same effect on every later measurement, because the z axis is the quantization axis. This costs no time and adds no hardware error, since it only changes numbers in the control software. Any single-qubit gate can be written as a z rotation, one physical pulse, and another z rotation, so each needs at most one pulse.",
      },
    ],
    caveat:
      "The module uses a two-level model with a perfectly resonant, noise-free drive. It does not cover composite pulses in detail, light shifts, or the phase stability of the control electronics.",
  },
  {
    id: "m10-the-ms-gate",
    number: "10",
    title: "The Molmer-Sorensen Gate",
    summary:
      "The Molmer-Sorensen (MS) gate entangles two ions by pushing them along a loop in phase space that closes after tau = 2 pi / delta. Because the loop closes, the result does not depend on the thermal motion of the chain.",
    anchor: "raman-beams",
    alsoSee: ["normal-modes", "addressing-beam", "ion-chain"],
    sections: [
      {
        heading: "Entangling through shared motion",
        level: "concept",
        body: "Two ions cannot talk to each other directly, but both are coupled to the same vibrational mode. A pair of laser tones, detuned slightly above and below the qubit, exerts a force on the ions that depends on the spin in the x basis. Each ion is pushed along a path in position and momentum that depends on the spin state of the pair. The paths differ for parallel and anti-parallel spins, so the phases picked up differ too, and that difference is entanglement.",
      },
      {
        heading: "The phase-space loop",
        level: "mathematics",
        body: "Each spin eigenstate s sees a driven oscillator with strength lambda_s = s1 g1 + s2 g2, where s1 and s2 are the sigma_x eigenvalues (+1 or -1) of the two ions and g_i = eta_i Omega_i / 2 is the Lamb-Dicke parameter times the Rabi frequency per tone, halved. The motional displacement is alpha_s(t) = -(lambda_s / delta)(exp(i delta t) - 1) and the phase is Phi_s(t) = (lambda_s / delta)^2 (delta t - sin(delta t)), where delta is the detuning of the tones from the mode. The displacement traces a circle of radius lambda_s / delta in phase space that closes at tau = 2 pi / delta, and the phase equals twice the area enclosed. At that instant the motion is back where it started whatever the spin state, so spin and motion are no longer entangled.",
      },
      {
        heading: "The entangling angle",
        level: "mathematics",
        body: "The phase difference between the branches with lambda = +-(g1 + g2) and lambda = +-(g1 - g2) is chi(t) = 2 g1 g2 (delta t - sin(delta t)) / delta^2. At t = tau this is chi = 4 pi g1 g2 / delta^2, and the maximally entangling value pi/4, which is exp(i pi/4 sigma_x sigma_x), needs g1 g2 = delta^2 / 16. For identical ions that is g = delta / 4, so Omega = delta / (2 eta). A 30 microsecond gate has delta = 2 pi times 33.3 kHz, and with eta = 0.1 each tone needs Omega of about 2 pi times 167 kHz. A shorter gate needs a larger detuning and therefore more laser power for the same eta.",
      },
      {
        heading: "Sensitivity, heating and thermal motion",
        level: "physics",
        body: "If delta is off by a fraction epsilon, the loop does not close and leaves a spin-dependent displacement of about 2 pi epsilon lambda / delta. The thermal average of a displacement operator is exp(-|alpha|^2 (nbar + 1/2)), where alpha is the residual displacement and nbar the mean phonon number, so the leftover error is larger for a hotter mode. When the loop closes, the displacement does not depend on the initial motional state, which makes the gate insensitive to thermal motion to first order in eta. Heating adds random kicks while the force is on and degrades the loop, and the default budget panel (50 quanta per second, 30 microseconds) lists heating at about 7e-4 and residual motion from a 200 Hz detuning error at about 3e-4 as the two largest terms.",
      },
      {
        heading: "Spectator modes",
        level: "physics",
        body: "A chain of N ions has 3N modes, and the tones also drive the modes other than the target. Each one traces its own loop, and the gate is perfect only if all loops close or have a tiny radius. For two ions with a 0.5 MHz COM mode and a 0.87 MHz breathing mode, a 33 kHz detuning on the COM mode leaves the breathing mode about 330 kHz away, so its displacement is small. Crowded mode spectra in longer chains force slower gates or shaped pulses that close every loop at once. The app's gate model includes every mode exactly, which is why its error budget changes with chain length.",
      },
    ],
    caveat:
      "The model assumes the Lamb-Dicke regime, so higher-order terms in eta and carrier couplings are not included, and laser noise enters only through the separate error budget. The module does not cover pulse shaping or gates driven by microwaves or by amplitude modulation in detail.",
  },
  {
    id: "m11-readout",
    number: "11",
    title: "Readout",
    summary:
      "The bright state scatters millions of photons per second and the dark state scatters none. Counting them for a few hundred microseconds and comparing with a threshold tells the state with an error of a few tenths of a percent, limited by state changes during the window.",
    anchor: "collection-optics",
    alsoSee: ["imaging-objective", "pmt-array", "emccd-camera", "cooling-beam"],
    sections: [
      {
        heading: "Bright and dark",
        level: "concept",
        body: "The 369.5 nm light (ultraviolet, invisible) is tuned to the F = 1 to F' = 0 line, so an ion in |1> cycles and scatters about 1e7 photons per second. An ion in |0> is 12.6 GHz away from that resonance and scatters almost nothing. A lens collects a small fraction of the emitted light, about 80 thousand photons per second in the default model, and sends it to a detector. The measurement is destructive only in the sense that the state collapses, since the ion remains in its cycle.",
      },
      {
        heading: "Counting statistics",
        level: "mathematics",
        body: "The number of detected photons k in a window T is Poisson distributed, P(k) = mu^k exp(-mu) / k!, where mu is the mean count. The default bright rate of 80 kilocounts per second gives mu_bright = 24 in 300 microseconds and a dark rate of 400 per second gives mu_dark = 0.12. A shot is called bright when the count exceeds a threshold n_th. The two distributions overlap very little: with n_th = 2 the overlap error alone is about 1e-4. The remaining error comes from the ion changing state during the window.",
      },
      {
        heading: "Depumping during detection",
        level: "physics",
        body: "Off-resonant excitation to F' = 1 lets a dark ion decay into the bright manifold at a rate of about 20 per second in the default model, and lets a bright ion fall into the dark state at about 5 per second. A dark ion that is pumped early in the window produces many counts and is misread as bright, so the dark error is about r T (1 - n_th / (R_b T)), where r is the pumping rate, T the window, R_b the bright count rate and n_th the threshold. This trade-off sets an optimum: a longer window reduces the Poisson overlap but allows more pumping. With the defaults the optimum threshold is 8 counts and the average error is about 0.2 percent, and it rises to about 0.5 percent at 1 millisecond.",
      },
      {
        heading: "PMT versus EMCCD",
        level: "engineering",
        body: "A photomultiplier tube (PMT) or single-photon detector counts photons with almost no read noise, and its signal is a plain Poisson count. A PMT array can sit behind a fiber or a lens array so that each ion lands on its own channel. An electron-multiplying CCD (EMCCD) images the whole chain at once and lets you see ion order and loss, but the multiplication adds an excess noise factor with F^2 = 2 and the camera has read noise, so the counts are broader than Poisson. Frame readout also takes longer, so a camera usually needs a longer window and is used for diagnostics or for slower experiments.",
      },
      {
        heading: "Collection optics and the 99.9 percent range",
        level: "physics",
        body: "A lens with numerical aperture NA collects a fraction of the emitted light of about (1 - sqrt(1 - NA^2)) / 2, which is about 4 percent for NA = 0.4. Losses in the optics and the detector quantum efficiency bring this down to a fraction of a percent, consistent with 80 kilocounts per second out of 1e7 scattered. Fidelities of 99.9 percent and above have been reported in several experiments with larger collection, longer lived shelving states, or both, while the default sliders give about 99.8 percent. Raising the count rate helps because it allows a shorter window and so less depumping.",
      },
    ],
    caveat:
      "The detection model uses a Poisson (PMT) or Gaussian (EMCCD) count distribution with fixed pumping rates. It does not cover crosstalk between neighboring ions on the detector, background drift, or mid-circuit measurement that spares the other ions.",
  },
  {
    id: "m12-heating-and-noise",
    number: "12",
    title: "Heating, Noise and the Error Budget",
    summary:
      "A gate fails through a handful of separate mechanisms: motional heating, leftover motion, laser noise, magnetic noise, crosstalk, light scattering and collisions. For default settings they add up to about 1e-3, which is a fidelity of about 99.9 percent.",
    anchor: "addressing-beam",
    alsoSee: ["magnetic-shield", "vibration-isolation", "dc-dac-boards", "aom-bank"],
    sections: [
      {
        heading: "Where errors come from",
        level: "concept",
        body: "Each error source is a physical mechanism with its own knob. Motional heating and residual motion spoil the loop of the entangling gate. Laser amplitude and phase noise give the wrong rotation angle or the wrong phase. Magnetic noise dephases the qubit, light in the wings of the beam touches neighboring ions, scattered photons ruin the state, and a collision with a gas molecule affects the whole chain. The error budget lists each one separately so that an operator can see which to improve first.",
      },
      {
        heading: "Anomalous heating",
        level: "physics",
        body: "Electric-field noise at the ion position at the mode frequency pumps quanta into the motion at the rate n_dot = e^2 S_E(w) / (4 m hbar w), where e is the ion charge, S_E the spectral density of electric-field noise, m the mass, hbar the reduced Planck constant and w the mode angular frequency. The default of 50 quanta per second at 0.5 MHz corresponds to S_E of about 7e-13 V^2 per m^2 per Hz. Measured rates range from about 1 to well over 1e3 quanta per second and are larger than thermal (Johnson) noise explains, hence anomalous. They rise as the electrodes get closer and as the surface gets dirty, and they fall with cleaning and with cooling the trap (Brownnutt et al., RMP 87, 1419 (2015)).",
      },
      {
        heading: "Laser noise and scattering",
        level: "physics",
        body: "A relative amplitude error epsilon changes the entangling angle by about 2 epsilon times pi/4, and the default 0.2 percent noise costs about 1e-5. A random phase error with rms sigma in radians costs about sigma^2, so 3 milliradians gives about 9e-6. The Raman beams also scatter photons from the far-detuned excited state, an error that grows with the beam intensity and the gate time and falls with detuning, and it is about 4e-5 at the defaults with a 33 THz detuning. All of these come from the 355 nm beams (ultraviolet, invisible) and from the electronics driving the modulators.",
      },
      {
        heading: "Magnetic noise, crosstalk and gas",
        level: "engineering",
        body: "A field noise of 20 microgauss rms on the clock qubit shifts it by about 0.06 Hz, which contributes only about 1e-10 over a 30 microsecond gate. Slow drift matters over seconds and minutes, for instance in Ramsey experiments, and is handled by shielding, coils and mains-synchronized triggering. Crosstalk follows from the beam waist: for 1.8 micrometers and a 4.5 micrometer spacing the amplitude at a neighbor is about 0.2 percent, giving about 5e-6. A background gas collision has a probability of about 2e-8 per gate for two ions at 1e-11 mbar, so it matters for long runs more than for one gate.",
      },
      {
        heading: "Adding up the budget",
        level: "mathematics",
        body: "To first order the total infidelity is the sum of the individual infidelities, 1 - F = sum over i of epsilon_i, where F is the gate fidelity and epsilon_i the error from mechanism i. This overestimates slightly when the terms are large, because errors that overlap are counted twice. The default panel shows heating at about 6.5e-4, residual motion at 2.8e-4, scattering at 3.7e-5, intensity noise at 1e-5, phase noise at 9e-6, crosstalk at 5e-6, with field noise and collisions negligible. The total is about 1.0e-3 and the fidelity about 99.9 percent. Reducing the largest term by half helps more than eliminating the smallest ones.",
      },
    ],
    caveat:
      "The budget is a simplified first-order sum. It leaves out leakage, state preparation and measurement errors, drifts in calibration, and correlated noise across a long circuit. Its numbers are typical values, not a measurement of one apparatus.",
  },
  {
    id: "m13-shuttling-and-qccd",
    number: "13",
    title: "Shuttling and the QCCD",
    summary:
      "A quantum charge-coupled device (QCCD) moves ions between zones on a segmented chip by changing DC voltages. Transport must be gentle, because motion adds heat, and a coolant ion removes that heat.",
    anchor: "qccd-chip",
    alsoSee: ["gate-zone", "x-junction", "coolant-ion", "waveform-timeline"],
    sections: [
      {
        heading: "The QCCD idea",
        level: "concept",
        body: "Instead of one long chain, a QCCD holds many short chains in separate zones of one chip. Zones are specialized: loading, storage, gates, and readout. Ions are moved from zone to zone by electric fields, so any two qubits can be brought together for a gate, and each gate happens in a short chain with few modes (two ions per zone in the default model). This is the architecture proposed by Kielpinski, Monroe and Wineland (Nature 417, 709 (2002)).",
      },
      {
        heading: "DC waveforms",
        level: "engineering",
        body: "The demonstration chip has 11 DC segments on a pitch of 110 micrometers, with the ion about 51 micrometers above the surface. Moving the ion means changing the voltages so that the axial potential minimum travels along the line. For each instant a minimum-norm set of voltages is solved such that the potential has a stationary point at the commanded position with the commanded curvature. The position follows a minimum-jerk profile s(u) = 10 u^3 - 15 u^4 + 6 u^5, with u the fraction of the move done, and the voltages stay within the +-10 V of a typical DAC board.",
      },
      {
        heading: "Transport heating",
        level: "physics",
        body: "A well that moves with position x0(t) pushes the ion with a force of -m times the well acceleration, and the quanta added to a mode of angular frequency w are n = (m / (2 hbar w)) |integral of x0''(t) exp(i w t) dt|^2. Here m is the ion mass, hbar the reduced Planck constant and x0'' the acceleration of the well. Only the Fourier component of the acceleration at the mode frequency heats the ion, so slow moves and smooth ends add almost nothing, and fast, abrupt ones add many quanta. The default move is 440 micrometers (four segment pitches) in 60 microseconds at an axial frequency of 1 MHz, which is gentle enough that the model leaves only a small excitation. Real transport also suffers from stray fields, voltage noise and anharmonicity that this estimate omits.",
      },
      {
        heading: "Separation and junctions",
        level: "engineering",
        body: "Splitting a two-ion chain into two single ions is the hardest step, because the axial well must be made flat and then double. The default model takes 200 microseconds for it, longer than a gate. An X or Y junction lets ions turn corners on the chip, which requires RF electrodes shaped so that the pseudopotential minimum can pass through without leaving a barrier, and the demonstrations are described by Blakestad et al., PRA 84, 032314 (2011). The compiler in this app charges 100 microseconds for a zone-to-zone hop.",
      },
      {
        heading: "Sympathetic recooling",
        level: "engineering",
        body: "Transport, separation and merging leave the ions hot, and the qubit ions cannot be cooled directly without losing their state. A coolant ion of another species or isotope travels with the pair and is laser-cooled, while the Coulomb force draws heat out of the pair. The default coolant damping rate is 5e4 per second, a time constant of 20 microseconds. A coolant that is much lighter or heavier than the qubit ion exchanges energy less efficiently, so mass ratios matter and the chain modes must be computed with mass weights.",
      },
    ],
    caveat:
      "The waveform solver is a simplified minimum-norm model, and transport heating is a classical estimate that gives the right scale for hot ions and a lower bound for cold ones. The module does not cover radial frequencies during transport, RF null shifts, or junction design in detail.",
  },
  {
    id: "m14-species",
    number: "14",
    title: "Species Compared",
    summary:
      "171Yb+, 40Ca+, 138Ba+, 137Ba+ and 88Sr+ differ in qubit type, wavelengths and mass. The choice sets which lasers are needed, how sensitive the qubit is to the field, and which species can cool which.",
    anchor: "ion-atom",
    alsoSee: ["qubit-states", "cooling-transition", "repump-transition", "coolant-ion"],
    sections: [
      {
        heading: "What a species must provide",
        level: "concept",
        body: "A useful ion has one outer electron after ionization, so its spectrum is simple. It needs a strong transition that can cycle many times for cooling and detection, a way to return the ion if it leaks, and two long-lived levels for the qubit. All of it must be reachable with lasers that can be built and stabilized. Different species meet these needs in different ways, which is why labs differ.",
      },
      {
        heading: "171Yb+, the hyperfine clock",
        level: "engineering",
        body: "171Yb+ has a nuclear spin of 1/2 and a hyperfine qubit at 12.6428 GHz with only second-order magnetic sensitivity of 310.8 Hz per gauss^2. Cooling and detection use the 369.5 nm line (ultraviolet, invisible) with a width of 19.6 MHz, and the repump is 935.2 nm (infrared, invisible), needed for about 0.5 percent of decays. Gates use Raman light at 355 nm (ultraviolet, invisible) or microwaves. The ion has a mass of 170.9 amu and is loaded from neutral ytterbium with 398.9 nm and 369.5 nm light.",
      },
      {
        heading: "40Ca+, the optical qubit",
        level: "engineering",
        body: "40Ca+ has no nuclear spin, and its qubit is the S1/2 to D5/2 quadrupole transition at 729 nm, visible red. The D5/2 level lives 1.17 seconds, which caps coherence, and the transition is first-order sensitive to the field at a few MHz per gauss, so it needs shielding and a laser with a sub-hertz linewidth. Cooling uses 396.85 nm (visible violet), and about 6.5 percent of decays go to D3/2 and need an 866.2 nm repump (infrared, invisible). An 854.2 nm laser (infrared, invisible) quenches D5/2 quickly to reset the qubit. The qubit is driven by a single laser that resolves motional sidebands.",
      },
      {
        heading: "Barium and strontium",
        level: "engineering",
        body: "138Ba+ cools at 493.4 nm (visible green) with a 650 nm repump, and about 24 percent of decays go to D3/2, so the repump matters more here. It offers a Zeeman qubit with first-order sensitivity of 2.8 MHz per gauss, or an optical qubit at 1762 nm (infrared, invisible). 137Ba+ has a nuclear spin of 3/2 and a hyperfine clock qubit at 8.0377 GHz with second-order sensitivity of 3.1 kHz per gauss^2. 88Sr+ cools at 421.67 nm with a 1091.8 nm repump (infrared, invisible), and has a 674 nm qubit line, and is used chiefly as a coolant.",
      },
      {
        heading: "Which species cools which",
        level: "concept",
        body: "A coolant should leave the qubit alone, so its wavelengths must be far from every qubit-ion line. Yb+ is cooled by Ba+, since 493.4 nm is more than 120 nm from 369.5 nm. Ca+ is cooled by Sr+. The 137Ba+ clock qubit is also cooled by 138Ba+. The two species must be trapped in the same chain, and the lighter or heavier mass changes the mode structure.",
      },
      {
        heading: "Mass and wavelength set the Lamb-Dicke parameter",
        level: "physics",
        body: "The coupling of light to motion is eta = k sqrt(hbar / (2 m w)), where k is the effective wavevector, m the mass, w the angular mode frequency and hbar the reduced Planck constant. A light ion has a larger eta at the same frequency. For 40Ca+ with a single 729.147 nm beam on the axis, k is 2 pi / 729.147 nm = 8.6e6 per meter and eta is about 0.14 at 0.5 MHz. For 171Yb+ with 355 nm Raman beams crossed at 90 degrees, k is about 2.5e7 per meter and eta is about 0.19, in spite of the heavier mass. Larger eta makes gates faster for the same laser power but takes the ion further from the Lamb-Dicke regime.",
      },
    ],
    caveat:
      "Level energies, lifetimes and branching ratios are taken from the literature and rounded, and the module covers only the five species in this app. It does not cover isotope shifts, hyperfine details of 137Ba+ or species such as Be+, Mg+ or Cd+.",
  },
  {
    id: "m15-all-to-all",
    number: "15",
    title: "All-to-All Connectivity",
    summary:
      "Every ion in a chain can be entangled with every other ion through the shared motion, so a circuit compiles directly to MS gates. A device where only neighbors interact pays for distant pairs with extra swaps.",
    anchor: "normal-modes",
    alsoSee: ["ion-chain", "addressing-beam", "raman-beams"],
    sections: [
      {
        heading: "Any pair through the same modes",
        level: "concept",
        body: "All the ions in a chain take part in the same vibrational modes. The gate beams act on two chosen ions, and the force on them excites a mode in which every ion moves, so the other ions are carried along but are not entangled. The two ions do not need to be neighbors, because the coupling goes through the mode and not through direct contact. The pair at the ends of the chain is as good as a pair in the middle, up to small differences in mode amplitude.",
      },
      {
        heading: "The native gate set",
        level: "engineering",
        body: "The native operations are rotations about an axis in the xy plane, z rotations done in software, and the entangling gate XX(theta) = exp(-i theta X X) on any pair. A CNOT is one XX(pi/4) plus a few single-qubit rotations, and a Hadamard or a Toffoli is built from the same pieces. The compiler in this app converts a circuit into this native set and a pulse schedule, with 1 microsecond for a pi pulse and 250 microseconds for initialization. Because there is no routing, the number of two-qubit gates stays equal to the number in the circuit.",
      },
      {
        heading: "Why distance does not matter",
        level: "physics",
        body: "The entangling phase between ions i and j is chi_ij = 2 times the sum over modes m of g_i,m g_j,m (delta_m t - sin(delta_m t)) / delta_m^2, to leading order, where g_i,m = eta_i,m Omega_i / 2 is the coupling of ion i to mode m and delta_m is the detuning from that mode. Every mode amplitude b_i,m in eta_i,m = b_i,m k sqrt(hbar / (2 m w_m)) is typically non-zero for every ion, so the coupling does not fall with distance as a direct interaction would. Distance enters only through the sign and size of the mode amplitudes. In a long chain the mode frequencies crowd together, so a gate between far ions may need a longer time or a shaped pulse to keep the other modes from spoiling the loop.",
      },
      {
        heading: "Routing overhead on a nearest-neighbor line",
        level: "engineering",
        body: "On a device where only adjacent qubits interact, a gate between qubits d positions apart needs d - 1 swaps first. A swap is three two-qubit gates. For an 8-qubit line a single gate between the two end qubits costs 1 + 3 x 6 = 19 two-qubit gates, against 1 on an all-to-all chain, as counted by the app's line-routing estimate. At a gate fidelity of 99.9 percent, 19 gates cost about 2 percent. A good compiler and a good qubit layout reduce this for many circuits, and the worst case is not typical.",
      },
      {
        heading: "A neutral comparison",
        level: "concept",
        body: "Superconducting processors at about 10 mK usually connect each qubit only to its nearest neighbors on a chip, and they run gates in tens of nanoseconds. A swap there costs three fast gates, so routing is cheaper in time even though it is not free in fidelity. A trapped-ion chain avoids routing inside the chain but runs gates in tens to hundreds of microseconds, and the all-to-all property holds only within one chain or zone. Between chains, ions must be moved or linked by photons (modules 13 and 16).",
      },
    ],
    caveat:
      "The routing count assumes a simple strategy on a line, with no layout optimization. The module does not cover mode crowding in chains beyond tens of ions, pulse-shaped gates in detail, or other connectivity layouts such as grids.",
  },
  {
    id: "m16-scaling",
    number: "16",
    title: "Scaling and Its Limits",
    summary:
      "The obstacles to many more qubits are practical rather than basic: addressing many ions with light, moving them quickly, wiring thousands of electrodes, fabricating traps, and bringing light onto the chip. QCCD zones and photonic links are directions being pursued, not solved problems.",
    anchor: "qccd-chip",
    alsoSee: ["dc-dac-boards", "addressing-optics", "x-junction", "trap-package"],
    sections: [
      {
        heading: "Why one long chain stops",
        level: "physics",
        body: "A longer chain needs a larger ratio of radial to axial frequency to stay linear, roughly w_r / w_z of at least 0.73 N^0.86 for N ions, where w_r and w_z are the radial and axial angular frequencies. For 50 ions this is about 21, and at a 2.5 MHz radial frequency the axial frequency must be near 0.12 MHz. A weak axial well means slow motion, so gates must slow down too, and the mode frequencies crowd, so the sets of loops are harder to close. Heating rates and sensitivity to noise on the lowest modes also grow. Chains of tens of ions have been operated, and each further factor of two is harder than the last.",
      },
      {
        heading: "Laser addressing",
        level: "engineering",
        body: "Each ion needs a beam focused to about 1.8 micrometers that holds its position to a fraction of that, with amplitude and phase that are controlled to about a percent in the beam and about a milliradian in phase. The optics for 355 nm light (ultraviolet, invisible) are damaged slowly by the light itself, so lenses and fibers age. More ions mean more modulator channels, more drive electronics and more crosstalk between neighbors. A single multi-channel acousto-optic device can serve a line of ions, but a two-dimensional array of zones needs a different approach.",
      },
      {
        heading: "Shuttling speed and heating",
        level: "engineering",
        body: "In the app's default timing a hop between zones costs 100 microseconds and a separation 200 microseconds, against 30 microseconds for the gate. A transport-heavy circuit therefore spends most of its time moving ions and recooling them. Faster transport adds heat, and heat needs a cooling step before the next gate. The speed of a QCCD is set by the compromise among distance, voltage limits, and the oscillation frequencies of the ions, and not by any one component.",
      },
      {
        heading: "Wiring, electronics and fabrication",
        level: "engineering",
        body: "Each DC electrode needs its own low-noise DAC channel, with a filter and a wire through the vacuum flange. The demonstration chip has 11 segments and DAC boards rated to +-10 V, and a large device would need thousands of channels. Surface traps must be fabricated with micrometer gaps, with high yield, low surface roughness and little charging of exposed insulators by stray light. Integrated waveguides and grating couplers can deliver light to the ions from within the chip and have been demonstrated for single ions, but losses at ultraviolet wavelengths and the difficulty of making many identical couplers are open issues.",
      },
      {
        heading: "Directions: QCCD and photonic links",
        level: "concept",
        body: "A QCCD scales by adding zones and junctions on a bigger chip, which depends on the shuttling, wiring and fabrication items above. A photonic link scales by connecting separate traps through photons that entangle remote ions. Remote entanglement rates of the order of ten to a few hundred per second have been reported, which is slow compared with a gate and so limits the circuits that can span modules. Both directions combine in proposals, and neither has been shown at the size of a useful fault-tolerant machine.",
      },
      {
        heading: "Superconducting scaling, briefly",
        level: "concept",
        body: "Superconducting devices have their own limits. Their control wiring and heat load must fit into a refrigerator at about 10 mK, device parameters vary between qubits, and crosstalk grows with density. They benefit from chip fabrication methods and from gates that are a thousand times faster. Neither platform has a demonstrated route to millions of physical qubits.",
      },
    ],
    caveat:
      "This module lists open engineering problems and does not predict which will be solved first or by whom. The numbers for large systems are extrapolations from the default model, and published demonstrations should be consulted for current records.",
  },
];

export const MODULE_BY_ID: Map<string, LearningModule> = new Map(MODULES.map((m) => [m.id, m]));
