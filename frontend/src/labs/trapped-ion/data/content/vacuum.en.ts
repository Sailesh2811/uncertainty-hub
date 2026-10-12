import type { ContentRecord } from "../schema";

/** Prose for the vacuum stage. Structure lives in `components/vacuum.ts`. */
export const VACUUM_CONTENT: Record<string, ContentRecord> = {
  "chamber-body": {
    tagline: "An eight-sided steel chamber with a port on every side and big windows top and bottom, baked to ultra-high vacuum.",
    summary:
      "The chamber body is a spherical octagon: a short, eight-sided body of titanium or stainless steel with a round port on each flat and a large re-entrant window top and bottom, a few tens of centimeters across. The trap sits at its center, and every other vacuum part (windows, pumps, gauge, electrical feedthroughs) bolts onto one of its ports. Inside, the walls are baked and held near 1e-11 mbar so the ions almost never meet a gas molecule.",
    why: "A trapped ion is held by shallow fields and a single collision with a background molecule can knock it out or change its state. The chamber is the sealed, clean, magnetically quiet box that makes a trap lifetime of days possible.",
    whatBreaks:
      "A leak at a port seal or a weld shows up as a pressure that stops falling after a bake, or as a slow rise on the ion gauge and a rising ion-pump current. The operator then sees ions that are lost more often and chains that develop dark ions.",
    engineering:
      "The two common materials are low-permeability 316L stainless steel and grade 2 or 5 titanium. Both are non-magnetic, so the chamber does not distort the few-gauss bias field at the ions. Ports use ConFlat knife-edge flanges with copper gaskets, which survive repeated bakes. The inner surface is polished, cleaned and often vacuum fired to lower the hydrogen that diffuses out of the bulk metal. The eight ports are arranged so that laser beams, the imaging axis, the microwave horn and the pumps can each reach the center along a line of sight.",
    physics:
      "At room temperature the metal walls release gas, mostly water at first and hydrogen after a bake. The steady pressure is set by the balance between outgassing and pumping: P = Q_out / S, where Q_out is the gas load in mbar L/s and S is the effective pumping speed in L/s. Reducing the load (clean material, bake, low-hydrogen metal) matters as much as adding pumping speed.",
    quantities: [
      { label: "Chamber diameter", value: "10 to 30", unit: "cm", class: "architecture-dependent", note: "Larger for more ports, smaller for compact systems." },
      { label: "Ports", value: "8", class: "typical", note: "A spherical octagon has eight round ports, plus top and bottom." },
      { label: "Working pressure", value: "1e-11", unit: "mbar", class: "typical", source: "Brownnutt et al., RMP 87, 1419 (2015)" },
    ],
    conceptualNote:
      "The section is drawn from the same chamber as the lab view, cut through its centre. Real chambers vary from lab to lab in size, port count and window layout, and the trap inside is drawn about twice its real size so it can be seen.",
  },

  viewports: {
    tagline: "Fused silica or sapphire windows, coated per wavelength, that set the imaging aperture.",
    summary:
      "Viewports are the glass windows in the chamber ports. Laser beams go in through them and ion fluorescence comes out through them, so each window is coated to pass the wavelengths that cross it. The window nearest the ions that carries the imaging lens sets how much of the emitted light the machine can collect.",
    why: "All control light has to enter a sealed box and all of the readout light has to leave it. Without windows with the right coatings, the beams would lose power to reflections and the detector would lose most of its signal.",
    whatBreaks:
      "If a UV coating degrades (solarization), transmission at 369.5 nm or 355 nm falls over weeks, and the operator sees weaker cooling and detection light and a dimmer ion image. A cracked window or a failed seal is a vacuum leak. Charge on a window can also push the ions off the RF null.",
    engineering:
      "Windows are fused silica or sapphire, mounted in bakeable flanges and anti-reflection (AR) coated for the band that passes through each one: UV, visible or infrared. Residual reflection per surface is typically below half a percent when the coating is fresh. Sapphire is strong but birefringent, so beam polarization needs care. UV light from 369.5 nm and 355 nm slowly darkens some coatings and glasses (solarization), so UV windows are chosen for durability and sometimes kept at low intensity. The imaging port is the critical one: its aperture and the working distance to the ions set the numerical aperture of the collection optics, so it often gets a larger window or a re-entrant tube that brings the lens closer. Note that 369.5 nm and 355 nm are invisible in reality; the 3D scene draws them in stylized colors.",
    physics:
      "The fraction of fluorescence a lens collects depends on its numerical aperture: collected fraction = (1 - sqrt(1 - NA^2)) / 2. At NA = 0.3 that is about 2.3 percent, and at NA = 0.6 about 10 percent. The window material and coating decide how much of the beam is reflected: for light at normal incidence R = ((n - 1) / (n + 1))^2, which is about 3.5 percent per surface for fused silica without a coating.",
    quantities: [
      { label: "Imaging numerical aperture", value: "0.2 to 0.6", class: "architecture-dependent", note: "Set by window size and working distance." },
      { label: "Residual reflection per coated surface", value: "below 0.5", unit: "%", class: "approximate" },
      { label: "UV wavelengths through windows", value: "369.5 and 355", unit: "nm", class: "typical", note: "Both are invisible to the eye.", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
    ],
    conceptualNote:
      "The windows are drawn as simple discs on the ports. In a real chamber each port has its own flange size, and the imaging window is larger or set deeper than the rest.",
  },

  "ion-pump": {
    tagline: "A sputter-ion pump that holds the chamber at ultra-high vacuum with no moving parts.",
    summary:
      "The ion pump is a stack of small cells in a strong magnet. A high voltage ionizes gas inside the cells and drives the ions into titanium plates, which buries or chemically binds them. It runs continuously, has no vibration, and pumps at about 20 to 100 L/s, working together with a getter pump to reach 1e-11 mbar or below.",
    why: "Once the chamber is sealed and baked, the roughing pumps are removed or valved off. Something must keep removing the gas that still leaks out of the walls, and it must do so without vibration or oil.",
    whatBreaks:
      "If the pump current climbs or the high-voltage supply trips, pressure rises over minutes to hours and the operator sees ions lost from the trap and an increasing rate of dark ions. A pump magnet that is too close leaves a stray field at the ions, which shows up as a shift in the qubit frequency.",
    engineering:
      "A sputter-ion pump has stainless-steel anode cylinders between titanium cathodes, inside a permanent magnet of about 0.1 T, and runs at 3 to 7 kV. Electrons spiral in the magnetic field and ionize gas. The ions strike the titanium, which sputters fresh film that traps more gas. The pump current is a rough pressure reading by itself. Types differ in how well they handle noble gases and methane, which a getter does not pump at all, so the two pumps are used together. The pump magnet leaks a field into the surrounding space, so the pump is placed at the end of a short tube away from the trap, or wrapped in magnetic shielding, so that the field at the ions stays small and stable.",
    physics:
      "Pumping speed S in L/s is the volume of gas the pump removes per second. In steady state the pressure is P = Q_out / S_effective, where the effective speed is lowered by the conductance of the tube that connects the pump to the chamber. Gas is removed by two routes: chemisorption on fresh titanium film (reactive gases such as hydrogen and CO) and burial of ions in the cathode (a slower route that pumps heavier gases).",
    quantities: [
      { label: "Pumping speed", value: "20 to 100", unit: "L/s", class: "typical" },
      { label: "Magnet field inside pump", value: "about 0.1", unit: "T", class: "approximate" },
      { label: "Operating voltage", value: "3 to 7", unit: "kV", class: "typical" },
    ],
    conceptualNote:
      "In the drawing the pump is a single block. A real pump is a stack of many cells and a magnet, often with a larger body than the trap chamber itself.",
  },

  "getter-pump": {
    tagline: "A reactive metal surface that chemically binds hydrogen and other active gases.",
    summary:
      "A getter pump removes gas by letting it react with a clean metal surface. In this machine it is either a non-evaporable getter (NEG) alloy or a titanium sublimation pump (TSP), and it handles hydrogen, which is the gas the ion pump is slowest at. Together the two pumps reach 1e-11 mbar or below.",
    why: "After the bake, hydrogen from the walls dominates the residual gas. A getter has a very high pumping speed for hydrogen, and it has no moving parts or magnets, so it supplies the last decade or two of vacuum quality.",
    whatBreaks:
      "A saturated getter loses pumping speed, and the operator sees pressure creep up on the gauge and ions lost or reacting with hydrogen more often. A getter that has not been activated pumps almost nothing.",
    engineering:
      "A NEG is a zirconium-based alloy in strips or cartridges. It is activated by heating to about 400 to 450 C, which moves the surface oxide into the bulk and leaves a clean reactive layer. After activation it pumps at room temperature. A TSP heats a titanium filament briefly to coat the nearby wall with fresh titanium. NEGs and TSPs pump hydrogen, carbon monoxide, water and other active gases, but they do not pump noble gases or methane, which the ion pump handles. A hot getter is kept away from the trap and shielded from the ions' line of sight so it does not coat the electrodes.",
    physics:
      "Hydrogen is pumped in two steps: the molecule sticks and splits on the clean metal, and the atoms then diffuse into the bulk, which gives a high capacity at room temperature. Heating the getter again drives hydrogen back out, so the same getter can be reactivated many times. Other active gases form a stable surface compound and stay there.",
    quantities: [
      { label: "NEG activation temperature", value: "400 to 450", unit: "C", class: "approximate" },
      { label: "Pressure reached with ion pump", value: "1e-11 or below", unit: "mbar", class: "typical" },
    ],
  },

  "ion-gauge": {
    tagline: "A hot-filament gauge that reads pressure down to about 1e-11 mbar.",
    summary:
      "The ionization gauge measures how many gas molecules are in the chamber. A hot filament releases electrons, which ionize a small fraction of the gas, and the collected ion current is proportional to pressure. It reads down to about 1e-11 mbar, which is the pressure this machine runs at.",
    why: "Nothing else tells the operator that the chamber is actually in the vacuum regime that the trap needs. The gauge is how the bake, the getter activation and any leak are checked.",
    whatBreaks:
      "A gauge that is not degassed or has a failing filament reads wrong, and the operator may believe the pressure is fine when it is not, or chase a leak that is not there. A running gauge also emits light and electrons, which can disturb the trap, so many labs switch it off during experiments.",
    engineering:
      "The two forms are the Bayard-Alpert gauge and the extractor gauge. In both, a hot filament emits electrons that ionize gas on their way to a grid, and a thin collector wire measures the ion current. The Bayard-Alpert design reads reliably to about 1e-10 mbar, and the extractor design, which bends the ions to a small collector, goes lower, to about 1e-11 mbar or a little less. The gauge is mounted on a port with no direct line of sight to the trap. After a bake, the gauge is degassed by heating the grid, otherwise its own outgassing biases the reading.",
    physics:
      "Gauge current is I_ion = S_g * I_electron * P, where S_g is the gauge sensitivity (about 10 per mbar for nitrogen) and I_electron is the emission current. The lower limit is the x-ray limit: electrons that strike the grid make soft x-rays, which release photoelectrons from the collector. These look like an ion current and set a floor in the reading no matter how low the true pressure is.",
    mathematics:
      "I_ion = S_g * I_e * P. I_ion is the collected ion current, S_g the gauge sensitivity in 1/mbar, I_e the emission current and P the pressure in mbar. Measured current = I_ion + I_xray, so P_read = P_true + P_xray, where P_xray is the x-ray limit expressed as pressure.",
    quantities: [
      { label: "Lowest pressure read", value: "about 1e-11", unit: "mbar", class: "typical", note: "Set by the x-ray limit." },
      { label: "Gauge sensitivity (nitrogen)", value: "about 10", unit: "1/mbar", class: "approximate" },
      { label: "Filament emission current", value: "0.1 to 4", unit: "mA", class: "typical" },
    ],
    simplifiedModel:
      "The live pressure panel counts only Langevin capture collisions with room-temperature hydrogen, and takes hydrogen as the whole residual gas.",
  },

  "bakeout-jacket": {
    tagline: "A heater jacket that bakes the chamber at 150 to 250 C for days to drive off water.",
    summary:
      "Before it is used, the whole chamber is wrapped in a bakeout jacket or heater tape and held at 150 to 250 C for several days while the pumps run. The heat drives water and other gas off the inner walls so that it can be pumped away. The jacket is removed once the chamber has cooled down and the getter is activated.",
    why: "At room temperature the walls hold a layer of water that comes off only very slowly. Without a bake the pressure stalls at about 1e-9 mbar, and with a bake the machine reaches 1e-11 mbar or lower.",
    whatBreaks:
      "A bake that is too short or too cool leaves water behind, and the operator sees pressure stuck at the 1e-9 mbar level and ions that react or are lost. A bake that heats too fast can crack a window or damage a wire bond.",
    engineering:
      "The chamber is covered with aluminum foil to spread the heat, then with heater tape or a custom jacket, and thermocouples monitor a number of points. The temperature is ramped up slowly, about 1 K per minute or less, so that glass viewports, ceramic parts and wire bonds do not suffer thermal shock. The bake temperature is limited by the least tolerant part inside, such as viewport coatings, the trap chip and its carrier, and the oven. The bake takes from three to ten days. At the end the getter is activated, and the system is cooled with the ion pump on.",
    physics:
      "Gas desorbs from a surface at a rate that depends exponentially on temperature: rate ~ exp(-E_d / (kB T)), where E_d is the binding energy and T the wall temperature. Water binds to metal with an energy near 0.9 eV, so at room temperature the release time is very long, while at 200 C it is hours. After the bake, the main source left is hydrogen dissolved in the metal, which also falls with temperature.",
    quantities: [
      { label: "Bake temperature", value: "150 to 250", unit: "C", class: "typical" },
      { label: "Bake duration", value: "3 to 10", unit: "days", class: "approximate" },
      { label: "Temperature ramp", value: "about 1", unit: "K/min", class: "approximate" },
    ],
    conceptualNote:
      "The jacket is drawn as a simple shell. In practice it is foil and heater tape wrapped around the chamber, and it is only in place during the bake.",
  },

  feedthroughs: {
    tagline: "Sealed flanges that carry RF, DC and oven current into the vacuum.",
    summary:
      "Feedthroughs are vacuum-tight flanges with metal pins that pass electrical signals through the chamber wall. They carry the RF drive from the helical resonator, the many DC voltages from the DAC boards, and the heating current for the atom oven. On the vacuum side the wires run to the trap assembly and the oven.",
    why: "The trap needs voltages and currents that cannot be delivered by light, and the chamber has to stay sealed while they pass through. Feedthroughs are the only wired connection between the lab and the trap.",
    whatBreaks:
      "A leaking feedthrough raises the pressure. A short or a bad contact on the RF line shows up as lost RF voltage on the trap and a change in the resonator, and the ions are lost. A noisy or broken DC line pushes the ion off the RF null or heats it.",
    engineering:
      "RF feedthroughs use a coaxial pin rated for hundreds of volts at 20 to 50 MHz, and the helical resonator sits outside and steps the amplifier output up to the trap. DC feedthroughs are multi-pin flanges with tens of pins, sometimes more than a hundred for a multi-zone chip. The oven needs a separate high-current pair for a few amperes. Inside the chamber, the wires are Kapton-coated or ceramic-bead insulated to stay bakeable, and the DC lines pass through low-pass RC filters close to the trap to remove electronic noise. All materials are non-magnetic.",
    quantities: [
      { label: "DC lines", value: "10 to 100", class: "architecture-dependent", note: "Grows with the number of electrode segments." },
      { label: "RF drive frequency", value: "20 to 50", unit: "MHz", class: "typical", source: "Siverns et al., Appl. Phys. B 107, 921 (2012)" },
      { label: "Oven current", value: "a few", unit: "A", class: "approximate" },
    ],
  },

  "pressure-scale": {
    tagline: "The ladder from atmosphere to 1e-11 mbar, with the collision rate it implies.",
    summary:
      "The pressure scale puts the machine's vacuum in context: atmosphere is about 1000 mbar, a rough pump reaches about 1e-3 mbar, a turbo pump about 1e-8 mbar, and this machine runs near 1e-11 mbar. The live panel shows the Langevin collision rate at the chosen pressure, which is how often a background hydrogen molecule hits one trapped ion.",
    why: "It turns an abstract exponent into a concrete number: at 1e-11 mbar one ion meets a molecule about once per 45 minutes, and at 1e-9 mbar about once per half a minute.",
    whatBreaks:
      "If the pressure rises by two decades, collisions come about a hundred times as often. The operator sees ions that melt out of the crystal, change position in the chain, or turn dark after a reaction with hydrogen.",
    engineering:
      "The ladder is covered by a sequence of pumps in the same chamber: a roughing pump takes it from atmosphere to about 1e-3 mbar, a turbomolecular pump to about 1e-8 mbar, then the bake lets the ion pump and getter take over towards 1e-11 mbar. Pressure is read by a Pirani gauge at the high end, an ionization gauge at the low end, and the ion-pump current as a cross-check. At 1e-11 mbar and 300 K there are only about 2e5 molecules per cm^3, and the mean free path is thousands of kilometers.",
    physics:
      "A charged ion attracts any neutral molecule by its induced dipole, so collisions happen at a rate independent of the molecule speed: k_L = (e / 2 eps0) sqrt(alpha / mu), and the rate per ion is k_L * n with n = P / (kB T). Here alpha is the polarizability volume of the molecule, mu the reduced mass and n the number density. Hydrogen dominates the residual gas after the bake, so the rate is estimated with H2.",
    mathematics:
      "n = P / (kB T), rate = k_L * n. n is the gas density, P pressure in pascals, kB the Boltzmann constant, T temperature. k_L is the Langevin rate constant, about 1.5e-15 m^3/s for hydrogen on Yb+. The mean time between collisions per ion is 1 / rate.",
    quantities: [
      { label: "Atmosphere", value: "about 1000", unit: "mbar", class: "typical" },
      { label: "Machine pressure", value: "1e-11", unit: "mbar", class: "typical", note: "Default for this simulator." },
      { label: "Collision interval per ion at 1e-11 mbar", value: "about 45", unit: "minutes", class: "approximate", note: "Langevin capture with H2 at 300 K." },
      { label: "Molecules per cm^3 at 1e-11 mbar", value: "about 2e5", class: "approximate" },
    ],
    simplifiedModel:
      "The live collision rate counts only Langevin capture collisions with room-temperature hydrogen, and takes hydrogen as the whole residual gas.",
  },

  "cold-head-variant": {
    tagline: "Optional variant: cooling the trap to about 4 to 10 K cuts background gas and heating.",
    summary:
      "This is an optional variant and is not the default machine. A closed-cycle cold head cools the trap and its surroundings to roughly 4 to 10 K. Residual gas freezes onto the cold surfaces, and the electric-field noise that heats the ions falls by orders of magnitude. The cost is vibration, cool-down time and a more complicated build.",
    why: "Anomalous heating of the ion motion limits two-qubit gates on small surface traps, and the background gas sets the ion lifetime. Cooling the trap attacks both at the same time.",
    whatBreaks:
      "Vibration from the cold head moves the trap relative to the laser beams, which shows up as noise on the fluorescence and on gate phases. Ice or a warm-up can bury the trap in condensed gas, and a failed cold head means a warm-up of many hours before the trap is usable again.",
    engineering:
      "A pulse-tube or Gifford-McMahon cold head provides a stage near 4 K and a radiation shield near 40 to 60 K. The trap is mounted on the cold stage, and the shields have windows for the beams, which are themselves a source of room-temperature radiation. To reduce vibration, the trap is linked to the cold head through flexible copper braids or by exchange gas, and the optics are separated mechanically. Cool-down and warm-up take hours to days, and the cold surfaces cryopump the chamber, so the bake and the getter are less critical than in the default machine.",
    physics:
      "Surface-trap heating rates fall steeply when the electrodes are cooled: the electric-field noise spectral density drops by orders of magnitude between room temperature and cryogenic temperature, and the heating rate scales with it. The residual gas is pumped because its molecules stick to cold surfaces with a binding energy that exceeds kB T by a large factor.",
    quantities: [
      { label: "Trap temperature", value: "4 to 10", unit: "K", class: "typical" },
      { label: "Heating-rate reduction", value: "orders of magnitude", class: "approximate", source: "Brownnutt et al., RMP 87, 1419 (2015)" },
      { label: "Cool-down time", value: "hours to days", class: "architecture-dependent" },
    ],
    conceptualNote:
      "This part is an optional layer drawn on the room-temperature machine. The default machine has no cold head.",
  },

  "trap-assembly": {
    tagline: "The trap and its mount at the chamber center, with wiring to the feedthroughs.",
    summary:
      "The trap assembly is the trap, its carrier and its mount, held at the center of the chamber where all the laser beams cross. Wires connect it to the feedthroughs, and the atom oven points a beam of neutral ytterbium at it. Selecting the assembly lets you descend to the trap stage.",
    why: "All the other parts of the machine exist to support what happens here. The ions are held by the fields of this assembly, and its position decides which beams can reach them.",
    whatBreaks:
      "If the mount shifts when the chamber is baked or cooled, the ions move off the beam crossing and the operator sees weak cooling, drifting fluorescence and a need to realign the beams. A broken wire means a lost electrode voltage and an ion that cannot be held.",
    engineering:
      "The mount is a ceramic or non-magnetic metal block that holds the trap carrier at the geometric center of the chamber, about the distance from each viewport that the imaging optics need. Heat from the RF drive is carried to the chamber through the mount. The wiring goes to the feedthrough flange as a bundle of insulated wires, with filters near the trap. The oven is fixed to the mount so that it points through the trapping zone. Everything is made from bakeable, non-magnetic materials.",
    physics:
      "A static electric field alone cannot trap a charge in three dimensions (Earnshaw's theorem), because its potential has no minimum in free space. The Paul trap solves this with an oscillating RF field: the time-averaged force on the ion pushes it towards the field null. The resulting pseudopotential is Psi = e^2 |E_rf|^2 / (4 m Omega^2), where E_rf is the RF field amplitude and Omega the drive angular frequency.",
    quantities: [
      { label: "Trap chip size", value: "a few mm to 1", unit: "cm", class: "architecture-dependent" },
      { label: "Ion position", value: "chamber center", class: "typical" },
    ],
    conceptualNote:
      "The trap is drawn much larger than in reality: the ion-to-electrode distance is tenths of a millimeter, tiny against the tens of centimeters of the chamber.",
  },
};
