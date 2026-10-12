import type { ComponentId, ContentRecord } from "../schema";

/**
 * Explanations for the machine-scale components.
 *
 * Four levels, disclosed progressively: `summary` for someone meeting the
 * machine for the first time, `engineering` for how it is actually built,
 * `physics` for why it works, `mathematics` where a relation genuinely earns
 * its place. Levels are omitted rather than padded.
 *
 * Numbers live in the structure file as `Quantity` records carrying an
 * explicit class, because superconducting machines differ substantially
 * between labs and generations. Prose here must not quietly promote a typical
 * value into a universal one.
 */
export const MACHINE_CONTENT: Record<ComponentId, ContentRecord> = {
  "quantum-computer": {
    tagline: "A quantum processor is a small part of a large machine.",
    summary:
      "Almost everything you can see here is classical hardware. The quantum processor is a chip a few millimetres across, hanging at the very bottom of the refrigerator. Everything else exists to keep it cold, talk to it, and listen to it.",
    engineering:
      "Three subsystems share the room. The dilution refrigerator carries the processor from room temperature down to a few thousandths of a kelvin. The control and readout racks generate the microwave pulses that drive the qubits and digitise what comes back. The classical compute stack compiles circuits, schedules pulses and processes measurement records. They are tightly coupled: a gate is not an abstract operation, it is a shaped microwave pulse produced by an instrument in one of those racks.",
    physics:
      "Superconducting qubits are electrical circuits. They are engineered to behave quantum mechanically, with discrete energy levels and long-lived superpositions, which requires that they be superconducting, well isolated from their environment, and cold enough that thermal energy does not scramble them. Each of those requirements is a piece of hardware in this room.",
    conceptualNote:
      "Layout is illustrative. Real installations differ in rack count, placement and cabling, and many put the electronics in a separate room.",
  },

  cryostat: {
    tagline: "Carries the processor from 300 K down to about 10 mK.",
    summary:
      "A dilution refrigerator. Each gold-coloured plate is a temperature stage, and each is colder than the one above it. The processor hangs beneath the coldest plate at the bottom.",
    engineering:
      "A cryogen-free system built as nested stages. A pulse-tube cryocooler does the first work, reaching roughly 50 K and then 4 K. Below that, a helium-3 / helium-4 dilution unit takes over and reaches the millikelvin range. Every stage carries a plate that anchors cabling and hardware at that temperature, and the upper stages carry radiation shields that hang down and enclose everything colder. The whole assembly sits inside a vacuum can, because a gas would short-circuit all of this thermal engineering by conduction and convection.",
    physics:
      "Cooling in stages is not a stylistic choice. Radiative heat transfer between surfaces scales steeply with temperature, so intercepting most of the room-temperature load at 50 K means the 4 K stage sees a far smaller load, and so on down. Each stage only has to remove what the stage above it failed to.",
    conceptualNote:
      "Proportions are conceptual. Stage count, plate sizes and spacing vary between manufacturers and models.",
  },

  "pulse-tube": {
    tagline: "Does the first, largest part of the cooling.",
    summary:
      "A mechanical cooler that reaches roughly 4 K on its own. It removes the great majority of the heat, and hands over to the dilution unit for the last, hardest part.",
    engineering:
      "A two-stage pulse-tube cryocooler driven by a compressor, with a rotary valve cycling high-pressure helium. Its first stage anchors the ~50 K shield, its second the ~4 K shield. It is also the machine's main source of mechanical vibration, which is why systems are designed to decouple it from the experimental stages.",
    physics:
      "A pulse tube cools by cyclic compression and expansion of helium gas with no moving parts in the cold region, which is what makes it reliable enough to run continuously for months. Below about 4 K it cannot go further on its own: that is the regime where dilution refrigeration takes over.",
  },

  "support-frame": {
    tagline: "The frame the whole refrigerator hangs from.",
    summary:
      "Four legs and a deck of aluminium beams. The room-temperature top plate rests on the deck, and every colder stage hangs below it, so the coldest part of the machine is the part furthest from the floor's vibration.",
    engineering:
      "The legs stand on vibration isolators, and the frame is left open at the front so the vacuum can and the shields can be lowered off and the stages reached. Vibration matters twice over: it rubs heat into the coldest stages, and it shakes the cables, which shows up as noise on the qubits. Large systems decouple the pulse tube from the frame for the same reason.",
    conceptualNote:
      "Frame shapes vary: some systems hang from a three-leg frame, a gantry or a ceiling mount.",
  },

  "pt-compressor": {
    tagline: "Drives the pulse tube: high-pressure helium up one line, back down the other.",
    summary:
      "A water-cooled compressor on the floor. It pushes helium gas at around 20 bar up a braided flex line to the rotary valve on the pulse-tube head, and takes it back down the other line at low pressure.",
    engineering:
      "It is the largest single power draw in the installation and the loudest thing in the room. The two flex lines are long on purpose: they let the compressor stand away from the cryostat and keep its vibration off the frame. The cooling water carries the heat of compression out of the room; if it stops, the pulse tube stops, and the refrigerator starts to warm.",
    physics:
      "The compressor only makes a pressure difference. The cooling happens in the pulse tube, where the rotary valve switches the head between the high- and low-pressure lines about once a second, and the gas expanding in the cold end takes heat with it.",
  },

  "hemt-amplifier": {
    tagline: "Amplifies the readout signal at 4 K, before it meets any warm noise.",
    summary:
      "A small transistor amplifier bolted to the 4 K plate on the readout output line. The signal coming up from the processor is a few photons; this is the first large gain stage it meets.",
    engineering:
      "A high-electron-mobility transistor with roughly 40 dB of gain and a noise temperature of a few kelvin. It sits at 4 K because the stage can take its few milliwatts of power, which the colder stages could not. Its bias comes from a supply in the readout rack, through filtered DC wiring.",
    physics:
      "The noise an amplifier adds is referred to its input. Placing the first large gain stage cold means everything after it, at room temperature and much noisier, is adding noise to a signal that is already thousands of times larger. That ordering is what makes a single-shot readout possible.",
  },

  "cryo-isolators": {
    tagline: "Stop noise travelling back down the readout line to the qubits.",
    summary:
      "Below the mixing chamber plate, on the readout output: a pair of isolators, whose cylinders are their magnets, and a parametric amplifier. Together they let the signal out and keep warm noise from coming back in.",
    engineering:
      "An isolator passes microwaves one way and dumps anything travelling the other way into a cold load. Two are used in series. The parametric amplifier, a travelling-wave or Josephson parametric amplifier, adds 15 to 25 dB of gain before the HEMT with close to the minimum noise quantum mechanics allows.",
    physics:
      "Thermal photons arriving from the warmer stages would dephase the qubits through the readout resonator. The isolators terminate that backward path at mixing chamber temperature, where the thermal occupation at a few gigahertz is negligible.",
  },

  "top-flange": {
    tagline: "The room-temperature deck the whole refrigerator hangs from.",
    summary:
      "The structural top of the machine. Everything below it hangs from this plate, and every cable enters through it.",
    engineering:
      "Carries the vacuum feedthroughs, the pumping lines and the signal connectors. Coaxial lines start here at 300 K and run downward, being thermally anchored at each stage on the way.",
  },

  "stage-50k": {
    tagline: "Intercepts the room-temperature radiative load.",
    summary:
      "The first cold stage, at roughly 40 to 50 K. Its job is to absorb most of the heat radiating in from the room so the colder stages below never see it.",
    engineering:
      "A plate anchored to the pulse tube's first stage, carrying a shield that hangs down and surrounds everything colder. The shield is often gold-plated: gold has low emissivity in the infrared, so it both radiates and absorbs less. Every wire passing through is heat-sunk to this plate before continuing down.",
    physics:
      "Radiative heat exchange between two surfaces scales roughly as the difference of the fourth powers of their temperatures. A shield at 50 K sitting between a 300 K wall and a 4 K stage cuts the radiative load on the 4 K stage by orders of magnitude, because the 4 K stage now sees 50 K rather than 300 K. This is the whole argument for nesting shields.",
    mathematics:
      "For grey surfaces, net radiative flux goes as σ(T₁⁴ − T₂⁴). Dropping the surrounding temperature from 300 K to 50 K reduces T⁴ by a factor of about 1300, which is why the first shield does so much of the work.",
  },

  "stage-4k": {
    tagline: "Where superconductivity and the first amplifiers begin.",
    summary:
      "At roughly 4 K, many materials used in the machine are already superconducting, and the first stage of readout amplification lives here.",
    engineering:
      "Anchored to the pulse tube's second stage. This is where niobium-titanium coaxial cable becomes useful: superconducting below its transition temperature, so it carries signals down to the colder stages without dumping resistive heat into them. Cryogenic HEMT amplifiers, which need a few milliwatts of bias power, are also mounted here rather than lower down, because a milliwatt at 10 mK would be catastrophic and at 4 K is routine.",
    physics:
      "Placement follows the cooling budget. Cooling power falls dramatically as temperature falls, so components are mounted at the warmest stage where they will still work. That single principle explains most of the machine's vertical layout.",
  },

  "stage-still": {
    tagline: "Pumping here is what drives the dilution cycle.",
    summary:
      "At roughly 0.7 to 1 K. This stage is not just another step down. It is the active part of the refrigerator, where helium-3 is pumped away to keep the cycle running.",
    engineering:
      "The still is held near 0.7 to 1 K, usually with a small heater, because that is the temperature at which helium-3 evaporates from the liquid far more readily than helium-4 does. Pumping the vapour off the still and returning it to the circuit is what continuously drives helium-3 across the phase boundary in the mixing chamber below.",
    physics:
      "At these temperatures the vapour above the dilute mixture is overwhelmingly helium-3, because its vapour pressure is much higher than helium-4's. Selectively removing helium-3 from the dilute phase is what keeps that phase below its equilibrium concentration, which is what keeps helium-3 crossing the boundary, and crossing the boundary is what absorbs heat.",
  },

  "stage-cold-plate": {
    tagline: "An intermediate anchor between the still and the mixing chamber.",
    summary:
      "Roughly 50 to 100 mK. A further thermal anchoring point for wiring and hardware on the way down to the coldest stage.",
    engineering:
      "Carries heat-sinking for cables and often the final filtering and attenuation stages before the processor. Anchoring here matters: a cable that arrives at the mixing chamber still carrying heat from above would simply warm the coldest stage.",
  },

  "stage-mixing-chamber": {
    tagline: "The coldest stage, where the processor lives.",
    summary:
      "Roughly 10 to 20 mK, about a hundred times colder than deep space. The quantum processor is mounted directly beneath this plate.",
    engineering:
      "The mixing chamber plate is the experimental platform. Its cooling power is small (typically microwatts, and falling steeply as temperature drops), so every milliwatt of dissipation anywhere below the still stage has to be accounted for. This constraint, more than anything else, shapes how many qubits a given refrigerator can host.",
    physics:
      "Two things make this temperature necessary. First, thermal occupation: a qubit near 5 GHz corresponds to about 240 mK on the ℏω/k_B scale, so operating at 10 to 20 mK keeps the qubit reliably in its ground state instead of being thermally excited. Second, thermal noise: the microwave environment the qubit sees must itself be cold, or the noise photons in the lines will drive and dephase it.",
    mathematics:
      "The thermal excited-state population of a two-level system is P₁/P₀ = exp(−ℏω₀₁/k_BT). For ω₀₁/2π = 5 GHz, ℏω₀₁/k_B ≈ 240 mK. At T = 20 mK that ratio is about e^−12 ≈ 6×10⁻⁶; at 300 mK it would be about 0.45: a coin flip rather than a qubit.",
  },

  "dilution-unit": {
    tagline: "The part of the refrigerator that reaches millikelvin.",
    summary:
      "The still, the heat exchangers and the mixing chamber together form the dilution unit, the machinery that takes over below about 1 K. The pulse tube above it can do nothing below 3 K; everything colder than that happens here.",
    engineering:
      "Helium-3 circulates continuously: condensed and pre-cooled on the way down, through counterflow heat exchangers, into the mixing chamber, then back up through the still to be pumped and returned. Go inside to see the circuit cut open. From the outside it is a sealed assembly of copper pots and thin tube, and none of the mechanism is visible.",
    physics:
      "It works because a helium-3 / helium-4 mixture below about 870 mK separates into two phases, and helium-3 crossing from the concentrated phase into the dilute one absorbs heat. That is evaporation, with the dilute phase acting as the vapour, and because helium-3 stays about 6.6 % soluble in helium-4 even at absolute zero, the vapour never runs out. Every other evaporative method fails as the temperature approaches zero; this one does not, and that is why it is the only practical way to hold a quantum processor at 10 mK indefinitely.",
    mathematics:
      "Cooling power at the mixing chamber is Q̇ ≈ 84 · ṅ₃ · T² watts, with ṅ₃ the helium-3 circulation rate in mol/s. The T² is what shapes the whole machine: at 10 mK, a hundredth of the power is available that there is at 100 mK.",
  },

  "still-pot": {
    tagline: "Helium-3 is boiled off here to drive the cycle.",
    summary:
      "The still holds the dilute mixture at around 0.7 to 1 K and lets helium-3 evaporate away, which is what pulls more helium-3 through the mixing chamber below.",
    engineering:
      "Deliberately heated to hold its temperature in the range where the vapour is almost pure helium-3. The pumped vapour is compressed, cleaned, recondensed and sent back down: a closed circuit.",
    physics:
      "Helium-3 is the lighter isotope and has the higher vapour pressure, so at this temperature the vapour is overwhelmingly helium-3 even though the liquid is mostly helium-4. That selectivity is what makes the still a helium-3 pump rather than just a hot spot.",
  },

  "heat-exchangers": {
    tagline: "Incoming helium-3 is pre-cooled by the outgoing stream.",
    summary:
      "Counterflow exchangers where warm helium-3 heading down is cooled by cold helium-3 heading back up.",
    engineering:
      "Typically sintered silver exchangers, chosen for enormous surface area. Surface area matters far more here than in ordinary heat exchangers because of Kapitza resistance: thermal contact between liquid helium and a solid becomes very poor as temperature falls, so the only way to move heat is to offer a great deal of contact area.",
    physics:
      "Without this pre-cooling, helium-3 would arrive at the mixing chamber carrying more heat than the dilution process could remove, and the refrigerator would stall well above its base temperature.",
  },

  "mixing-chamber-pot": {
    tagline: "Where helium-3 crosses a phase boundary and absorbs heat.",
    summary:
      "The heart of the refrigerator. Two liquid phases sit here, one floating on the other, and moving helium-3 from one into the other absorbs heat, which is what does the cooling.",
    engineering:
      "The vessel holds a helium-3-rich concentrated phase floating on a helium-4-rich dilute phase. Pumping at the still keeps drawing helium-3 out of the dilute phase, so helium-3 continuously crosses the boundary downward from concentrated to dilute.",
    physics:
      "Below about 870 mK a helium-3 / helium-4 mixture spontaneously separates into two phases. Helium-3 crossing from the concentrated phase into the dilute phase has a higher enthalpy on the dilute side, so the crossing absorbs heat from its surroundings. It is the same idea as evaporation, with the dilute phase playing the role of the vapour. The crucial difference is that helium-3 remains soluble in helium-4 at about 6.6 % even as temperature approaches absolute zero. Evaporative cooling shuts off as vapour pressure vanishes; this process does not, which is why it keeps working into the millikelvin range.",
    mathematics:
      "Cooling power scales roughly as Q̇ ≈ 84 · ṅ₃ · T² watts, with ṅ₃ the helium-3 circulation rate in mol/s and T in kelvin. The T² dependence is the key fact: halving the temperature quarters the cooling power, which is why base temperature is set by a balance against residual heat leaks rather than by pumping harder.",
  },

  "cryogenic-wiring": {
    tagline: "Signals arrive cold, quiet and heavily attenuated.",
    summary:
      "Coaxial lines carry microwave pulses from the room-temperature racks down to the processor. On the way they are deliberately weakened at every stage, which sounds wasteful, and is essential.",
    engineering:
      "Each line is thermally anchored at every stage, with attenuators at 4 K, the still and the mixing chamber. Materials change with depth: stainless steel or beryllium-copper in the warmer sections where low thermal conductivity matters, superconducting niobium-titanium below 4 K where the signal must arrive without dumping resistive heat. Input and output lines are asymmetric (inputs are attenuated hard, outputs are amplified) because they have opposite problems.",
    physics:
      "A room-temperature cable carries thermal noise characteristic of 300 K. Delivered unattenuated to a 10 mK qubit, that noise would excite and dephase it. An attenuator does two things at once: it reduces the incoming signal, and because it is itself at the stage temperature, the noise it adds is characteristic of that stage. The result is a much colder noise floor. The control pulse is simply generated strong enough to survive the attenuation.",
    mathematics:
      "A 20 dB attenuator at temperature T passes 1 % of the incoming power and replaces the rest with noise at T. Cascading roughly 20 dB at 4 K, 20 dB at the still and 20 dB at the mixing chamber leaves the qubit seeing an effective noise temperature close to the coldest stage rather than to the room. Exact distributions are design choices and vary between systems.",
  },

  "signal-trunk": {
    tagline: "The room-temperature run between the racks and the refrigerator.",
    summary:
      "Bundled coaxial cabling carrying control and readout signals between the instrument racks and the top of the refrigerator.",
    engineering:
      "Line count scales with qubit count: commonly several lines per qubit once drive, flux and readout are counted. This scaling is one of the recognised engineering obstacles to very large superconducting processors, and is the motivation behind cryogenic control electronics and signal multiplexing research.",
  },

  "room-temperature-systems": {
    tagline: "The classical machinery that makes the quantum part usable.",
    summary:
      "Racks of instruments and computers at room temperature: they generate the pulses, digitise the answers and run the software.",
    engineering:
      "Control, readout and compute are separated here for clarity. In practice they are tightly synchronised: pulses must be phase-coherent with each other and with the readout, so a shared clock ties the racks together.",
  },

  "control-electronics": {
    tagline: "Turns a gate in a circuit into a shaped microwave pulse.",
    summary:
      "The instruments that produce the actual signals that operate the qubits. A quantum gate leaves this rack as a precisely shaped burst of microwaves.",
    engineering:
      "Waveform generators synthesise the pulse envelope; mixers place it on a microwave carrier near the qubit's transition frequency; an FPGA sequences everything and handles anything that must react faster than a round trip to the host computer. Amplitude, duration, frequency and phase are all calibrated per qubit, and drift, so recalibration is routine operational work.",
    physics:
      "A single-qubit gate is a rotation on the Bloch sphere. The rotation axis is set by the pulse's phase relative to the qubit, and the rotation angle by the integral of the pulse envelope. Getting a gate right is therefore a very concrete analogue engineering problem: produce this waveform, at this frequency, with this phase, at this time.",
  },

  "awg-dac": {
    tagline: "Synthesises the pulse envelope, sample by sample.",
    summary:
      "A digital-to-analogue converter producing the shape of the control pulse.",
    engineering:
      "Envelopes are usually smooth (Gaussian or raised-cosine) rather than square. A square pulse has broad frequency content that would drive unwanted transitions; shaping it concentrates the spectrum where it is wanted.",
    physics:
      "A transmon is only weakly anharmonic: the 1→2 transition sits only a few hundred megahertz from 0→1. A pulse short enough to be fast is spectrally broad enough to reach that second transition and leak population out of the qubit subspace. Pulse shaping (DRAG being the standard technique) suppresses that leakage.",
  },

  "microwave-source": {
    tagline: "Puts the envelope onto a carrier near the qubit frequency.",
    summary:
      "Generates the microwave carrier and mixes the shaped envelope onto it.",
    engineering:
      "IQ modulation controls both quadratures, which is what allows the pulse phase, and therefore the rotation axis, to be set arbitrarily. Mixer imperfections leak carrier and sideband signals and are a standard calibration target.",
  },

  "control-fpga": {
    tagline: "Sequences the experiment and closes fast feedback loops.",
    summary:
      "Programmable logic that fires pulses on schedule, and reacts to measurement results faster than a general-purpose computer could.",
    engineering:
      "Latency is the point. Mid-circuit measurement, conditional reset and error correction all need a decision made and acted on within a small fraction of the qubit's coherence time, which rules out a round trip through a host operating system.",
  },

  "clock-distribution": {
    tagline: "Keeps every instrument phase-coherent.",
    summary:
      "A shared reference so that all the pulses agree on what time, and what phase, it is.",
    physics:
      "Qubit rotation axes are defined by phase. If two instruments drift apart in phase, gates applied from them stop composing correctly, and the errors look like a slow, mysterious calibration loss rather than a timing fault.",
    engineering:
      "A single reference oscillator is distributed to every instrument, with matched cable lengths so that a pulse leaving one chassis has a known phase relationship to a pulse leaving another.",
  },

  "readout-electronics": {
    tagline: "Listens for the tiny signal that says 0 or 1.",
    summary:
      "The instruments that send a probe tone to the processor and measure how it comes back.",
    engineering:
      "A weak tone is sent to the readout resonator, and its amplitude and phase on return are measured. Many qubits are usually read at once by giving each resonator a distinct frequency and combining them on one line: frequency multiplexing, which is what keeps the cable count manageable.",
    physics:
      "This is a dispersive measurement: the resonator's frequency shifts depending on the qubit's state, so the returning tone carries a state-dependent phase. Nothing measures the qubit directly; the qubit's state is inferred from what it did to the resonator.",
  },

  "adc-digitiser": {
    tagline: "Turns the returning microwave signal into numbers.",
    summary:
      "Digitises the down-converted readout signal so it can be processed.",
    engineering:
      "Integrating the digitised trace over the readout window and comparing against a calibrated threshold gives the assigned state. Longer integration improves discrimination but risks the qubit decaying during the measurement, so readout duration is a real trade-off.",
  },

  "readout-downconverter": {
    tagline: "Brings gigahertz signals down to a digitisable band.",
    summary:
      "Mixes the returning microwave signal down to a lower frequency the digitiser can sample.",
    engineering:
      "The returning tone near 6 to 7 GHz is mixed against a local oscillator down to an intermediate frequency of tens of megahertz, which an ADC can sample directly. Both quadratures are preserved, because the qubit state information is carried in phase as much as in amplitude.",
  },

  "readout-fpga": {
    tagline: "Decides 0 or 1, and decides it fast.",
    summary:
      "Processes the digitised trace into a state assignment, and feeds it back into the running experiment when needed.",
    engineering:
      "The two states appear as two clusters in the IQ plane. Discrimination is a classification problem, and its fidelity is quoted separately from gate fidelity because readout errors and gate errors have quite different origins and remedies.",
  },

  "hemt-bias": {
    tagline: "Powers and pumps the cryogenic amplifiers.",
    summary:
      "Supplies the bias and pump tones the amplifiers inside the refrigerator need.",
    engineering:
      "Cryogenic HEMT amplifiers need a few milliwatts of DC bias, delivered on filtered lines so the bias supply does not become a noise injection path. Parametric amplifiers additionally need a strong pump tone, generated here and routed down its own line.",
  },

  "classical-compute": {
    tagline: "Compiles the circuit and makes sense of the results.",
    summary:
      "The servers that turn a quantum program into a pulse schedule, and turn measurement records back into an answer.",
    engineering:
      "Compilation maps abstract circuits onto the processor's real connectivity and native gate set, then onto calibrated pulses. On the return path, classical processing handles state assignment, error mitigation or decoding, and statistics over many repetitions.",
    physics:
      "Quantum computation is inherently statistical: a circuit is run many times and the distribution of outcomes is the result. Classical compute is not an accessory to the quantum processor. It is inside the loop, on both sides of it.",
  },

  "control-server": {
    tagline: "Runs the experiment and owns the calibration data.",
    summary:
      "The machine that orchestrates instruments, stores calibrations and serves jobs.",
    engineering:
      "Holds the calibration database that everything else depends on: qubit frequencies, pulse amplitudes, readout thresholds and their drift history. Recalibration runs are scheduled from here, and a stale calibration shows up as a silent fidelity loss rather than an error.",
  },

  "hpc-node-a": {
    tagline: "Classical processing alongside the quantum processor.",
    summary:
      "Compute for compilation, simulation, error mitigation and decoding.",
    engineering:
      "Error-corrected operation would place a decoder here with a hard real-time deadline: syndrome data arrives continuously and must be decoded faster than it accumulates.",
  },
  "hpc-node-b": {
    tagline: "Classical processing alongside the quantum processor.",
    summary: "Compute for compilation, simulation, error mitigation and decoding.",
  },
  "hpc-node-c": {
    tagline: "Classical processing alongside the quantum processor.",
    summary: "Compute for compilation, simulation, error mitigation and decoding.",
  },
  "network-switch": {
    tagline: "Connects the stack to its users.",
    summary: "Networking between the instruments, the compute nodes and the outside world.",
  },

  "qpu-package": {
    tagline: "The quantum processor and its microwave housing.",
    summary:
      "The chip lives inside this package, bolted beneath the coldest plate. Everything else in the room exists to serve what is in here.",
    engineering:
      "A machined enclosure (usually copper or aluminium, often gold-plated) that holds the chip, routes microwave signals onto it, and controls its electromagnetic environment. Package design is a real engineering discipline: an enclosure has its own resonant modes, and a box mode landing near a qubit frequency will damage coherence.",
    physics:
      "The package is part of the circuit, not just a container. It sets the boundary conditions the on-chip structures see, and it is the last line of defence against stray magnetic fields and infrared photons, both of which break Cooper pairs and create quasiparticles that shorten qubit lifetimes.",
  },

  "qpu-shield": {
    tagline: "Keeps stray fields and stray light away from the qubits.",
    summary:
      "Nested magnetic and infrared shielding around the processor package.",
    engineering:
      "Typically a superconducting can plus high-permeability magnetic shielding, and light-tight construction with infrared-absorbing coatings inside.",
    physics:
      "Two distinct threats. Magnetic flux threading a superconducting loop shifts qubit frequencies and, if it moves, dephases them. Infrared photons carry enough energy to break Cooper pairs (the pair binding energy in aluminium corresponds to roughly a few hundred gigahertz), creating quasiparticles that dissipate energy and shorten T₁.",
  },
};
