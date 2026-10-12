import type { ContentRecord } from "../schema";

/** Prose for the trap stage. Structure lives in `components/trap.ts`; the QCCD stage is written elsewhere. */
export const TRAP_STAGE_CONTENT: Record<string, ContentRecord> = {
  "trap-body": {
    tagline: "The Paul trap: four rods or a surface chip that hold ions in a line with RF and DC fields.",
    summary:
      "The trap is the device that holds the ions. It comes in two forms that you can switch between: a four-rod or blade trap, in which metal electrodes surround the axis, and a surface-electrode chip trap, in which flat electrodes on a substrate hold the ions about 50 to 100 micrometers above the surface. In both, an oscillating RF voltage confines the ions in the two radial directions and DC voltages confine them along the axis.",
    why: "No static field can hold a charge in free space, so the machine needs an RF trap to keep the ions still long enough to cool them and run gates. Everything else in the machine acts on ions that this device is holding.",
    whatBreaks:
      "If the RF amplitude drifts or the trap is dirty, the radial frequency changes and the operator sees fluorescence and gate errors drift, or the ions melt out of the crystal. A shorted electrode or a patch of stray charge pushes the ions off the field null and increases motional heating.",
    engineering:
      "A rod or blade trap has two RF electrodes and two grounded ones, with a distance to the axis of a few hundred micrometers to about a millimeter, and DC endcaps. It gives deep wells and large optical access. A chip trap is a set of metal strips on a ceramic, quartz or silicon substrate: two RF rails, a segmented DC strip and extra DC electrodes. Chips are made with lithography, so many segments and several zones can be put on one device, which is the route to larger machines. The cost is a shallower well and higher heating rates close to the surface. The default radial frequency is about 2.5 MHz and the default axial frequency about 0.5 MHz.",
    physics:
      "The ions sit on the line where the RF field is zero. The motion of a single ion in the radial plane follows the Mathieu equation, whose solutions are stable for suitable values of the parameters a and q. In the lowest-order approximation the slow (secular) motion has the angular frequency omega_secular = (Omega / 2) sqrt(a + q^2 / 2), which is the motion in the pseudopotential. On top of it the ion has a small, fast micromotion at the drive frequency, which vanishes on the nodal line.",
    mathematics:
      "u'' + (a - 2 q cos(2 xi)) u = 0, with xi = Omega t / 2. Here u is the ion position along x or y, a is set by the static voltages, q = 2 e V / (m r0^2 Omega^2) is set by the RF amplitude V, e is the charge, m the mass, r0 the electrode distance to the axis and Omega the RF angular frequency. With a = 0 the motion is stable for q below about 0.91.",
    quantities: [
      { label: "Radial secular frequency", value: "2 to 3", unit: "MHz", class: "typical", source: "Wineland et al., J. Res. NIST 103, 259 (1998)" },
      { label: "Axial frequency", value: "0.3 to 1", unit: "MHz", class: "typical" },
      { label: "Ion height above chip", value: "50 to 100", unit: "µm", class: "typical" },
      { label: "Rod trap electrode distance r0", value: "about 250", unit: "µm", class: "architecture-dependent", note: "Default in this simulator." },
    ],
    simplifiedModel:
      "The secular frequency is the lowest-order approximation (Omega / 2) sqrt(a + q^2 / 2), which is accurate only for small q, and the stability boundaries come from the Mathieu equation.",
  },

  "rf-electrodes": {
    tagline: "The electrodes driven at 20 to 50 MHz that make the radial pseudopotential.",
    summary:
      "The RF electrodes carry a voltage that oscillates at 20 to 50 MHz and reaches tens to hundreds of volts. This oscillating field is zero on the trap axis and grows away from it, and the time-averaged force pushes each ion back to the axis. In the rod trap they are two of the four rods, and in the chip trap they are the two rails on either side of the DC strip.",
    why: "They are the only part of the trap that confines the ions in the radial plane. Without RF there is no confinement at all, and the ions leave in microseconds to milliseconds.",
    whatBreaks:
      "If the RF amplitude drops, the radial frequency falls and the ions heat or escape. If the frequency or the amplitude drifts, the operator sees the ion fluorescence and gate fidelity drift. A discharge between electrodes (RF breakdown) shows as a sudden loss of the ions and sometimes a damaged chip.",
    engineering:
      "The RF is made by an amplifier and stepped up by a helical resonator, a tuned coil in a can whose loaded quality factor is a few hundred. The resonator output goes through an RF feedthrough to the trap electrodes. The default rod trap runs at 30 MHz and 450 V, and the default chip at 22 MHz and 45 V. A small pick-off measures the amplitude so that a feedback loop can hold it. Any difference in RF phase or amplitude on the two sides pushes the null off the axis and causes excess micromotion, which is removed with compensation voltages on the DC electrodes. The RF is an oscillating electric field and not light.",
    physics:
      "The time-averaged potential an ion feels in an RF field E_rf is the pseudopotential Psi = e^2 |E_rf|^2 / (4 m Omega^2), where e is the ion charge, m its mass and Omega the drive angular frequency. For a linear trap this gives a harmonic radial well, with q = 2 e V / (m r0^2 Omega^2) and a secular frequency omega = (Omega / 2) sqrt(a + q^2 / 2). The usual operating point is q around 0.2 to 0.4, well inside the stable region (q < 0.91 at a = 0). Stray static fields displace the ion from the RF null, where the field it sees is not zero, and this adds micromotion.",
    mathematics:
      "Psi = e^2 |E_rf|^2 / (4 m Omega^2): Psi is the pseudopotential energy, e the charge, E_rf the amplitude of the RF field, m the mass, Omega the drive angular frequency. omega_secular = (Omega / 2) sqrt(a + q^2 / 2): the radial oscillation frequency, with a and q the Mathieu parameters. For a = 0 this is omega_secular = Omega q / (2 sqrt(2)).",
    quantities: [
      { label: "RF drive frequency", value: "20 to 50", unit: "MHz", class: "typical", source: "Siverns et al., Appl. Phys. B 107, 921 (2012)" },
      { label: "RF amplitude, rod trap default", value: "450", unit: "V", class: "typical" },
      { label: "RF amplitude, chip default", value: "45", unit: "V", class: "typical" },
      { label: "Mathieu q at the operating point", value: "about 0.2 to 0.4", class: "approximate" },
    ],
    simplifiedModel:
      "The secular frequency is the lowest-order approximation (Omega / 2) sqrt(a + q^2 / 2), which is accurate only for small q, and the stability boundaries come from the Mathieu equation.",
  },

  "dc-electrodes": {
    tagline: "Segmented static electrodes that set the axial well and push the ion onto the RF null.",
    summary:
      "The DC electrodes carry static voltages of a few volts to tens of volts. Together they make the axial potential well that keeps the ions from sliding along the trap axis, and they supply small compensation voltages that move the ion onto the RF null. On a chip trap they are a row of segments, for example eleven of them at a pitch of about 110 micrometers in this simulator.",
    why: "The RF field confines the ions only in the radial plane, so the axis needs its own static well. Segmentation lets the machine change the well shape, remove stray fields and later move the ions between zones.",
    whatBreaks:
      "If a DAC channel drifts or is noisy, the axial frequency drifts and the operator sees the ion spacing change and the gate detuning move. Stray charge on the chip makes a field that pushes the ions off the RF null, which increases micromotion and heating until the voltages are re-tuned.",
    engineering:
      "Each segment is connected to one channel of a multi-channel DAC board, with a range of about plus or minus 10 V in this machine, through feedthroughs and a low-pass RC filter near the trap. Filters remove electronic noise at the ion's secular frequencies, which would otherwise heat the motion. Compensation voltages are tuned by minimizing the micromotion seen in the fluorescence. The same segmented design carries ions between zones in a multi-zone chip, which is the next stage down.",
    physics:
      "The potential of the segments is linear in the applied voltages, so the total DC potential along the axis is the sum of each segment's voltage times its unit potential. The ion sits at the minimum of this potential, and the axial frequency is set by its curvature: m omega_z^2 = e d2Phi/dz2. A well curvature that works for about 0.5 MHz needs a few volts on a chip at about 100 micrometers height, while a rod trap needs more. The static field is also anti-trapping in the radial plane, which reduces the radial frequency slightly.",
    mathematics:
      "Phi(z) = sum_i V_i phi_i(z): the potential is a sum over segments, V_i the voltage on segment i and phi_i(z) its potential at 1 V. m omega_z^2 = e d2Phi/dz2 at the ion: m is the ion mass, omega_z the axial angular frequency, e the charge, and the second derivative of the potential along z at the ion position.",
    quantities: [
      { label: "Axial frequency", value: "0.3 to 1", unit: "MHz", class: "typical" },
      { label: "DAC range", value: "about ±10", unit: "V", class: "typical", note: "Default in this simulator." },
      { label: "Segment pitch", value: "about 110", unit: "µm", class: "architecture-dependent", note: "Default chip in this simulator." },
    ],
  },

  endcaps: {
    tagline: "End electrodes at a few hundred volts or less that close the trap along its axis.",
    summary:
      "The endcaps close the trap along the axis. In a rod trap they are separate electrodes, such as rings or needles, at the two ends of the rods, held at a positive DC voltage that pushes the ions back towards the middle. In a chip trap the outermost DC segments do the same job. The resulting axial frequency is 0.3 to 1 MHz.",
    why: "The RF pseudopotential confines the ions only radially. Without endcaps the ions would leave along the trap axis.",
    whatBreaks:
      "If an endcap voltage drifts, the axial frequency drifts, and the operator sees the ion spacing change and gate detunings go off. A shorted or charged endcap pushes the chain to one side.",
    engineering:
      "Rod trap endcaps are rings, needles or the end segments of segmented rods. They are driven by DC supplies through filters, with a voltage of tens to a few hundred volts that depends on the electrode spacing. A smaller trap needs a lower voltage for the same frequency. The endcap voltage is the main control of the axial frequency, so the supply needs to be very stable.",
    physics:
      "Near the center the endcap potential is harmonic along the axis, with omega_z = sqrt(2 e kappa U / (m z0^2)). The static field is anti-trapping in the radial plane, so the radial secular frequency is reduced to omega_r^2 = omega_secular^2 - omega_z^2 / 2.",
    mathematics:
      "omega_z = sqrt(2 e kappa U / (m z0^2)): e is the charge, kappa a geometry factor below 1, U the endcap voltage, m the ion mass, z0 the distance from the center to an endcap. omega_r^2 = omega_secular^2 - omega_z^2 / 2 gives the radial frequency after the anti-trapping term.",
    quantities: [
      { label: "Axial frequency", value: "0.3 to 1", unit: "MHz", class: "typical" },
      { label: "Endcap voltage, rod trap", value: "tens to a few hundred", unit: "V", class: "architecture-dependent" },
    ],
  },

  "trap-package": {
    tagline: "A ceramic carrier with wire bonds that connects the chip to the vacuum wiring.",
    summary:
      "The trap package is the ceramic carrier that holds the chip and routes its electrodes out to pins. Thin gold wires, called wire bonds, run from the pads on the chip to the carrier, and the pins connect to the cables going to the feedthroughs. It also conducts heat away from the chip.",
    why: "A chip with dozens of electrodes that are tens of micrometers wide cannot be wired by hand. The carrier turns them into pins that can be connected, bake without damage, and be handled.",
    whatBreaks:
      "A broken wire bond means a lost electrode voltage, and the operator sees an axial well that cannot be formed or a lost compensation channel. Poor heat contact makes the chip warm up with RF power and causes drifting frequencies and extra background gas. Charge buildup on exposed ceramic from UV light shifts the field at the ions.",
    engineering:
      "Carriers are alumina or aluminum nitride, with metal traces to a pin grid array or contact pads. Wire bonds are gold, about 25 micrometers thick, and bonding the chip to the carrier makes the electrical contact. All metals and platings are chosen to be non-magnetic and bakeable, which rules out nickel under gold. Capacitors or filters on the carrier or on a nearby board hold the DC electrodes at RF ground. Dielectric surfaces are placed out of direct line of sight to the UV beams where possible.",
    quantities: [
      { label: "Wire-bond diameter", value: "about 25", unit: "µm", class: "typical" },
      { label: "Carrier pins", value: "tens to over 100", class: "architecture-dependent" },
    ],
  },

  "atom-oven": {
    tagline: "A resistively heated tube that sends a beam of neutral ytterbium atoms through the trap.",
    summary:
      "The atom oven is a small metal tube packed with ytterbium that is heated by a current of a few amperes to a few hundred degrees Celsius. Atoms leave through a collimating slit as a beam of neutral atoms aimed through the trapping zone, where lasers ionize some of them. It is switched on for a short time during loading and off afterwards.",
    why: "The ions come from neutral atoms, and the oven is the only source of them. A well-aimed beam loads the trap quickly while keeping the vapor and the coating on the electrodes small.",
    whatBreaks:
      "An empty or misaimed oven gives no atoms, and the operator sees no ions despite correct lasers. An oven left on raises the pressure and coats the trap with ytterbium, which creates stray fields and shorted electrodes.",
    engineering:
      "The oven is a thin stainless steel or tantalum tube about a millimeter across, filled with ytterbium metal, with current leads welded to its ends. It reaches the vapor pressure needed at a few hundred degrees Celsius. A slit or small aperture shapes the atomic beam and gives a divergence of tens of milliradians. The beam passes through the trapping zone but not onto the electrodes, and in some chips the oven sits behind the chip and the atoms come through a slot. Atoms leave at a few hundred meters per second.",
    quantities: [
      { label: "Oven temperature", value: "a few hundred", unit: "C", class: "approximate" },
      { label: "Heating current", value: "a few", unit: "A", class: "approximate" },
      { label: "Atom speed", value: "a few hundred", unit: "m/s", class: "approximate" },
    ],
  },

  "atomic-beam": {
    tagline: "A directed beam of neutral ytterbium atoms, a few hundred m/s, aimed through the trap.",
    summary:
      "The atomic beam is the stream of neutral ytterbium atoms from the oven slit. It crosses the trapping zone at a right angle to the loading lasers, and a very small fraction of the atoms are ionized there. The atoms are neutral, so the trap does not hold them.",
    why: "A beam puts the atoms where they are needed and nowhere else. Aiming it across the lasers, rather than filling the chamber with vapor, keeps the vacuum clean.",
    whatBreaks:
      "If the beam is blocked or misaimed, the loading rate falls to zero, and the operator sees that no ions appear however long the oven is heated. A beam that hits the chip coats it with ytterbium.",
    engineering:
      "The beam divergence is set by the slit width and length, and is tens of milliradians. Natural ytterbium contains several isotopes, with 171Yb about 14 percent, so even a small fraction of atoms ionized in the right isotope is enough to load an ion within seconds to minutes. Some labs use oven material enriched in 171Yb. Shutters or a short heating pulse limit the amount of ytterbium that reaches the trap.",
    quantities: [
      { label: "Atom speed", value: "a few hundred", unit: "m/s", class: "approximate" },
      { label: "Beam divergence", value: "tens", unit: "mrad", class: "approximate" },
      { label: "Natural abundance of 171Yb", value: "about 14", unit: "%", class: "typical" },
    ],
    conceptualNote:
      "The beam is drawn as a visible stream for clarity. Real neutral atoms are far too sparse and too small to see.",
  },

  "photoionization-beams": {
    tagline: "A 399 nm beam plus a 369.5 nm or 394 nm beam that ionize the chosen isotope.",
    summary:
      "Two laser beams ionize neutral ytterbium in two steps. A 398.9 nm photon lifts the atom from the 1S0 ground level to the 1P1 level, and a second photon, at 369.5 nm or 394 nm, takes the electron over the ionization threshold. The atom is left as a Yb+ ion inside the trap. The 399 nm line is narrow enough that each isotope has its own resonance, so tuning the laser picks the isotope.",
    why: "Photoionization loads only the isotope that is wanted and produces few stray charges, unlike electron-impact ionization, which loads any isotope and charges insulating surfaces.",
    whatBreaks:
      "If the 399 nm laser is off resonance, the operator sees no ions or the wrong isotope, so the wrong species ends up in the chain. If the beams miss the atomic beam, the loading rate drops to zero.",
    engineering:
      "The 399 nm beam comes from an external-cavity diode laser, locked to a ytterbium reference such as a hollow-cathode lamp or a vapor cell. The 369.5 nm light is often the same laser as the cooling beam, sent through the loading path, and 394 nm is a second diode. Beams are focused to tens of micrometers at the loading point, with microwatts to about a milliwatt of power. They cross the atomic beam at a right angle, which keeps the Doppler broadening to about 10 to 100 MHz, small enough to resolve the isotope lines. The 369.5 nm and 394 nm beams are in the ultraviolet and invisible, and the 399 nm beam is deep violet and barely visible; the 3D scene draws them in stylized colors.",
    physics:
      "The 1S0 to 1P1 transition has a natural linewidth of about 29 MHz, narrower than the isotope shifts, which are of order a gigahertz. The Doppler shift of an atom with transverse speed v is delta = v / lambda, so crossing the beam at a right angle keeps it to tens of MHz. The second photon needs an energy above the remainder of the ionization potential, which both 369.5 nm and 394 nm provide.",
    quantities: [
      { label: "First-step wavelength", value: "398.9", unit: "nm", class: "typical", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Second-step wavelength", value: "369.5 or 394", unit: "nm", class: "typical", note: "Both are invisible, near or in the ultraviolet." },
      { label: "Transition linewidth", value: "about 29", unit: "MHz", class: "approximate" },
    ],
  },

  "loading-region": {
    tagline: "The spot where the atomic beam crosses the loading lasers inside the trap.",
    summary:
      "The loading region is the small volume where the neutral beam from the oven and the photoionization beams overlap, just inside the trapping zone. A neutral atom ionized here becomes a charged ion that the trap can hold, and then it is cooled by the Doppler cooling beam. Loading takes seconds to minutes, and the oven and photoionization lasers are switched off after it.",
    why: "An ion can only be captured if it is made inside the trap volume, where the well is deep enough to catch it. A well-defined crossing point is what makes loading efficient.",
    whatBreaks:
      "If the beams cross outside the trap volume, the ions made there are not captured, and the operator sees atoms but no ions. A crossing that is too hot or too long heats the ion and fills the trap with stray ions of other isotopes.",
    engineering:
      "The alignment is set with the beams on a camera at the trap position, and the oven is aimed so that the beam passes through the same point. The point is within about a hundred micrometers of the trap axis or inside the chip's loading slot, where the well is deep. Newly made ions are hot, at about 1000 K in this simulator, which is millions of times hotter than the Doppler cooling limit.",
    physics:
      "A newly made ion has the kinetic energy of the thermal atom and a spread of energies from the ionization step. It is trapped if its total energy is smaller than the trap depth, which is tens of meV for a chip and up to about an eV for a rod trap. After capture, Doppler cooling on the 369.5 nm line reduces the temperature towards the Doppler limit, about 470 microkelvin for Yb+. This light is invisible; the 3D scene draws it in stylized colors.",
    quantities: [
      { label: "Loaded ion temperature", value: "about 1000", unit: "K", class: "approximate", note: "Default in this simulator." },
      { label: "Doppler limit, Yb+", value: "about 470", unit: "µK", class: "typical", note: "At the 19.6 MHz linewidth." },
      { label: "Loading time", value: "seconds to minutes", class: "architecture-dependent" },
    ],
  },

  "trap-axis": {
    tagline: "The line of zero RF field where the ions sit and the chain forms.",
    summary:
      "The trap axis is the straight line along which the RF field is zero. In a rod trap it runs down the middle of the four rods, and in a chip trap it runs parallel to the surface at the ion height. The ions line up along it, held radially by the pseudopotential and axially by the DC electrodes.",
    why: "Only on this line does an ion avoid the driven micromotion. Putting the ions on the axis, with 1D chains along it, is what makes the modes of motion simple and the gates clean.",
    whatBreaks:
      "If a stray field pushes the ions off the axis, they feel the RF field directly, and the operator sees broadened lines, a lower fluorescence and extra heating. If the radial confinement is too weak compared with the axial, the chain buckles into a zigzag.",
    engineering:
      "The axis is fixed by the electrode geometry, and the lasers are aligned along it or at a defined angle to it. For gates, one beam pair is aligned so that its difference wave-vector points along the axis, which couples to the axial modes. The ion height on a chip is set by the electrode widths and is typically 50 to 100 micrometers.",
    physics:
      "Along the axis the potential is the static axial well, U(z) = m omega_z^2 z^2 / 2, and the radial confinement is the pseudopotential. The axial frequency is typically 0.3 to 1 MHz and the radial 2 to 3 MHz. A linear chain is stable only while omega_r is sufficiently larger than omega_z, with the ratio needed growing with the number of ions.",
    mathematics:
      "U(z) = m omega_z^2 z^2 / 2: U is the axial potential energy, m the ion mass, omega_z the axial angular frequency, z the position along the axis. The radial frequency must exceed the axial one by a factor that grows with the number of ions for the chain to stay straight.",
    quantities: [
      { label: "Axial frequency", value: "0.3 to 1", unit: "MHz", class: "typical" },
      { label: "Radial frequency", value: "2 to 3", unit: "MHz", class: "typical" },
      { label: "Ion height above chip", value: "50 to 100", unit: "µm", class: "typical" },
    ],
  },

  "potential-surface": {
    tagline: "A live map of the pseudopotential and axial well computed from the electrode voltages.",
    summary:
      "The potential surface shows the electric potential an ion would feel, computed live from the voltages you set on the RF and DC electrodes. The radial cross-section shows the pseudopotential well made by the RF, and the axial cut shows the DC well along the axis. As you change a voltage, the well and the secular frequencies change.",
    why: "The trap is invisible, and the potential is the quantity that tells how the ions will behave. Seeing it respond to voltages makes the link between electrodes and ion frequencies concrete.",
    whatBreaks:
      "If the voltages are wrong, the well is shallow or off-center. Then the operator sees the ions drift along the axis, jump between positions or leave the trap, and the live map shows where the minimum has moved.",
    engineering:
      "For the chip trap the potential is evaluated from the electrode layout (RF rails and DC segments) at the ion height, using the potential of each electrode at 1 V and adding up the voltage contributions. The rod trap uses the ideal quadrupole form. The map shows the pseudopotential in the radial plane and the axial potential along the axis, and the secular frequencies found from their curvature. The computation is simple enough to run live in the browser.",
    physics:
      "The RF electrodes make the pseudopotential Psi = e^2 |grad phi_rf|^2 V_rf^2 / (4 m Omega^2), where phi_rf is the potential of all RF electrodes at 1 V. The DC electrodes make a potential that adds linearly. The ion sits at the minimum of the sum, and the secular frequency along each direction follows from the curvature of this minimum.",
    mathematics:
      "Psi = e^2 |grad phi_rf|^2 V_rf^2 / (4 m Omega^2): the pseudopotential energy, with phi_rf the RF potential at 1 V, V_rf the RF amplitude, e the charge, m the mass, Omega the drive angular frequency. Phi_DC = sum_i V_i phi_i: the DC potential is a sum over segments of voltage times unit potential.",
    quantities: [
      { label: "Radial secular frequency", value: "2 to 3", unit: "MHz", class: "typical" },
      { label: "Ion height above chip", value: "50 to 100", unit: "µm", class: "typical" },
      { label: "Axial frequency", value: "0.3 to 1", unit: "MHz", class: "typical" },
    ],
    simplifiedModel:
      "The chip potential uses the gapless-plane approximation: electrodes are rectangles in one plane with no gaps and nothing above them, so absolute numbers differ by tens of percent while the dependence on geometry is right.",
    conceptualNote:
      "The surface is a mathematical map drawn over the trap, not a physical object. Heights in the plot stand for energy and are not to scale.",
  },

  "ion-crystal": {
    tagline: "A short chain of ytterbium ions, held in a line a few micrometers apart.",
    summary:
      "The ion crystal is the set of trapped ions that make the qubits. They sit in a line along the trap axis, each separated from its neighbors by a few micrometers because they repel each other and the trap pulls them together. The default is a chain of four 171Yb+ ions, and selecting it descends to the chain stage.",
    why: "Each ion is a qubit, and their shared motion carries the interaction that makes two-qubit gates. A cold, ordered chain is what makes the machine a quantum computer and not just a trap.",
    whatBreaks:
      "If a collision with background gas or a hot ion disturbs the chain, the ions rearrange or one turns dark, and the operator sees a missing or flickering spot on the camera and failing gates. A chain that is too hot shows blurred fluorescence.",
    engineering:
      "Ions are imaged on a camera through the imaging viewport, and appear as bright spots whose spacing equals the ion spacing, a few micrometers at axial frequencies of a few hundred kilohertz. Chains of a few to tens of ions are cooled by the Doppler beam at 369.5 nm, which is invisible, with the 3D scene drawing it in stylized color. The chip or the rods fix the axial frequency, and a lower axial frequency stretches the chain. A very long chain needs a tighter radial confinement or it buckles into a zigzag.",
    physics:
      "Coulomb repulsion balances the harmonic axial well. The natural length scale is l = (e^2 / (4 pi eps0 m omega_z^2))^(1/3), about 4.4 micrometers for 171Yb+ at 0.5 MHz, and the spacing between neighbors is of order l, a bit smaller near the middle of the chain. The ions move together in normal modes: in the axial direction the center-of-mass mode has frequency omega_z, and the next mode, in which ions stretch against each other, has frequency sqrt(3) omega_z. These modes carry the information between ions.",
    mathematics:
      "l = (e^2 / (4 pi eps0 m omega_z^2))^(1/3): l is the length scale, e the ion charge, eps0 the vacuum permittivity, m the ion mass, omega_z the axial angular frequency. Equilibrium ion positions are a few multiples of l from the center, set by minimizing the sum of the trap and Coulomb energies.",
    quantities: [
      { label: "Ion spacing", value: "a few", unit: "µm", class: "approximate", note: "About 4.4 µm length scale at 0.5 MHz for 171Yb+." },
      { label: "Default chain length", value: "4", unit: "ions", class: "illustrative" },
      { label: "Axial center-of-mass mode", value: "0.3 to 1", unit: "MHz", class: "typical" },
      { label: "Radial secular frequency", value: "2 to 3", unit: "MHz", class: "typical" },
    ],
    conceptualNote:
      "The ions are drawn as spheres much larger than they are. Real ions are a few angstroms across and are seen only as points of fluorescent light.",
  },
};
