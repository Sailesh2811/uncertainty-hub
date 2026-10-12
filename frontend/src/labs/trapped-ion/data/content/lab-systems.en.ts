import type { ContentRecord } from "../schema";

/**
 * Lab-level systems: the chamber, the magnetic environment, the RF and DC
 * drives, the control electronics, the microwave source and the table.
 * Keys match the ids in `data/components/lab.ts`.
 */
export const LAB_SYSTEMS_CONTENT: Record<string, ContentRecord> = {
  "ion-computer": {
    tagline: "The whole installation: a small vacuum chamber surrounded by a room of equipment.",
    summary:
      "A trapped-ion quantum computer is mostly lab equipment arranged around one chamber about the size of a football. Inside it, a chain of ions occupies a region a few tens of micrometres long, held in place by electric fields. Everything outside the chamber exists to prepare, control and read those few atoms: lasers, RF and DC electronics, imaging, timing hardware and a classical computer.",
    why: "Atoms are identical and isolated from each other by vacuum, which makes them excellent qubits, but isolating them takes a large amount of supporting hardware. The machine is the sum of that support and the atoms it protects.",
    whatBreaks:
      "Any one of the support systems can end a run: a lost laser lock, a drifting RF amplitude or a failed pump shows up as ions that stop fluorescing, move out of position or fail to hold their quantum state. The operator usually sees the symptom in the camera image or the detection counts first.",
    quantities: [
      { label: "Chamber size", value: "about 0.3", unit: "m", class: "approximate", note: "A football-sized vacuum vessel; the number varies widely between labs." },
      { label: "Ion chain length", value: "a few tens", unit: "µm", class: "approximate", note: "About 4 to 5 µm between neighboring ions at an axial frequency near 0.5 MHz." },
      { label: "Default chain", value: "4", unit: "ions", class: "illustrative", note: "The default chain in this app; the sliders go up to 32." },
    ],
    conceptualNote:
      "The lab view shows the equipment around the chamber. The ions themselves are far too small to appear at this scale; descend into the chamber to see them.",
  },

  "vacuum-chamber": {
    tagline: "A baked steel vessel held near 1e-11 mbar so that the ions are left alone.",
    summary:
      "The chamber is a stainless steel or titanium vessel with windows (viewports) for laser beams and imaging, and electrical feedthroughs for the trap. It is pumped to about 1e-11 mbar, an ultra-high vacuum where only a few hundred thousand gas molecules remain in each cubic centimetre. Select it to descend to the cut-away and see the trap inside.",
    why: "A trapped ion is held by shallow electric fields, so a single hard collision with a background gas molecule can heat it, knock it out of its place in the chain or remove it from the trap. At this pressure an ion survives long enough to run experiments for hours.",
    whatBreaks:
      "A leak or a failing pump raises the pressure and the collision rate climbs in proportion. The operator sees ions that reorder, dim suddenly or vanish from the camera image, and chains that need reloading more and more often.",
    engineering:
      "The chamber is built from low-outgassing steel or titanium with copper-gasketed flanges, and is baked at roughly 200 °C for days to drive water off the walls. An ion pump and a non-evaporable getter pump hold the pressure, because neither has moving parts and so neither shakes the apparatus. A hot-cathode ion gauge or the ion pump current reports the pressure, and small viewports with anti-reflection coatings at the laser wavelengths let the light in and the fluorescence out. The trade-off is access: every window, feedthrough and flange is a possible leak and a possible source of stray fields, so designs keep their number small. Surface-electrode traps are often mounted on a chip carrier, and the oven that supplies the Yb atoms must be heated without spoiling the vacuum.",
    physics:
      "At pressure P and temperature T the gas density is n = P / (kB T), about 2e5 molecules per cm³ at 1e-11 mbar and 300 K, mostly hydrogen. A molecule approaching an ion is attracted by the charge it induces in the molecule, and the capture (Langevin) rate constant is k_L = (e / 2 eps0) sqrt(alpha / mu), with alpha the polarizability of the molecule and mu the reduced mass. This constant does not depend on the molecule's speed, so the collision rate is simply k_L n. For H2 on Yb+ that gives roughly one collision per ion every 45 minutes at 1e-11 mbar. A collision adds energy that the cooling lasers must remove, can reorder the ions or eject one from the chain, and occasionally changes the ion chemically so that it no longer responds to the lasers.",
    mathematics:
      "n = P / (kB T), where P is the pressure in pascals, kB the Boltzmann constant and T the gas temperature.\nrate = k_L n, where k_L is the Langevin rate constant and n the gas density; the collision rate scales linearly with pressure.",
    quantities: [
      { label: "Operating pressure", value: "1e-11", unit: "mbar", class: "typical", note: "Default of this app (baked, ion- and getter-pumped).", source: "src/config/defaults.ts, VACUUM" },
      { label: "Collision rate per ion", value: "about 1 per 45 min", class: "approximate", note: "Langevin capture of H2 at 300 K and 1e-11 mbar.", source: "Langevin model, src/physics/budget.ts" },
      { label: "Gas density", value: "about 2e5", unit: "molecules per cm³", class: "approximate" },
      { label: "Bake temperature", value: "about 200", unit: "°C", class: "typical", note: "Held for days during pump-down." },
    ],
  },

  "magnetic-shield": {
    tagline: "Mu-metal layers that suppress slow and mains-frequency magnetic field noise at the ions.",
    summary:
      "The shield is one or more nested layers of mu-metal, a nickel-iron alloy with very high magnetic permeability, enclosing the trap region. It guides external magnetic flux around the ions, cutting both slow drifts and the 50 or 60 Hz hum of the building. It is what lets a clock qubit stay coherent for seconds.",
    why: "The qubit frequency depends on the magnetic field at the ion. Fluctuations of that field blur the phase of a superposition, and the shield removes most of them before they reach the ions.",
    whatBreaks:
      "A magnetized shield (after a nearby magnet or a power surge) or a gap that lets mains pickup in shows up as shorter coherence: Ramsey fringes lose contrast faster, and the line frequency appears as a ripple in the measured qubit frequency.",
    engineering:
      "Shields are made from annealed mu-metal sheet, often two or three nested cylinders with end caps, each layer adding its shielding factor to the others. They must be demagnetized (degaussed) after assembly because residual magnetization limits the benefit. Holes for viewports and cables weaken the shielding, so the openings are kept small and often sit along the axis. The shield is passive and works best at low frequency; at higher frequencies eddy currents in the metal chamber and shield walls take over. Reported shielding factors for such assemblies run from tens to a few hundred, depending on the design and the frequency.",
    physics:
      "The Yb+ clock transition between F=0, mF=0 and F=1, mF=0 has no first-order magnetic shift, but a second-order shift of 310.8 Hz per gauss squared, delta_f = 310.8 B². A fluctuating field of rms size sigma_B around a bias B changes the frequency by about 2 * 310.8 * B * sigma_B, so the noise matters in proportion to the bias field. The states with mF = ±1 are first-order sensitive at 1.4 MHz per gauss and would be far more affected. The shield reduces sigma_B, and the bias coils set B as low as practical.",
    mathematics:
      "delta_f = K2 B², with K2 = 310.8 Hz per gauss squared and B the field in gauss.\nsigma_f = 2 K2 B sigma_B, where sigma_B is the rms field noise.",
    quantities: [
      { label: "Clock shift coefficient", value: "310.8", unit: "Hz/G²", class: "typical", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Residual field noise (default)", value: "2e-5", unit: "G rms", class: "illustrative", note: "At a 5 G bias this gives about 0.06 Hz rms frequency noise on the clock qubit.", source: "src/config/defaults.ts, NOISE" },
      { label: "Shielding factor", value: "tens to hundreds", class: "architecture-dependent", note: "Depends on layers, openings and frequency." },
    ],
  },

  "magnetic-coils": {
    tagline: "Coils that set a steady field of a few gauss to define the quantization axis.",
    summary:
      "A set of current-carrying coils, usually in Helmholtz-like pairs, produces a uniform field of a few gauss at the ions. The field splits the sublevels of the atom so that the lasers and microwaves can pick out individual transitions, and it fixes the direction that the laser polarizations are measured against. The default here is 5 gauss.",
    why: "Without a defined field direction the magnetic sublevels are degenerate and the lasers pump the ion into dark superposition states. A steady, known field makes state preparation and detection work.",
    whatBreaks:
      "Current noise or drift in the coil supply changes the field and the qubit frequency. The operator sees the resonance shifting from day to day, or a loss of contrast when the supply is noisy.",
    engineering:
      "Coils are wound from copper wire or printed on a frame around the chamber, sometimes inside the shield and sometimes outside. They are driven from a low-noise, current-regulated supply, with a stability of a part in 1e4 to 1e5 often being the goal. Three orthogonal sets also cancel the residual field and set its direction. The trade-off is heating of the coils and any magnetization of nearby parts, and the lower the bias, the less the second-order clock shift amplifies noise.",
    physics:
      "The applied field B splits the hyperfine sublevels linearly for mF = ±1 states (1.4 MHz per gauss in Yb+) and by 310.8 B² Hz for the clock states. A few gauss is large enough to separate the lines from one another and to dominate stray fields, yet small enough to keep the clock shift near a few kilohertz. At 5 G the clock frequency moves by about 7.8 kHz, and a relative field noise of sigma_B / B changes the clock frequency by 2 delta_f sigma_B / B.",
    quantities: [
      { label: "Bias field", value: "5", unit: "G", class: "typical", note: "The default in this app; labs use 1 to 10 G.", source: "src/config/defaults.ts, QUBIT" },
      { label: "Clock shift at 5 G", value: "about 7.8", unit: "kHz", class: "approximate", note: "310.8 Hz/G² times B²." },
      { label: "Field stability goal", value: "1e-4 to 1e-5", unit: "relative", class: "approximate" },
    ],
  },

  "rf-electronics": {
    tagline: "The chain that makes the high-voltage RF drive for the trap.",
    summary:
      "This group holds the RF source, amplifier and helical resonator that together make the oscillating voltage on the trap electrodes. The oscillating field confines the ions radially. The step-up in voltage is done in the resonator rather than the amplifier.",
    why: "A trap needs hundreds of volts at tens of MHz, which no amplifier delivers directly into the capacitive load of the electrodes. The chain makes it practical.",
    whatBreaks:
      "A failure anywhere in the chain changes the RF amplitude at the trap, and the radial confinement changes with it. The operator sees chain frequencies move, ions heated or lost when the voltage drops.",
    quantities: [
      { label: "RF frequency range", value: "20 to 50", unit: "MHz", class: "typical", note: "10 to 60 MHz on the sliders in this app.", source: "src/config/defaults.ts, ROD_TRAP" },
    ],
  },

  "rf-source": {
    tagline: "A synthesizer and power amplifier that make the 20 to 50 MHz trap drive.",
    summary:
      "A frequency synthesizer produces a clean sine wave at the trap drive frequency, and a power amplifier raises it to a few watts. The amplified signal goes to the helical resonator, which steps it up to the electrode voltage. The drive frequency is set once and then left alone.",
    why: "The radial confinement of the ions comes from an oscillating electric field. The source sets its frequency and, with the amplifier gain, its amplitude.",
    whatBreaks:
      "Amplitude noise on the drive changes the radial trap frequency and heats the ion motion, and phase or frequency drift moves the resonator off its peak. The operator sees a falling reflected power margin, heating-rate increases or the ions moving.",
    engineering:
      "The source is typically a low-phase-noise synthesizer feeding a linear amplifier of a few watts, with a directional coupler to monitor forward and reflected power. A feedback loop, often with a pickup coil or a capacitive divider at the trap, stabilizes the amplitude. The trade-off is noise against power: the amplifier must be quiet at the ion's secular frequencies, around a megahertz away from the carrier, because noise there drives motion directly. Rod traps run at 20 to 50 MHz and surface chips at 20 MHz or so, with different voltages.",
    quantities: [
      { label: "Drive frequency (rod trap)", value: "30", unit: "MHz", class: "typical", source: "src/config/defaults.ts, ROD_TRAP" },
      { label: "Drive frequency (surface chip)", value: "22", unit: "MHz", class: "typical", source: "src/config/defaults.ts, SURFACE_TRAP" },
      { label: "Amplifier power", value: "a few", unit: "W", class: "approximate" },
    ],
  },

  "helical-resonator": {
    tagline: "A quarter-wave coil resonator that steps the RF up to hundreds of volts.",
    summary:
      "The helical resonator is a coil of wire inside a grounded metal can, tuned so that the coil and the trap capacitance resonate at the drive frequency. At resonance it acts as a transformer with a loaded quality factor of a few hundred, turning a few watts into tens of volts for a surface chip or a few hundred volts for a rod trap. The default rod trap here runs at 450 V and 30 MHz.",
    why: "The trap's electrodes are a capacitive load that an amplifier cannot drive to hundreds of volts directly. The resonator raises the voltage and filters out noise away from the drive frequency.",
    whatBreaks:
      "If the resonant frequency drifts (temperature changes or a loose connection), the voltage at the trap falls and the ions lose radial confinement. The operator sees reflected power rise and the ions heat or leave the stability region.",
    engineering:
      "The coil is typically copper or silver-plated wire wound inside an aluminum or copper shield, with a length of about a quarter of the wavelength in the coil. The loaded Q of a few hundred sets the bandwidth, and so the compromise between voltage gain and tolerance to drift: a higher Q gives more voltage but is more sensitive to temperature and trap capacitance. A tuning slug or a small variable capacitor trims the resonance, and the trap connects at the open end of the coil. A pickup loop gives the amplitude signal for stabilization. Keeping the whole assembly short matters, as cable lengths between resonator and chamber add capacitance and lower the frequency.",
    physics:
      "At resonance the stored energy E = C V² / 2 is replenished by the drive power P each cycle, so P = omega C V² / (2 Q_L), with Q_L the loaded quality factor, which gives V = sqrt(2 P Q_L / (omega C)). The ion feels the RF as a time-averaged force, the pseudopotential. Its motion obeys the Mathieu equation with q = 2 e V / (m r0² Omega²), where e is the ion charge, m its mass, r0 the electrode distance and Omega the drive angular frequency, and the radial secular frequency is about q Omega / (2 sqrt 2). Stable trapping needs q below about 0.9 (with a near zero), and typical operation is around 0.2 to 0.4. For the default rod trap this gives q of about 0.23 and a radial frequency near 2.4 MHz.",
    mathematics:
      "V = sqrt(2 P Q_L / (omega C)), where P is the drive power, Q_L the loaded quality factor, omega the angular frequency and C the total capacitance of the trap and coil.\nq = 2 e V / (m r0² Omega²), where e is the ion charge, m the ion mass, r0 the distance from the axis to the electrodes and Omega the RF angular frequency.\nomega_secular = (Omega / 2) sqrt(a + q² / 2), where a is the static (DC) stability parameter.",
    quantities: [
      { label: "Loaded Q", value: "a few hundred", class: "typical" },
      { label: "Rod trap voltage", value: "450", unit: "V", class: "typical", note: "Default here at 30 MHz; real traps use tens to a few hundred volts.", source: "src/config/defaults.ts, ROD_TRAP; Siverns et al., Appl. Phys. B 107, 921 (2012)" },
      { label: "Surface chip voltage", value: "45", unit: "V", class: "typical", note: "Default here at 22 MHz.", source: "src/config/defaults.ts, SURFACE_TRAP" },
      { label: "Mathieu q (rod default)", value: "about 0.23", class: "approximate", note: "Stable operation needs q below about 0.9." },
    ],
    simplifiedModel:
      "The stability diagram is the exact Mathieu solution for one ideal linear trap, without stray fields, electrode imperfections or micromotion from displaced ions.",
  },

  "dc-electronics": {
    tagline: "The group of boards that set the static voltages on the trap electrodes.",
    summary:
      "These boards supply the slowly varying DC voltages that shape the axial potential and move the ions along the trap. A computer sends them new voltages as a stream of values, and they apply the values to many electrodes at once.",
    why: "The RF field holds ions on the trap axis, but only static fields choose where along it they sit and how tightly. The DC drive is also what moves ions between zones.",
    whatBreaks:
      "Noise or drift on a DC output changes the axial trap frequency or pushes the ion off the RF null. The operator sees heating, shifted positions or a chain that reorders.",
    quantities: [
      { label: "DC output range", value: "±10", unit: "V", class: "typical", source: "src/config/defaults.ts, SURFACE_TRAP" },
    ],
  },

  "dc-dac-boards": {
    tagline: "Multi-channel digital-to-analog boards, ±10 V, that set the axial well and move ions.",
    summary:
      "Banks of digital-to-analog converters drive each DC electrode of the trap, with tens to hundreds of channels at ±10 V and 16 bit resolution or better. A low-pass RC filter on each channel keeps noise from reaching the ions. The boards play stored voltage waveforms that set the axial well and shuttle ions between zones.",
    why: "A segmented trap needs a separate, precisely controlled voltage on every electrode to make an axial well, hold it still and carry ions from one place to another. A shared supply would not allow this.",
    whatBreaks:
      "Noise, glitches or a slow drift on a channel change the axial frequency or heat the ions, and a missed update during shuttling leaves the ion with extra motion. The operator sees heating rates rise, chain positions move or transport fail.",
    engineering:
      "Typical boards pack 8 to 32 channels each of 16 to 20 bit converters with output of ±10 V, and a system chains many boards to reach hundreds of channels. A 16 bit converter over a 20 V span gives steps of about 0.3 mV, and noise at the ion's secular frequencies (hundreds of kHz up to MHz) has to be far below that. RC filters with a cutoff of tens to a few hundred kHz remove most of it, at the price of slowing the fastest waveforms, which is an architecture-dependent trade-off. Boards update at around 1 MS/s or faster from waveforms loaded in advance and triggered by the FPGA. Many channels, and the cabling that carries them through the chamber, are among the practical limits to scaling.",
    quantities: [
      { label: "Channels", value: "tens to hundreds", class: "architecture-dependent" },
      { label: "Output range", value: "±10", unit: "V", class: "typical", source: "src/config/defaults.ts, SURFACE_TRAP" },
      { label: "Resolution", value: "16 bit or better", class: "typical", note: "About 0.3 mV per step over 20 V at 16 bit." },
      { label: "Filter cutoff", value: "tens to a few hundred", unit: "kHz", class: "architecture-dependent" },
    ],
  },

  "control-system": {
    tagline: "The computer, FPGA, waveform generators and microwave source that run the experiment.",
    summary:
      "The control system turns a quantum circuit into the timed pulses and voltages that act on the ions. A computer plans the work, a field-programmable gate array (FPGA) carries it out with precise timing, and waveform generators and a microwave source make the signals that reach the lasers' modulators and the trap.",
    why: "Quantum gates last microseconds and need timing accurate to nanoseconds, which an ordinary computer cannot guarantee. The control system splits the job into a flexible planning layer and a rigid timing layer.",
    whatBreaks:
      "A timing error or a missed trigger shifts or drops a pulse, and the experiment produces wrong results without any obvious fault. The operator sees fidelity drop, or sequences that fail on some runs only.",
    quantities: [
      { label: "Timing resolution", value: "about 1", unit: "ns", class: "typical" },
    ],
  },

  "control-computer": {
    tagline: "A workstation that compiles circuits into pulse schedules and analyzes the data.",
    summary:
      "The control computer takes a quantum circuit, compiles it into the native gates (single-qubit rotations, virtual Z rotations and the entangling gate on any pair) and then into a schedule of pulses with start times, frequencies and phases. It sends the schedule to the FPGA, collects the detection counts and analyzes them, so the experimenter gets bit strings and statistics. The same machine runs calibration routines and logs the results.",
    why: "Someone has to translate an algorithm into the specific operations that the ions understand and handle the results. A flexible, software-based layer lets labs change experiments without rebuilding hardware.",
    whatBreaks:
      "A bad calibration value or a compilation error gives a circuit that runs but gives wrong answers. The operator sees low fidelity, a drift in the gate parameters or results that depend on which day the calibration was run.",
    engineering:
      "The computer runs a control framework, often ARTIQ or similar software, with experiment code written in Python and compiled for the FPGA. Software timing is only good to about a millisecond, so the computer sends the whole pulse schedule in advance and lets the FPGA run it. Each shot takes a few hundred microseconds to a few milliseconds, with state preparation (about 250 µs in this app) and detection (300 µs) dominating, so the computer runs hundreds of shots per circuit. Calibration loops continuously refit frequencies, pulse durations and amplitudes. The trade-off is the rate at which data comes back and decisions are made: the more that can be moved onto the FPGA, the faster the loop.",
    quantities: [
      { label: "Shots per circuit (default)", value: "500", class: "illustrative", source: "src/config/defaults.ts, CIRCUIT" },
      { label: "State preparation time", value: "250", unit: "µs", class: "illustrative", source: "src/config/defaults.ts, CIRCUIT" },
      { label: "Detection time", value: "300", unit: "µs", class: "typical", source: "src/config/defaults.ts, DETECTION" },
    ],
    simplifiedModel:
      "Each error term is the infidelity one mechanism would cause on its own, and the total is their sum, which slightly overestimates when the terms are large.",
  },

  "fpga-control": {
    tagline: "A programmable chip that fires pulses and counts photons with nanosecond timing.",
    summary:
      "The FPGA is the real-time heart of the control system. It plays out the pulse schedule from the computer with timing at the nanosecond scale, triggers the AOMs, the waveform generators and the DC boards, and counts the pulses from the photomultiplier tubes during detection. It can also make conditional decisions, such as repeating a step until the ion reads as bright.",
    why: "Gate pulses last microseconds and have to line up with each other to a small fraction of that, with no jitter from an operating system. A hardware logic chip provides deterministic timing that software cannot.",
    whatBreaks:
      "Timing jitter or a lost trigger shows up as phase errors between pulses or detection windows that miss the fluorescence. The operator sees lower gate fidelity and noisy counts without a clear drift in any one setting.",
    engineering:
      "Gateware on the FPGA keeps a queue of timestamped events and fires each output at its time, with resolution of about a nanosecond. Digital outputs trigger switches and DDS or AWG channels, and inputs timestamp photon pulses from the detectors. Feedback, such as a repeat-until-success loop for state preparation or loading, can run in hardware in well under a microsecond to a few microseconds. The limits are the number of channels and the fixed clock rate of the chip, and clock distribution must be clean, as all other devices lock to it.",
    quantities: [
      { label: "Timing resolution", value: "about 1", unit: "ns", class: "typical" },
      { label: "Feedback latency", value: "sub-µs to a few", unit: "µs", class: "architecture-dependent" },
    ],
  },

  awg: {
    tagline: "Waveform generators that shape pulses and multi-tone signals for AOMs and AODs.",
    summary:
      "An arbitrary waveform generator (AWG) makes radio-frequency signals of any shape, which are sent to the acousto-optic modulators and deflectors on the laser table. By shaping the amplitude it makes smooth pulses that avoid exciting unwanted transitions, and by adding several frequencies at once it makes a deflector steer light to several ions together. The FPGA triggers it and tells it which waveform to play.",
    why: "Fast gates need pulses with controlled shape, phase and frequency, and entangling gates need several tones at a time. A programmable waveform generator provides that control in one device.",
    whatBreaks:
      "Phase glitches, amplitude error or a wrong calibration of the frequency table change the pulses and the light that reaches the ions. The operator sees reduced fidelity, crosstalk between ions or beams that point in the wrong place.",
    engineering:
      "AWGs used for this work typically generate signals at about 100 to 300 MHz carrier frequencies to match the modulators, with sample rates of 1 GS/s or more and 10 to 16 bit resolution. Direct digital synthesizers (DDS) are a cheaper alternative with fewer degrees of freedom. A multi-tone signal for a deflector is the sum of several tones, with amplitude and phase calibrated per ion to cancel optical aberrations. The trade-offs are the number of channels, the phase noise relative to the other devices and the memory available for waveforms, which grows with the pulse length and the sample rate.",
    quantities: [
      { label: "Modulator drive frequency", value: "about 100 to 300", unit: "MHz", class: "typical", note: "The frequency range that most AOMs and AODs are built for." },
      { label: "Sample rate", value: "1 GS/s or more", class: "typical" },
    ],
  },

  "microwave-source": {
    tagline: "A 12.6428 GHz source that drives the Yb+ clock qubit directly.",
    summary:
      "The microwave source makes a field at 12.6428 GHz, the hyperfine splitting between the F=0 and F=1 levels of 171Yb+ that serves as the qubit. A pulse from a nearby horn rotates the qubit state, and the pulse length and phase set the rotation angle and axis. Microwave drives are slow in this machine, with Rabi frequencies of tens of kilohertz, but very clean.",
    why: "It provides a simple, low-noise way to rotate the whole qubit register together, for calibration, state preparation and some sequences, without any laser. It also provides the frequency reference that the Raman beams must match.",
    whatBreaks:
      "Frequency error or amplitude drift makes rotations incomplete: the operator sees Rabi oscillations with reduced contrast or a changed period, and Ramsey fringes that drift as the frequency moves.",
    engineering:
      "The source is a synthesizer locked to a stable reference (often a rubidium clock or a GPS-disciplined oscillator), followed by an amplifier and switch gated by the FPGA. Its output carries to the horn by coaxial cable. The qubit frequency shifts with the bias field, so the source frequency is recalibrated against Ramsey scans. An amplifier of a few watts gives Rabi frequencies in the tens of kilohertz at the ion in a typical arrangement. The limit is that microwaves from a horn cannot address a single ion, because the wavelength of about 2.4 cm is far bigger than the ion spacing.",
    physics:
      "A microwave field of angular Rabi frequency Omega and detuning delta from the qubit frequency rotates the Bloch vector about the axis (Omega, 0, delta) at the generalized rate W = sqrt(Omega² + delta²). On resonance the ion flips completely after a pi pulse of length t = pi / Omega, which is 10 µs at the default 50 kHz Rabi frequency (Omega / 2 pi). The wavelength at 12.6 GHz is about 2.4 cm, so the field is the same for all ions in a chain and cannot be focused onto one. Because the photon momentum is tiny, the Lamb-Dicke parameter is of order 1e-6, and the drive does not couple to the ions' motion.",
    mathematics:
      "W = sqrt(Omega² + delta²), where Omega is the Rabi frequency (angular) and delta the detuning of the drive from the qubit.\nP_up(t) = (Omega² / W²) sin²(W t / 2), the chance of finding the ion in the upper state after time t, starting from the lower state.",
    quantities: [
      { label: "Qubit frequency", value: "12.6428", unit: "GHz", class: "typical", note: "F=0 to F=1 in 171Yb+.", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Rabi frequency (horn)", value: "50", unit: "kHz", class: "typical", note: "Default in this app; tens to a few hundred kHz.", source: "src/config/defaults.ts, QUBIT" },
      { label: "Wavelength", value: "about 2.4", unit: "cm", class: "approximate" },
      { label: "Lamb-Dicke parameter", value: "of order 1e-6", class: "approximate", note: "Microwave photon recoil is negligible." },
    ],
  },

  "microwave-horn": {
    tagline: "A small antenna outside a window that sends the qubit's microwaves to the ions.",
    summary:
      "The horn is a waveguide antenna that points at the trap through a viewport and radiates the 12.6428 GHz field. It sits outside the vacuum, which keeps its metal and cables away from the trap. The field reaches all the ions in the chain equally, and so it drives the whole register at once.",
    why: "Microwaves are the simplest way to drive the hyperfine qubit without a laser. The horn gets the field into the chamber without a feedthrough that would add leaks or noise.",
    whatBreaks:
      "A shifted horn, a loose cable or a reflection from the chamber changes the field amplitude at the ions. The operator sees a Rabi frequency that differs from the calibrated value and a pi pulse that no longer flips the state fully.",
    engineering:
      "A standard-gain horn or an open waveguide with an adapter mounted to a viewport or to a small arm outside the shield is typical, fed from the amplifier by a coaxial cable. Chamber and shield walls reflect and shape the field, so the amplitude at the ion depends on position and polarization; the usual remedy is empirical placement and calibration. Because the wavelength (about 2.4 cm) is larger than any ion spacing, microwaves cannot address a single ion and impart essentially no momentum, so they do not couple to motion. Single-ion control and entangling gates use focused laser beams instead.",
    quantities: [
      { label: "Frequency", value: "12.6428", unit: "GHz", class: "typical", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Wavelength", value: "about 2.4", unit: "cm", class: "approximate" },
    ],
  },

  "optical-table": {
    tagline: "A rigid, floating steel table that carries the optics and holds the chamber steady.",
    summary:
      "The optical table is a thick breadboard of steel, with a honeycomb core and a regular grid of threaded holes, on which the lasers, modulators, mirrors and the vacuum chamber are mounted. Its stiffness keeps the optical path stable. It is itself supported on air-filled legs that block vibrations from the floor.",
    why: "The laser beams must hit ions only a few micrometres apart, so the position of the beam relative to the ion must stay stable at the sub-micrometre level. A stiff table and a quiet mount make this possible.",
    whatBreaks:
      "A table that rocks or a loose mount lets the beam move over the ion, which changes the light intensity each ion sees. The operator sees fluctuating gate fidelity, increased crosstalk into neighbors and slow drifts in the alignment through the day.",
    engineering:
      "Typical tables are 1 to 2.5 m long, made of ferromagnetic or non-magnetic stainless steel with a sandwich honeycomb core, and tuned to have damped resonances well above the building's vibration band. Optics are held in posts and mounts, with short, stiff paths where possible, and the beams are often carried to the chamber by optical fiber so that only the final focus sits near the trap. Enclosures reduce air currents and temperature drift, which also move beams. The compromise is between stiffness and access: closely packed, short paths are stable but hard to adjust.",
    quantities: [
      { label: "Typical length", value: "1 to 2.5", unit: "m", class: "typical" },
      { label: "Addressing beam waist", value: "1.8", unit: "µm", class: "illustrative", note: "Default in this app; neighboring ions are about 4 to 5 µm apart.", source: "src/config/defaults.ts, NOISE" },
    ],
  },

  "cable-tray": {
    tagline: "The ladder tray overhead that carries every cable from the racks to the tables.",
    summary:
      "The RF, DC, microwave, detector and network cables leave the racks through their roofs, run along a ladder tray above head height, and drop onto the tables where they are needed. Keeping them overhead keeps the floor clear and stops the cables from touching the tables, which would carry floor vibration past the air legs.",
    why: "Each table floats on air legs to isolate the optics from the floor, and a cable pulled tight between a rack and a table is a mechanical short circuit around that isolation. Routing everything down from above, with slack, keeps the tables floating.",
    whatBreaks:
      "A cable that is pulled taut or rests against a table leg couples vibration into the optics, and the beam pointing at the ions starts to wander. RF cables run beside DC lines can also pick up the trap drive, which appears as noise on the electrode voltages.",
    quantities: [
      { label: "Tray height", value: "about 2", unit: "m", class: "approximate", note: "Above head height, below the ceiling services." },
    ],
  },

  "vibration-isolation": {
    tagline: "Pneumatic legs that stop floor vibrations reaching the table and the beam pointing.",
    summary:
      "The table stands on pneumatic (air-spring) legs that act as a low-pass filter for vibrations: motion of the floor above a few hertz is strongly reduced before it reaches the optics and chamber. This protects the pointing of the laser beams relative to the ions, which matters at the micrometre scale. The legs usually sit on a floor chosen for low vibration, away from pumps and traffic.",
    why: "Floors vibrate at frequencies from about 1 to 100 Hz because of traffic, machinery and building motion. A beam that moves even a fraction of its width over the ion changes the light seen by the ion and by its neighbors.",
    whatBreaks:
      "A leaking leg, a table that touches a hose or a nearby pump that couples vibration into the table raises the beam motion. The operator sees intensity noise on the ions, more crosstalk to the neighboring ion and gate errors that change with time of day.",
    engineering:
      "Pneumatic legs have a vertical resonance of about 1 to 2 Hz, and above that the transmission falls steeply, giving a large reduction by 10 Hz. Active systems add sensors and feedback to damp the resonance. Cables, cooling-water hoses and vacuum lines that touch the table can bypass the isolation, so they are routed through soft loops or clamped to the floor. Ion pumps are favored over mechanical pumps, which shake the setup. The residual figure of merit is the relative motion between the laser spot and the ion, which has to stay a small fraction of the beam waist (a few micrometres in this app) to keep single-ion addressing clean.",
    quantities: [
      { label: "Leg resonance", value: "about 1 to 2", unit: "Hz", class: "typical" },
      { label: "Floor vibration band", value: "about 1 to 100", unit: "Hz", class: "approximate" },
      { label: "Allowed beam-ion motion", value: "well below the beam waist", class: "illustrative", note: "The waist is 1.8 µm by default.", source: "src/config/defaults.ts, NOISE" },
    ],
  },
};
