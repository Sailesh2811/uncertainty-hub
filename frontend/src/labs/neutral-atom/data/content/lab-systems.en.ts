import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the cell, its fields, the electronics and the support
 * structure of the lab. Numbers follow `config/defaults.ts` and the physics
 * modules.
 */
export const LAB_SYSTEMS_CONTENT: Record<string, ContentRecord> = {
  "atom-computer": {
    tagline: "A glass cell, a laser table and racks of electronics around a few hundred atoms.",
    summary:
      "The whole machine, from the room to a single atom. A glass cell holds the atoms in ultra-high vacuum, a laser table makes and shapes the light, racks of electronics time every pulse, and a camera reads the result out. The atoms are rubidium-87 in the default machine, and the cell is a few centimeters across.",
    why: "The qubits are neutral atoms held by light, so the machine is built around the optics and the vacuum, and the electronics synchronize them to nanoseconds. Everything in the lab exists to cool atoms, place them, steer light onto them and count the photons they emit.",
    whatBreaks:
      "Any one subsystem failing stops a run, and the failures are mostly slow: a laser drifts, a lock drops out, the vacuum degrades or a camera warms up. The machine is as reliable as its most fragile subsystem and its recalibration schedule.",
    engineering:
      "The layout follows the beam paths: lasers on a table to the left, the cell, the objective and the cameras on a second table to the right, three racks of electronics behind it and the control desk beside it. Fibers join the two tables, and the cables from the racks run along an overhead tray and drop to where they are needed.",
  },

  "glass-cell": {
    tagline: "A fused silica cell at about 1e-11 mbar where the atoms are cooled, held and measured.",
    summary:
      "The science cell is a rectangular glass box a few centimeters across with anti-reflection coatings on every window, connected through a small metal stem to an ion pump, a getter and a rubidium dispenser. The glass lets the objective sit a few millimeters from the atoms, and the pressure of about 1e-11 mbar lets an atom stay in a 1 mK tweezer for tens of seconds.",
    why: "A neutral atom is not held by the electrodes and coils of an ion trap, so the cell can be glass and the optical access is almost complete. The price is that the traps are shallow compared with room temperature, so any collision with a background gas molecule can eject an atom and the vacuum sets the lifetime.",
    whatBreaks:
      "A leak or a failing pump raises the pressure, and the symptom is a shortening atom lifetime in the tweezers. A rubidium coating on the windows scatters light and degrades images, and a window with a poor coating adds reflections that disturb the tweezers.",
    engineering:
      "The cell is made of fused silica or quartz, optically contacted or glass-to-metal sealed, with a 1 to 2 mm window on the objective side and anti-reflection coatings at 780, 850 and 480 nm. It is baked at 200 to 300 degrees C for days, then the ion pump and the non-evaporable getter hold the pressure near 1e-11 mbar. The dispenser pulses for seconds during loading. Cryogenic cells at 4 K, with a cold shield and an aperture for the objective, reach pressures 100 times lower.",
    physics:
      "A collision with a background molecule transfers energy to a trapped atom, and the atom is lost if the energy exceeds the trap depth. For a van der Waals collision the loss rate is proportional to the gas density and scales with the trap depth as U to the minus 2/5. In this model a 1 mK tweezer in a room-temperature cell at 1e-11 mbar holds an atom for 50 seconds. A 4 K cell at 1e-13 mbar holds it for about ten minutes, and it also removes the blackbody radiation that shortens the Rydberg lifetime.",
    mathematics:
      "Loss rate = (1 / 50 s) (P / 1e-11 mbar) (U / 1 mK)^(-2/5) sqrt(300 K / T_gas), where P is the pressure, U the trap depth and T_gas the gas temperature. The prefactor is anchored to the typical lifetime of a 1 mK tweezer in a baked cell.",
    simplifiedModel:
      "The lifetime uses the scaling of the van der Waals collision with trap depth and pressure, anchored to one typical value, and does not model the gas species, the temperature of the walls or the exact trap shape.",
    quantities: [
      { label: "Pressure", value: "about 1e-11", unit: "mbar", class: "typical", note: "Baked cell with ion pump and getter" },
      { label: "Tweezer lifetime at 1 mK", value: "about 50", unit: "s", class: "approximate", note: "Computed in the app from the loss model" },
      { label: "Cell size", value: "2 to 5", unit: "cm", class: "architecture-dependent" },
    ],
  },

  "magnetic-shield": {
    tagline: "A mu-metal enclosure that cuts ambient magnetic noise by a factor of 100 to 1000.",
    summary:
      "Mu-metal is a nickel alloy with a very high magnetic permeability, so field lines prefer to run through the shield around the cell and not through it. A cylinder with end caps cuts slowly varying ambient fields from the building, elevators and power lines from about a milligauss to a microgauss at the atoms.",
    why: "The qubit frequency of the clock states changes with field at second order, 575 hertz per gauss squared, and Zeeman-sensitive states change at 0.7 MHz per gauss. A field that drifts by a milligauss ruins sub-Doppler cooling and dephases the sensitive states.",
    whatBreaks:
      "A shield that is magnetized by a current spike has a remanent field and loses its shielding until it is demagnetized. A hole too big for the beams lets in the field, and the symptom is a Ramsey phase that follows the building's elevator.",
    engineering:
      "A cylinder 30 to 60 cm across with a double wall and apertures sized for the beams and the objective, annealed after machining to restore the permeability. A degaussing coil of a few turns demagnetizes it with a decaying AC current.",
    quantities: [
      { label: "Shielding factor", value: "100 to 1000", class: "typical", note: "For slow fields, with a few apertures" },
      { label: "Residual field noise", value: "about 1", unit: "mG", class: "typical", note: "The default noise level of the model" },
    ],
  },

  "magnetic-coils": {
    tagline: "Anti-Helmholtz and shim coils that make the MOT field and the bias field.",
    summary:
      "A pair of large coils with opposite currents makes the quadrupole field of the MOT, 12 G/cm along the axis by default. Three pairs of rectangular bias coils on a cage round the cell, one pair for each axis, make the uniform bias field of a few gauss that defines the quantization axis and cancel the Earth's field. They are driven by programmable current supplies that switch in milliseconds.",
    why: "The MOT needs a field that grows linearly from zero, so the Zeeman shift varies in space. Later the field must be zero or small and well defined, so the coils are switched and ramped through the sequence.",
    whatBreaks:
      "A coil current that does not turn off cleanly leaves eddy currents in the surrounding metal, and the cloud drifts for tens of milliseconds. Noise in the bias current is directly noise in the qubit frequency of the Zeeman-sensitive states.",
    engineering:
      "The MOT coils are a few dozen turns of hollow copper tube with water cooling, drawing 10 to 50 A. The shim coils are a few turns of wire on a cage, driven by low-noise supplies at a few amperes. The FPGA triggers fast switches that ramp the currents through the stages.",
    quantities: [
      { label: "Quadrupole gradient along the axis", value: "12", unit: "G/cm", class: "typical", note: "10 to 20 G/cm is the usual range" },
      { label: "Bias field", value: "about 3", unit: "G", class: "typical" },
    ],
  },

  "microwave-antenna": {
    tagline: "A small antenna outside the cell that rotates all the qubits at once at 6.8 GHz.",
    summary:
      "A horn or a loop antenna a few centimeters from the cell radiates the 6.834682 GHz microwave field that drives the hyperfine qubit. Every atom in the array sees nearly the same field, so the antenna rotates all of them together with a Rabi frequency of tens of kilohertz. It is a field, not a beam.",
    why: "A global rotation is the cheapest and most uniform single-qubit gate, and it needs no optical alignment. Combined with a locally addressed light shift, it rotates one atom at a time.",
    whatBreaks:
      "A standing wave in the cell and the metal around it makes the field vary by several percent across the array, which appears as a position-dependent rotation error.",
    quantities: [
      { label: "Frequency", value: "6.834682", unit: "GHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Rabi frequency", value: "about 20", unit: "kHz", class: "typical" },
    ],
  },

  "rf-electronics": {
    tagline: "The RF and microwave sources that drive the AODs, AOMs and the qubit.",
    summary:
      "Racks of frequency synthesizers, amplifiers and mixers produce the radio-frequency tones that drive the AODs and AOMs and the microwave field for the qubit. Each tone is phase locked to one clock so they share a reference.",
    why: "Every beam is steered and switched by an RF tone, and the qubit is driven by a microwave tone, so a single reference clock must lock them all.",
    whatBreaks:
      "A clock that drifts moves all frequencies together, and a loose cable adds noise that shows up as a ripple on the beam intensity.",
  },

  "rf-drivers": {
    tagline: "Amplifiers that turn the AWG's tones into the drive of the AODs.",
    summary:
      "The RF drivers take the arbitrary waveform generator's output, a sum of tens of tones near 80 MHz, and amplify it to a few watts for each AOD crystal. Each tone is one tweezer, and its amplitude sets the depth of that tweezer.",
    why: "The AOD crystal needs watts of drive, and an array of 64 tones needs a linear amplifier so that the tones do not mix into extra tweezers.",
    whatBreaks:
      "A nonlinear amplifier produces mixing products that appear as ghost tweezers, and a drive that is too strong heats the crystal and shifts the pointing.",
    engineering:
      "A driver is a linear amplifier of 30 to 40 dB gain with a flat response over 30 MHz and a filter on each output. The AWG supplies the waveforms with a 1 GS/s sample rate and a memory long enough for a rearrangement sweep.",
    quantities: [
      { label: "Output power", value: "1 to 10", unit: "W", class: "typical" },
      { label: "Tone spacing", value: "0.5 to 1", unit: "MHz", class: "typical" },
    ],
  },

  "microwave-source": {
    tagline: "A synthesizer at 6.8347 GHz that sets the qubit rotation.",
    summary:
      "A microwave synthesizer, locked to the clock reference and gated by a fast switch, produces the 6.834682 GHz field for the hyperfine qubit. Its phase sets the rotation axis on the Bloch sphere and the pulse length sets the rotation angle. A pi pulse with a Rabi frequency of 20 kHz takes 25 microseconds.",
    why: "A global rotation is a gate on all qubits at once, and Ramsey and echo sequences use it to measure the coherence of the qubit.",
    whatBreaks:
      "A phase jump between pulses shows up as a Ramsey fringe that is shifted from shot to shot, and a power drift changes the rotation angle.",
    engineering:
      "A synthesizer with low phase noise at 6.8 GHz and an IQ modulator for phase control, then an amplifier of a few watts into the antenna. The FPGA gates the field with a switch of tens of nanoseconds rise time.",
    physics:
      "A resonant drive of Rabi frequency Omega rotates the Bloch vector about an axis in the equatorial plane set by the drive phase, by an angle Omega t. A detuning delta tilts the axis and the rotation rate is sqrt(Omega^2 + delta^2), so the contrast falls to Omega^2 / (Omega^2 + delta^2). With dephasing the vector shrinks, as exp(-t/T2*) for a Ramsey sequence and with a longer time for an echo.",
    mathematics:
      "P(|1>) = (Omega^2 / W^2) sin^2(W t / 2), where W = sqrt(Omega^2 + delta^2) is the generalized Rabi frequency, Omega the Rabi frequency, delta the detuning and t the pulse length.",
    simplifiedModel:
      "The drive is a two-level rotation with a constant Rabi frequency and a quasi-static Gaussian detuning noise. The motion of the atom and the coupling to the neighboring levels are not modeled.",
    quantities: [
      { label: "Frequency", value: "6.834682", unit: "GHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "pi pulse at 20 kHz Rabi frequency", value: "25", unit: "µs", class: "approximate" },
    ],
  },

  "coil-electronics": {
    tagline: "Current drivers for the MOT and bias coils.",
    summary:
      "A rack of low-noise current supplies and fast switches drives the quadrupole and shim coils. The supplies are stable to a part in 1e5 and the switches ramp the MOT gradient in about a millisecond.",
    why: "The field must be switched between stages, from the MOT field to zero and to a bias field, and its noise sets the qubit coherence.",
    whatBreaks:
      "Ripple on a supply shows up as a frequency modulation of the qubit and, at 50 Hz and its harmonics, as a Ramsey phase that follows the mains.",
  },

  "coil-drivers": {
    tagline: "Programmable supplies that set the MOT gradient and the bias field.",
    summary:
      "The coil drivers are bipolar current sources with a stability of a part in 1e5 and a bandwidth of a few kilohertz, plus a MOSFET switch for the quadrupole pair. The FPGA programs the ramps for the compressed MOT and for turning the field off after loading.",
    why: "Every stage after the MOT wants a different field, and the quantization field has to be stable to the milligauss so that the qubit does not dephase.",
    whatBreaks:
      "A slow turn-off of the quadrupole coil leaves a residual gradient that heats the atoms in the molasses stage.",
    quantities: [
      { label: "Current stability", value: "1e-5", class: "typical" },
      { label: "Switch-off time of the MOT coils", value: "about 1", unit: "ms", class: "typical" },
    ],
  },

  "control-system": {
    tagline: "The FPGA and waveform generators that run every shot to the nanosecond.",
    summary:
      "The control system holds the sequencer FPGA and the arbitrary waveform generators in a rack. A shot is a timeline of events, and the system releases each at its time, from the opening of an AOM to the start of a camera exposure.",
    why: "A neutral atom experiment is a long, precisely timed sequence of laser pulses, field ramps and camera exposures, with a decision in the middle for mid-circuit measurement.",
    whatBreaks:
      "A timing slip of a microsecond is invisible in most steps and fatal in the Rydberg pulse, so a drifting clock distribution appears as a gate that loses fidelity between runs.",
    engineering:
      "The racks share a 10 MHz reference. The FPGA drives digital lines to the switches and shutters and talks to the AWG over a fast link, and the control computer compiles circuits to timelines and loads them before each run.",
  },

  "fpga-control": {
    tagline: "A programmable chip that fires every pulse at its time and reads the camera in real time.",
    summary:
      "The FPGA stores the sequence of events for a shot and releases each at its programmed time with nanosecond resolution. It triggers the camera and, after an imaging step, reads the occupancy and chooses the next pulse, which is how mid-circuit measurement feeds into the rest of the circuit.",
    why: "A general-purpose computer cannot time an event to a nanosecond, and a Rydberg pulse needs it. A programmable chip can also act on a measurement within microseconds.",
    whatBreaks:
      "A buffer that runs out in the middle of a shot stops the sequence, and the atoms are lost while it waits, so a long circuit needs the timeline streamed ahead of time.",
    engineering:
      "A modern FPGA with a few hundred digital outputs, a 250 MHz clock and a link to the control computer. The sequence is compiled to a list of timestamps and commands, and the FPGA runs it from block memory.",
    quantities: [
      { label: "Timing resolution", value: "4 to 8", unit: "ns", class: "typical" },
      { label: "Feedback latency", value: "below 10", unit: "µs", class: "architecture-dependent" },
    ],
  },

  awg: {
    tagline: "A waveform generator that outputs the sum of the tones that make and move the tweezers.",
    summary:
      "The AWG outputs the multi-tone waveform for each AOD axis, 1 GS/s with a memory of seconds. A static array is a fixed waveform of tens of tones, and a rearrangement is a stream of waveforms where the frequencies ramp in a minimum-jerk shape. The result is that tweezers slide across the array while the intensity stays constant.",
    why: "The tweezer positions are the RF frequencies, so a computer-generated waveform is the simplest way to place and move any number of atoms in real time.",
    whatBreaks:
      "A sample clock glitch moves all the tweezers for a moment and ejects atoms, and a waveform with a high crest factor clips in the amplifier and creates ghost tweezers.",
    engineering:
      "A 14-bit, 1 GS/s card per axis streaming from the host over PCIe, with phases of the tones optimized to keep the crest factor low.",
    quantities: [
      { label: "Sample rate", value: "1", unit: "GS/s", class: "typical" },
      { label: "Tones per axis", value: "tens", class: "architecture-dependent" },
    ],
  },

  "control-computer": {
    tagline: "Compiles circuits, plans rearrangement and fits the images.",
    summary:
      "The control computer takes a circuit, compiles it into the machine's native gates and a zone-aware schedule, plans the rearrangement from each image with the Hungarian or auction algorithm, calculates the SLM hologram, and loads the timeline onto the FPGA. It also fits the camera images to decide which sites hold atoms.",
    why: "Rearrangement planning has to finish within a few milliseconds of an image, before the atoms are lost, and the schedule has to respect the blockade geometry. That is work for software, not for a fixed sequence.",
    whatBreaks:
      "A slow planner leaves atoms waiting in the trap, and the extra seconds of vacuum loss reduce the success rate. A wrong calibration of the camera-to-tweezer map makes the planner move atoms to the wrong sites.",
    quantities: [
      { label: "Planning time budget", value: "a few", unit: "ms", class: "architecture-dependent" },
    ],
  },

  "optical-table": {
    tagline: "A stiff, damped breadboard that carries the optics and the cell.",
    summary:
      "A honeycomb steel table on pneumatic isolators carries the cell, the beam optics round it and a raised breadboard with the objective's dichroic and the cameras. The lasers are on a second table of their own. The tapped hole grid every 25 mm lets every mount be bolted down, and the stiffness keeps the optics from moving relative to each other at frequencies above a few hertz.",
    why: "A tweezer is a micrometer-scale focus, and a motion of a fraction of a micrometer of the objective relative to the cell moves the trap. The table keeps the relative motion small.",
    whatBreaks:
      "Acoustic and floor vibrations that excite a table resonance appear as noise in the tweezer position and in the Raman beam phase, and appear in the gate fidelity as a slow, unexplained loss.",
    engineering:
      "A 1.5 by 3 meter steel honeycomb table 200 mm thick on four pneumatic legs, in a room with air handling away from the beams, with beam enclosures against air currents.",
  },

  "cable-tray": {
    tagline: "The ladder tray overhead that carries every cable from the racks to the tables.",
    summary:
      "The coil, RF, microwave, camera and network cables leave the racks through their roofs, run along a ladder tray above head height, and drop onto the tables where they are needed. Keeping them overhead keeps the floor clear and stops the cables from touching the tables, which would carry floor vibration past the air legs.",
    why: "Each table floats on air legs to isolate the optics from the floor, and a cable pulled tight between a rack and a table is a mechanical short circuit around that isolation. Routing everything down from above, with slack, keeps the tables floating.",
    whatBreaks:
      "A cable that is pulled taut or rests against a table leg couples vibration into the optics, and the tweezers start to wander against the camera grid. The AOD drive run beside the coil leads can also pick up their switching transients, which appear as flicker in the tweezer depths.",
    quantities: [
      { label: "Tray height", value: "about 2", unit: "m", class: "approximate", note: "Above head height, below the ceiling services." },
    ],
  },

  "vibration-isolation": {
    tagline: "Air-filled legs that stop floor vibrations reaching the optics.",
    summary:
      "The pneumatic isolators under the table filter out floor vibrations above a resonance of about 1 to 2 hertz, so the table is quiet at the frequencies where the tweezer and the Rydberg beams are sensitive. The isolators hold the table level as the load changes.",
    why: "Building vibrations are at 5 to 100 Hz with amplitudes of a micrometer, and the isolators cut them by 20 to 40 decibels.",
    engineering:
      "Each leg is a pneumatic bellows on a steel post with a height valve that levels the table, and a pair of viscous dampers that reduce the resonance peak. The table and its load are tuned so the resonance is near 1 Hz.",
    whatBreaks:
      "A leaking bellows or a missing air supply drops the isolation, and the symptom is vibration at the pump or fan frequencies in the beam pointing.",
    quantities: [
      { label: "Resonance", value: "1 to 2", unit: "Hz", class: "typical" },
      { label: "Isolation above 10 Hz", value: "20 to 40", unit: "dB", class: "typical" },
    ],
  },
};
