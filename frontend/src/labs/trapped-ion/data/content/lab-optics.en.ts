import type { ContentRecord } from "../schema";

/**
 * Explanations for the laser table and the imaging system: the lasers, the
 * modulators that shape them, the fiber and addressing optics that deliver
 * them, and the detectors that read the ion out. Numbers come from
 * `data/species.ts`, `data/lasers.ts` and `config/defaults.ts`; anything
 * beyond those is a typical literature value and is classed accordingly.
 */
export const LAB_OPTICS_CONTENT: Record<string, ContentRecord> = {
  "laser-table": {
    tagline: "The bench where every beam is made, tuned, shaped and sent to the trap.",
    summary:
      "A trapped-ion machine needs several colors of light, from 355 nm ultraviolet to 935 nm infrared, each with its own job. The laser table holds the sources, the locks that keep them on frequency, the modulators that switch and shift them, and the fibers that carry them to the chamber. Ultraviolet and infrared beams are invisible to the eye; the 3D scene draws them in stylized colors.",
    why: "The ion only responds to light at exact atomic frequencies, and each step of a computation (load, cool, prepare, gate, read out) uses a different beam. Without a table that makes and controls them all, the ion cannot be loaded, cooled or manipulated.",
    whatBreaks:
      "A drifting laser or a misaligned beam shows up first as a loss of fluorescence or a falling gate fidelity, and the usual repair is a re-lock or a realignment before any experiment can run. The ion itself is fine; the light that talks to it is not.",
    quantities: [
      { label: "Wavelengths in the default machine", value: "355 to 935", unit: "nm", class: "typical", note: "369.5, 398.9, 355, 935 and sidebands for 171Yb+", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Number of distinct laser sources", value: "4 to 5", class: "architecture-dependent", note: "Cooling, repump, photoionization, Raman; a 729 nm laser only in the calcium variant" },
    ],
  },

  "laser-cooling": {
    tagline: "369.5 nm ultraviolet light that cools the ion and makes it fluoresce for readout.",
    summary:
      "The cooling laser is a 739 nm diode laser frequency-doubled to 369.5 nm, tuned slightly below the 2S1/2 to 2P1/2 line of 171Yb+, whose natural linewidth is 19.6 MHz. Tuned a little red of resonance, it slows the ion's motion by Doppler cooling, and tuned on resonance the same light is the detection beam. The light is ultraviolet and invisible; the scene draws it in a stylized violet.",
    why: "A freshly loaded ion is hot, with a temperature near 1000 K, and a hot ion cannot be held still enough for gates. Doppler cooling brings it to a few hundred microkelvin, and the same fluorescence is how the machine reads the qubit.",
    whatBreaks:
      "If the laser drifts off the line, fluorescence falls, the ion heats and the chain can melt or the ion can be lost. If the sidebands go missing, the ion is pumped into the F=0 level and goes dark even though the laser is on, which looks exactly like a dead ion until the sideband drive is checked.",
    engineering:
      "A 739 nm external-cavity diode laser feeds a resonant doubling cavity with a nonlinear crystal, giving milliwatts to tens of milliwatts of 369.5 nm light. Fiber EOMs on the 739 nm light write sidebands at 2.1 GHz and 14.7 GHz that the doubling stage carries into the ultraviolet. The 2.1 GHz sideband bridges to the F'=1 level for optical pumping, and the 14.7 GHz sideband returns population from F=0 during cooling. Frequency is held by the wavemeter lock, to within a fraction of the 19.6 MHz linewidth. Acousto-optic modulators then switch the beam in tens of nanoseconds, and a UV-rated fiber delivers it to the chamber.",
    physics:
      "A moving ion sees a laser frequency shifted by the Doppler effect. With the laser tuned below resonance, an ion moving toward the beam sees it shifted up toward resonance and scatters more, and each scattered photon removes momentum. The ion emits photons in random directions, so the recoil heating partly cancels the cooling, and the balance sets a floor: T_D = hbar Gamma / (2 kB), where Gamma is the decay rate and the optimum detuning is Gamma / 2 below resonance. For Yb+ with Gamma = 2 pi x 19.6 MHz this is about 470 µK, which at a 2.5 MHz radial trap frequency is a mean phonon number of a few, not zero. Two further requirements follow from the level structure: from F=1 the light only reaches F'=0, which decays only back to F=1, so the ion cycles and scatters millions of photons a second, and about one decay in 200 leaks to the 2D3/2 level, where the 935 nm laser must catch it.",
    mathematics:
      "T_D = hbar Gamma / (2 kB), where hbar is the reduced Planck constant, Gamma is the decay rate of the excited state in radians per second, and kB is the Boltzmann constant. Scattering rate R = (Gamma / 2) s / (1 + s + (2 Delta / Gamma)^2), where s is the saturation parameter (laser intensity over the saturation intensity) and Delta is the detuning.",
    simplifiedModel:
      "The Doppler cooling model is a three-level S, P, D system with the hyperfine structure collapsed, assuming the sidebands that keep the F=0 level coupled are present.",
    quantities: [
      { label: "Wavelength", value: "369.5", unit: "nm", class: "typical", note: "Invisible ultraviolet", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Natural linewidth of the S to P transition", value: "19.6", unit: "MHz", class: "typical", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Doppler limit for 171Yb+", value: "470", unit: "µK", class: "typical", note: "hbar Gamma / 2 kB at the optimum detuning", source: "Wineland and Itano, PRA 20, 1521 (1979)" },
      { label: "EOM sidebands", value: "2.1 and 14.7", unit: "GHz", class: "typical", note: "Pumping into F=0 and F=0 repump during cooling" },
    ],
  },

  "laser-repump": {
    tagline: "A 935 nm infrared laser that returns the ion from a dark level.",
    summary:
      "About one in 200 times the ion is excited by the cooling light, it decays into the long-lived 2D3/2 level instead of back to the ground state, where the cooling light cannot reach it. The 935 nm laser lifts the ion out of that level to a short-lived state that decays to 2S1/2, so cooling and detection continue. The light is infrared and invisible; the scene draws it in a stylized crimson.",
    why: "The ion scatters millions of photons a second, so a one in 200 leak empties the cycling transition within about a millisecond. The D3/2 level lives 52.7 ms by itself, far too long to wait for.",
    whatBreaks:
      "Without 935 nm light the ion fluoresces briefly and then goes dark within milliseconds, and the count rate falls to the background level. If only one hyperfine level of the D state is addressed, fluorescence is dimmer and blinks, because part of the population is parked in the other level.",
    engineering:
      "A diode laser at 935.2 nm, often an external-cavity diode laser, provides a few milliwatts. An EOM adds a 3.07 GHz sideband so that both hyperfine levels of the D state are repumped by a single laser. The frequency is held by a wavemeter lock to a few MHz and the power is not critical, as long as the repump rate stays well above the leak rate. The beam is combined with the cooling beam into the same fiber or sent through its own.",
    physics:
      "The 2P1/2 level decays to 2S1/2 with a probability of 0.995 and to 2D3/2 with 0.005. From 2D3/2 the 935 nm light drives a transition to the short-lived 3[3/2]1/2 level (about 37 ns), which decays to 2S1/2. Population in D3/2 obeys a rate equation, d(rho_D)/dt = Gamma b rho_P - R rho_D, where R is the repump rate. Steady-state fluorescence stays at its full value only when R is much larger than the leak rate Gamma b rho_P.",
    quantities: [
      { label: "Wavelength", value: "935.2", unit: "nm", class: "typical", note: "Invisible infrared", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Leak probability per excitation to D3/2", value: "0.005", class: "typical", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "EOM sideband", value: "3.07", unit: "GHz", class: "typical", note: "Covers both hyperfine levels" },
      { label: "Lifetime of D3/2", value: "52.7", unit: "ms", class: "typical", source: "Safronova and Safronova, PRA 83, 012503 (2011)" },
    ],
  },

  "laser-photoionization": {
    tagline: "Violet and ultraviolet lasers that strip an electron from a neutral atom in two steps.",
    summary:
      "To load a trap, a small oven releases neutral ytterbium atoms, and two photons ionize them. A 398.9 nm photon takes the atom from 1S0 to 1P1, and a second photon at 369.5 nm or shorter lifts the electron over the ionization threshold. The 369.5 nm light is invisible ultraviolet.",
    why: "Neutral atoms ignore the trap's electric fields. Photoionization makes the ion inside the trap, only where the lasers cross the atom beam, and it is isotope selective, which a hot electron beam is not.",
    whatBreaks:
      "If the 398.9 nm laser is off frequency by more than the isotope spacing, either no atoms ionize or the wrong isotope loads, and the trap stays empty or holds an ion without hyperfine structure. A hot oven with weak ionization is slow and coats the trap electrodes with ytterbium, which raises stray fields.",
    engineering:
      "The 398.9 nm source is an external-cavity diode laser locked to a neutral ytterbium vapor reference, using a hollow-cathode lamp or a spectroscopy cell. The second photon comes from the cooling laser, sent along the loading path, or from a separate 369.5 nm or shorter UV diode. The beams cross the atom beam at a right angle to reduce the Doppler shift, so the line is narrower and isotope selection works. Beams are on only during loading, and are usually switched by a shutter or AOM.",
    physics:
      "The first photon excites a resonant dipole transition in neutral ytterbium, and the second photon only needs enough energy to carry the excited electron past the ionization threshold, which lies at about 394 nm for atoms in 1P1. Because the first step is resonant, the line is narrow, and the isotope shifts between 171Yb and 174Yb, of order hundreds of MHz to GHz, let the laser pick one isotope. Atoms in the oven beam move at a few hundred meters per second, and a perpendicular crossing keeps the Doppler broadening small.",
    quantities: [
      { label: "First-step wavelength", value: "398.9", unit: "nm", class: "typical", note: "Violet, 1S0 to 1P1 in neutral Yb", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Second-step wavelength", value: "369.5 or shorter", unit: "nm", class: "typical", note: "Invisible ultraviolet" },
      { label: "Ionization threshold from 1P1", value: "about 394", unit: "nm", class: "approximate" },
    ],
  },

  "laser-raman": {
    tagline: "A pulsed 355 nm ultraviolet laser whose two beams drive qubit gates and entangle ions.",
    summary:
      "A mode-locked, frequency-tripled Nd:YVO4 laser at 355 nm emits picosecond pulses at about 76 MHz repetition rate. Two beams crossed at 90 degrees interfere, and their frequency difference matches the 12.6428 GHz hyperfine gap, so together they drive the qubit through a virtual level with almost no real excitation. The light is ultraviolet and invisible; the scene draws it in a stylized violet.",
    why: "The microwave field that flips the qubit has no momentum kick and cannot address one ion in a chain. Two optical beams carry a difference wavevector, which couples the qubit to the ion's motion and makes two-qubit gates possible.",
    whatBreaks:
      "Power drift changes the Rabi frequency, which shows as a miscalibrated gate angle, and beam pointing drift moves the beam off the ion. Phase noise between the two beams, from the optical path or from the AOMs, shows up directly as dephasing, and UV damage to optics and fibers slowly reduces the available power.",
    engineering:
      "The source is a mode-locked Nd:YVO4 laser at 1064 nm that is tripled to 355 nm, giving a few watts of ultraviolet with pulses of about ten picoseconds at a 76 MHz repetition rate. The pulse train is a comb of frequency lines spaced by the repetition rate, so the 12.6428 GHz beat is reached by pairing two comb teeth and adding a tens-of-MHz offset with AOMs. The beam is split, and each arm passes an AOM, then goes through the AOD and addressing optics to the ion. A cheaper alternative is two continuous-wave lasers at a fixed detuning, but they need a very low-noise optical phase lock.",
    physics:
      "Each beam is detuned by about 33 THz from the 369.5 nm line (the default in this machine), too far to excite the ion, but the pair drives a two-photon transition between F=0 and F=1 with an effective Rabi frequency Omega_eff = Omega1 Omega2 / (2 Delta), where Delta is the detuning from the excited state. The momentum kick is the difference of the two wavevectors. Two beams at 90 degrees give a kick of sqrt(2) times 2 pi over the wavelength, aligned along the trap axis, which sets the Lamb-Dicke parameter eta = k_eff sqrt(hbar / (2 m omega)). For Yb+ at an axial frequency of 0.5 MHz this is of order 0.2, large enough to couple to motion and small enough to remain in the Lamb-Dicke regime for cold ions. The wide detuning keeps spontaneous emission at a level that adds only a small error per gate.",
    mathematics:
      "Omega_eff = Omega1 Omega2 / (2 Delta), where Omega1 and Omega2 are the single-beam Rabi frequencies and Delta is the detuning from the excited level. eta = k_eff sqrt(hbar / (2 m omega)), where k_eff = sqrt(2) times 2 pi / 355 nm is the effective wavevector, m is the ion mass and omega is the motional frequency.",
    quantities: [
      { label: "Wavelength", value: "355", unit: "nm", class: "typical", note: "Invisible ultraviolet", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Repetition rate", value: "76", unit: "MHz", class: "typical", note: "Mode-locked Nd:YVO4" },
      { label: "Detuning from the excited state", value: "33", unit: "THz", class: "typical", note: "Configured default" },
      { label: "Beam crossing angle", value: "90", unit: "degrees", class: "typical", note: "Effective wavevector sqrt(2) k along the axis" },
      { label: "Frequency difference", value: "12.6428", unit: "GHz", class: "typical", note: "Matches the F=0 to F=1 hyperfine gap" },
    ],
  },

  "laser-optical-qubit": {
    tagline: "A 729 nm laser with sub-hertz linewidth for the calcium optical qubit.",
    summary:
      "In 40Ca+ the qubit is the optical transition from S1/2 to D5/2, which has a natural linewidth of 0.14 Hz and a 1.17 s excited-state lifetime. The 729 nm laser drives it directly, so one beam does single-qubit rotations, sideband cooling and entangling gates. This beam is a calcium-variant part: the default 171Yb+ machine does not use it. The 729 nm light is deep red, at the edge of what the eye can see, and it is dim and hard to see in practice.",
    why: "A direct optical qubit needs one laser and no second beam, but only if the laser is narrower than the transition. Without sub-hertz stability the laser, not the ion, limits the coherence.",
    whatBreaks:
      "When the cavity lock slips, the laser frequency wanders by kHz, rotations lose contrast, and Ramsey fringes wash out quickly. Slow drift of the reference cavity moves the line center, so the qubit frequency must be recalibrated against the atom regularly.",
    engineering:
      "A diode laser or a Ti:sapphire laser is locked to a high-finesse reference cavity made of ultra-low expansion glass, held in vacuum and temperature stabilized, with a Pound-Drever-Hall lock that gives sub-hertz linewidth. The cavity drifts slowly, often by a fraction of a hertz per second, and the drift is corrected against the atom itself with a spectroscopy sequence. Light is delivered through a fiber with active noise cancellation to remove the phase noise the fiber adds. An AOM sets the frequency and pulse shape, and the optical power needed is small, around milliwatts.",
    physics:
      "The S1/2 to D5/2 line is an electric quadrupole transition, forbidden for dipole radiation, which is why the excited state lives for more than a second and the line is narrow. The Lamb-Dicke parameter is eta = k x0, with k = 2 pi / 729 nm and x0 the spread of the ground-state motion, and it is small enough that the laser can be tuned to the motional sidebands at plus or minus the trap frequency. Since the line is narrower than the trap frequency, the sidebands are resolved, which allows sideband cooling to near the motional ground state. The transition is field sensitive to first order, a few MHz per gauss, so magnetic shielding is needed.",
    quantities: [
      { label: "Wavelength", value: "729.147", unit: "nm", class: "typical", note: "Deep red, at the edge of visibility", source: "Roos, PhD thesis, Innsbruck (2000)" },
      { label: "Excited-state lifetime", value: "1.17", unit: "s", class: "typical", source: "Safronova and Safronova, PRA 83, 012503 (2011)" },
      { label: "Natural linewidth", value: "0.14", unit: "Hz", class: "typical" },
      { label: "Laser linewidth after cavity lock", value: "below 1", unit: "Hz", class: "typical", source: "Hempel, PhD thesis, Innsbruck (2014)" },
    ],
  },

  "laser-controllers": {
    tagline: "One controller per laser, on the shelf over the table: the current, temperature and lock for each head.",
    summary:
      "Each laser head on the table is driven from a controller on the shelf above it. The controller sets the diode current and the temperature, moves the grating with a piezo, and closes the feedback loop that holds the laser on its reference. The heads stay on the table, where the light is, and the electronics stay off it, where their heat and fans cannot move the beams.",
    why: "A diode laser's frequency moves with its current and temperature by many megahertz per milliamp and per millikelvin, so both must be held steady and corrected continuously for the light to stay on the atomic line.",
    whatBreaks:
      "A controller that loses its lock lets its laser drift off resonance. The symptom depends on which laser it was: a cooling laser off resonance lets the ions heat and melt the crystal, and a repump that drifts lets the ions go dark within milliseconds.",
    engineering:
      "A typical controller supplies a low-noise current of tens to a few hundred milliamps, regulates the diode temperature to about a millikelvin, and drives the grating piezo over tens of volts. The lock signal comes from the wavemeter for coarse tuning or from a reference cavity for the narrow lines, and the controller feeds the error back to the piezo for slow corrections and to the current for fast ones. Keeping the controllers on a shelf, connected by cables, keeps their fans and heat off the optical table.",
    quantities: [
      { label: "Temperature stability", value: "about 1", unit: "mK", class: "typical" },
      { label: "Diode current", value: "tens to hundreds", unit: "mA", class: "typical" },
    ],
  },

  "laser-lock": {
    tagline: "Wavemeters and cavity locks that hold each laser to its atomic line.",
    summary:
      "Laser frequencies drift by tens of MHz an hour on their own, much more than the 19.6 MHz width of the cooling line. A wavemeter reads each laser's wavelength and feeds a correction back to its control electronics, holding most lasers to within a few MHz. For narrow lines, the laser is locked to an optical cavity with a Pound-Drever-Hall (PDH) scheme, reaching hertz-level stability.",
    why: "Atomic transitions are fixed, so every laser must be pinned to its frequency to better than the linewidth of the transition it drives. Without a lock, the machine would need to be retuned by hand every few minutes.",
    whatBreaks:
      "A failed lock lets the laser walk away from resonance, and fluorescence falls over seconds to minutes with no change in the ion. An aging wavemeter calibration shifts every locked laser by the same offset, so everything seems to work except detection counts, which drop together.",
    engineering:
      "A wavemeter is a Fizeau or Michelson interferometer that measures wavelength to about 10 MHz absolute accuracy after calibration against a stabilized reference, with a resolution of a few MHz. A multi-channel switch lets one wavemeter serve many lasers in turn, usually refreshed once a second or so, and software feeds back to each laser's piezo or current. Narrow lasers get a faster, higher-performance lock: a PDH loop against an ultra-stable cavity for 729 nm and other optical-qubit lasers, and a saturated absorption cell or hollow-cathode lamp for the 398.9 nm photoionization laser. Cavity-based locks reach hertz-level linewidths but drift slowly, and need careful temperature stabilization, so they also need to be corrected against the atom.",
    physics:
      "A PDH lock phase-modulates the light, reflects it off a cavity, and mixes the reflected signal with the modulation. The result is an error signal that is zero on resonance and changes sign on either side, with a sharp slope set by the cavity linewidth. Feeding it back to the laser frequency with a servo makes the laser follow the cavity, whose length is stable to a tiny fraction of a wavelength. The residual frequency noise is set by the cavity's own length stability, thermal noise in the mirror coatings and the servo's gain. For a wavemeter, no cavity is involved: the interference pattern shifts by a known amount with wavelength, so the precision is limited by detector noise and thermal drift of the instrument.",
    quantities: [
      { label: "Cooling and repump laser stability", value: "1 to 5", unit: "MHz", class: "typical", note: "Wavemeter lock" },
      { label: "Optical-qubit laser stability", value: "below 1", unit: "Hz", class: "typical", note: "Cavity PDH lock, calcium variant", source: "Hempel, PhD thesis, Innsbruck (2014)" },
      { label: "Wavemeter absolute accuracy", value: "about 10", unit: "MHz", class: "approximate", note: "After calibration; resolution is finer" },
    ],
  },

  "aom-bank": {
    tagline: "Acousto-optic modulators that shift, switch and shape each beam in tens of nanoseconds.",
    summary:
      "An AOM uses a sound wave in a crystal to diffract a laser beam, shifting its frequency by the sound frequency, typically 80 to 250 MHz. Turning the sound on or off switches the beam in tens of nanoseconds, and changing the sound amplitude sets the beam power. Banks of AOMs sit in the cooling, Raman and optical-qubit beam paths.",
    why: "A gate is a pulse a few microseconds long with a precise amplitude, frequency and phase, and no laser can be turned on and off that quickly on its own. The AOM turns a continuous beam into the pulses the control system asks for, and sets the frequency offset between two Raman beams.",
    whatBreaks:
      "Heating of the crystal at high RF power makes the beam pointing drift and the diffraction efficiency fall, which shows up as pulse area drifting over minutes. An AOM that leaks light while off, at a level of 1e-3 or worse, lets stray beams light up the ion between pulses and cause errors.",
    engineering:
      "The crystal is chosen for the wavelength: tellurium dioxide at visible and near-infrared wavelengths, fused silica or crystalline quartz in the ultraviolet where TeO2 absorbs. A driver sends RF from a direct digital synthesizer or an arbitrary waveform generator, set by the FPGA, to a transducer on the crystal. Typical diffraction efficiency in the first order is 50 to 90 percent, and the extinction ratio can reach 1e-4 or 1e-5 with two AOMs in series. Rise time is set by how long the sound takes to cross the beam, which is the beam diameter divided by the sound speed, about 20 to 100 ns for a focused beam. The trade is that a tighter focus gives faster switching but a lower power limit.",
    physics:
      "A sound wave is a traveling grating of refractive-index variation in the crystal. A photon scatters off it and absorbs a phonon, so the diffracted beam gains the sound frequency, and the deflection angle is about wavelength times sound frequency divided by sound velocity. The diffracted amplitude follows the RF amplitude, so changing the RF amplitude as a function of time shapes the optical pulse. The beam can only respond as quickly as the sound wave replaces the old one in the beam path, which is why focusing the beam into the crystal gives the fastest edges.",
    quantities: [
      { label: "Drive frequency", value: "80 to 250", unit: "MHz", class: "typical" },
      { label: "Switching time", value: "20 to 100", unit: "ns", class: "typical", note: "Set by beam diameter over sound speed" },
      { label: "First-order diffraction efficiency", value: "50 to 90", unit: "percent", class: "architecture-dependent" },
    ],
  },

  "eom-unit": {
    tagline: "Electro-optic modulators that add GHz sidebands to the cooling and repump lasers.",
    summary:
      "An EOM applies an RF signal to a crystal whose refractive index changes with the field, which phase-modulates the light that passes through it. That puts sidebands on the laser at multiples of the drive frequency, so one laser carries several frequencies at once. The default machine uses 2.1 GHz and 14.7 GHz sidebands on the 369.5 nm light and a 3.07 GHz sideband on the 935 nm light, both beams invisible to the eye.",
    why: "The 171Yb+ ion has hyperfine structure that needs more than one frequency to cool, prepare and repump. A sideband is much cheaper and more stable than adding a separate laser for each one.",
    whatBreaks:
      "If the drive frequency or amplitude drifts, the sideband moves off the transition or weakens. A weak 14.7 GHz sideband lets the ion fall into the F=0 level during cooling and fluorescence fades, and a missing 2.1 GHz sideband stops state preparation, which shows as a state-preparation error visible in dark counts.",
    engineering:
      "Fiber-coupled or waveguide EOMs of lithium niobate work in the near infrared at 739 nm and 935 nm, so the 369.5 nm sidebands are written on the 739 nm light before frequency doubling. Free-space resonant EOMs are the alternative, at a fixed frequency with high efficiency. The RF comes from a microwave source or synthesizer, amplified to a fraction of a watt. The fraction of power in the sidebands is set by the modulation depth, and for a modulation index of about 1 each first sideband carries roughly 20 percent of the light. Lithium niobate suffers photorefractive damage at high power in the visible, which is another reason to modulate in the infrared.",
    physics:
      "The crystal's refractive index changes linearly with the applied electric field (the Pockels effect), so light passing through gets a phase shift proportional to the RF voltage: phi(t) = beta sin(Omega t). A phase-modulated field is a sum of components at the carrier plus or minus n times Omega, with amplitudes given by Bessel functions J_n(beta). The sideband at 2.1 GHz is resonant with the F=1 to F'=1 transition, and the one at 14.7 GHz (12.6428 plus 2.105 GHz) is resonant with F=0 to F'=1. Because the effect is phase modulation, the total power is unchanged, and it is only redistributed.",
    mathematics:
      "E(t) = E0 exp(i omega t + i beta sin(Omega t)) = E0 sum over n of J_n(beta) exp(i (omega + n Omega) t), where omega is the optical angular frequency, Omega is the RF angular frequency, beta is the modulation index and J_n is the Bessel function of order n.",
    quantities: [
      { label: "Sidebands on the 369.5 nm light", value: "2.1 and 14.7", unit: "GHz", class: "typical", note: "Pumping into F=0 and repumping F=0", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Sideband on the 935 nm light", value: "3.07", unit: "GHz", class: "typical", note: "Covers both hyperfine levels" },
      { label: "Power per first sideband at modulation index 1", value: "about 20", unit: "percent", class: "approximate", note: "J1(1) squared is about 0.19" },
    ],
  },

  "aod-unit": {
    tagline: "Acousto-optic deflectors that steer a beam onto each ion in turn, or several at once.",
    summary:
      "An AOD works like an AOM, but the RF frequency is varied over tens of MHz and the beam angle changes with it. Applying one RF tone moves the beam to one ion, and applying several tones at the same time splits the beam into several steered spots, one per ion. In this machine, the AOD takes the Raman beam and points it at the chosen ions of the chain.",
    why: "A chain of ions sits in a line a few micrometers apart, and the two-qubit gate needs a Raman beam on exactly the two ions chosen. Without a fast steering element, a mechanical mirror would be thousands of times too slow to change targets between gates.",
    whatBreaks:
      "If the tones' relative power or phase drifts, one ion gets more light than the other and the gate angle is wrong. Excess RF heating moves the beam a fraction of the ion spacing, which shows as growing crosstalk onto neighbors, and a failed driver channel leaves one ion permanently dark to the gate.",
    engineering:
      "The deflector is a TeO2 or fused-silica crystal with a long transducer, driven by an arbitrary waveform generator that outputs one or several tones around 100 to 200 MHz. The beam is then imaged onto the chain by the addressing optics, so the change of angle at the AOD becomes a change of position at the ions. The scan range is tens of MHz of RF bandwidth, giving tens of resolvable spots, enough for chains of tens of ions. Multi-tone drive splits the optical power among ions and introduces intermodulation products, so the power per tone is balanced and the tones are chosen not to create a ghost spot at another ion's position.",
    physics:
      "The deflection angle of an AOD is about theta = lambda f / v, where lambda is the optical wavelength, f the RF frequency and v the sound speed. A small change in f therefore gives a proportional change in angle, and a lens turns that angle into a displacement at the ion, x = F delta_theta where F is the focal length. The number of resolvable spots is the bandwidth times the time for sound to cross the beam. Each tone also shifts the optical frequency of its deflected beam by its RF frequency, so every addressed ion receives a slightly different optical frequency, which has to be accounted for in the gate phases.",
    quantities: [
      { label: "RF scan bandwidth", value: "tens", unit: "MHz", class: "typical" },
      { label: "Ion spacing in the default chain", value: "about 5", unit: "µm", class: "approximate", note: "For 171Yb+ at 0.5 MHz axial frequency" },
      { label: "Resolvable spots", value: "tens", class: "architecture-dependent" },
    ],
  },

  "addressing-optics": {
    tagline: "Lenses that focus each Raman beam to a spot about 2 µm across on a single ion.",
    summary:
      "A set of lenses and mirrors takes the deflected beams from the AOD and images them onto the ions through a window of the vacuum chamber. The 355 nm light is ultraviolet and invisible. The default beam waist is 1.8 µm, smaller than the roughly 5 µm spacing between neighboring ions. This is what lets a gate act on two chosen ions and leave the others alone.",
    why: "Neighbors a few micrometers away must see almost none of the beam, or every gate would also rotate the wrong qubits. Tight, clean focus is what makes single-ion addressing in a chain possible.",
    whatBreaks:
      "Beam pointing drift, from a warming mount or an air current, moves the spot off the ion and the gate amplitude falls. Aberrations that spread light into a halo show up as crosstalk errors on neighboring ions, and they get worse as the chain gets longer.",
    engineering:
      "A waist of 1.8 µm at 355 nm needs a numerical aperture of only about 0.06, so the diffraction limit is easy to meet. In practice the limit is aberration across the field of view, and to keep it small, designs often use a larger aperture than the waist strictly needs. The optics must be corrected for ultraviolet wavelengths, so fused silica and calcium fluoride are used, and a vibration-damped mount with a feedback mirror holds the pointing. Window material and coatings in the vacuum chamber must also withstand UV, since slow degradation of coatings shows up as power loss.",
    physics:
      "A Gaussian beam focused to a waist w0 has intensity that falls as exp(-2 r^2 / w0^2) with distance r from the axis, so at one ion spacing the ideal intensity is very small. Real beams have tails from aberrations and diffraction at apertures, and those tails, not the Gaussian core, set the crosstalk. The waist is limited by the numerical aperture, w0 is about lambda / (pi NA), so tighter focus needs a larger lens and more careful correction. A smaller waist also raises the intensity gradient across the ion, so pointing errors turn into larger amplitude errors.",
    quantities: [
      { label: "Beam waist (default)", value: "1.8", unit: "µm", class: "typical", note: "Configured default for the Raman beam" },
      { label: "Ion spacing", value: "about 5", unit: "µm", class: "approximate", note: "For 171Yb+ at 0.5 MHz axial frequency" },
      { label: "Tolerable pointing error", value: "a fraction of the waist", class: "illustrative" },
    ],
  },

  "fiber-coupling": {
    tagline: "Single-mode fibers that clean up each beam and carry it to the chamber.",
    summary:
      "Each laser beam is focused into a single-mode optical fiber on the laser table and emerges from the other end at the chamber, with a clean, round Gaussian profile. The fiber means that moving a laser or a mirror upstream does not change where the beam arrives downstream. Beams of different colors can also share one fiber.",
    why: "The ion needs a beam with a clean mode, an exact direction and stable power. A fiber enforces the mode and decouples the table's alignment from the alignment at the trap, so laser work can be done without touching the chamber.",
    whatBreaks:
      "Ultraviolet fibers slowly darken, called solarization, so transmission falls over weeks of use and power at the ion drops. Mechanical stress or temperature changes on the fiber rotate the polarization and add phase noise, which shows up as intensity or phase noise at the ion.",
    engineering:
      "Single-mode fibers with polarization-maintaining cores work well at 740 nm and 935 nm and are mostly standard. At 355 nm and 369.5 nm (both invisible ultraviolet), solid-core fibers solarize under high UV power and need low power, hydrogen loading, or regular movement of the fiber tip to a fresh spot, and some labs prefer to send the UV beam in free space or to use hollow-core fibers. Fiber collimators at both ends must be mechanically stable, and a short, strain-relieved path with a single connector is best. Coupling efficiency of 50 to 80 percent is typical.",
    quantities: [
      { label: "Typical coupling efficiency", value: "50 to 80", unit: "percent", class: "approximate" },
      { label: "Fiber type for UV", value: "solid core or hollow core", class: "architecture-dependent", note: "Solarization limits UV power in solid-core fiber" },
    ],
  },

  "imaging-system": {
    tagline: "The lenses and detectors that turn the ion's scattered light into a measurement.",
    summary:
      "The imaging system collects the 369.5 nm fluorescence (invisible ultraviolet) scattered by the ions through a high-NA objective and sends it to a photomultiplier tube array and an EMCCD camera. The bright state scatters millions of photons per second and the dark state scatters almost none, which makes the qubit readable in a few hundred microseconds.",
    why: "The qubit is a single atom and cannot be measured directly. The only way to read it is to count the photons that it scatters, and that needs an efficient lens and a sensitive detector.",
    whatBreaks:
      "A drop in collection efficiency, from dust on the window or a defocused objective, lowers the bright count rate and widens the overlap with the dark state, so readout errors grow. The ions still work; the machine just misreads them.",
    quantities: [
      { label: "Detection window", value: "300", unit: "µs", class: "typical", note: "Configured default" },
      { label: "Bright count rate", value: "80", unit: "kcounts per second", class: "typical", note: "Configured default" },
    ],
  },

  "imaging-objective": {
    tagline: "A high-NA lens that collects a few percent of the ion's light and focuses it.",
    summary:
      "An ion scatters light in all directions, a full 4 pi steradians, and the objective captures a cone of it. With a numerical aperture of 0.4 to 0.6 that is about 4 to 10 percent of the emitted photons before losses. The collected light is imaged onto the PMT array and the EMCCD camera. The 369.5 nm fluorescence is ultraviolet and invisible; the scene draws it in a stylized color.",
    why: "The more photons collected per unit of time, the faster and more reliably the qubit can be read. With the ion scattering at most tens of millions of photons per second, collection efficiency is the main thing that sets the detection time.",
    whatBreaks:
      "Dirt or coating damage on the lens surfaces cuts the count rate, and a focus drift of a few micrometers blurs neighboring ions together, so that one ion's counts leak into its neighbor's. This shows up as a rise in readout errors on the edge ions first.",
    engineering:
      "The objective sits outside the vacuum window, or in some designs inside the vacuum, at a working distance of 10 to 25 mm, designed for 369.5 nm with a fused silica and calcium fluoride lens set. A larger NA collects more light but needs a shorter working distance and a bigger window, which competes with the room needed for laser beams and the trap. The image is relayed to the camera and PMT, and the magnification is set so that neighboring ions, a few micrometers apart, land on separate detector pixels or channels. The objective is aligned with a translation stage, and a dichroic or beam splitter separates detection light from other beams.",
    physics:
      "The fraction of light collected by a lens of numerical aperture NA, in vacuum, is f = (1 - cos(theta)) / 2 with sin(theta) = NA. The resolution is set by diffraction: two ions are resolved if they are farther apart than about 0.61 lambda / NA, which for 369.5 nm and NA 0.5 is about 450 nm and is much smaller than the few-micrometer ion spacing. Losses from window coatings, lens transmission and detector quantum efficiency reduce the final detected rate to well below the geometric fraction.",
    mathematics:
      "Collected fraction f = (1 - cos(theta)) / 2, where sin(theta) = NA is the numerical aperture of the objective. Resolution d = 0.61 lambda / NA, where lambda is the wavelength of the light.",
    quantities: [
      { label: "Numerical aperture", value: "0.4 to 0.6", class: "typical" },
      { label: "Geometric collection fraction", value: "4 to 10", unit: "percent", class: "approximate", note: "Before transmission and detector losses" },
      { label: "Diffraction-limited resolution at 369.5 nm, NA 0.5", value: "about 450", unit: "nm", class: "approximate" },
    ],
  },

  "pmt-array": {
    tagline: "Photomultiplier tubes that count single photons from each ion, one channel per ion.",
    summary:
      "A photomultiplier tube turns each arriving photon into a pulse of about a million electrons that a discriminator can count. A multi-channel PMT assigns one channel to each ion in the chain, so a single detection window reads many qubits at once. A bright ion gives about 80 kcounts per second in the default machine, which is 24 photons in a 300 µs window, and a dark ion gives about 400 counts per second, or 0.12 photons.",
    why: "Qubit readout compares two photon counts that are only a few to a few tens of photons apart. A detector with no readout noise, fast response and almost no dark counts makes that comparison clean and fast.",
    whatBreaks:
      "A rising dark count rate, from a warm tube or stray light, makes the dark state look brighter, so dark ions are misread as bright. A gain drop or a failing channel shows up as a bright state that no longer clears the threshold, and as a sudden increase in errors on one ion position only.",
    engineering:
      "Multi-anode PMTs have 16 or 32 channels in a line, matched to the ion spacing at the image plane, with a bialkali photocathode that gives a quantum efficiency of about 20 to 30 percent at 370 nm. Each output goes to a discriminator, then to a counter in the FPGA, which compares the count in a window to a threshold. Dark count rates are tens to hundreds per second per channel, and crosstalk between neighboring channels of about 1 percent or less is typical.",
    physics:
      "Photons arrive at random times, so the number counted in a window of length t follows a Poisson distribution with mean mu = R t, where R is the detected rate. The bright and dark states have different means, and the two distributions overlap a little. Choosing a threshold between them gives a misread probability for each state, and that gets smaller when the window is longer or the collection is more efficient. An additional error comes from the ion changing state during the window: off-resonant excitation can pump a dark ion into the bright state, and a bright ion can fall into the dark state, which gives a tail in each distribution. The PMT adds almost no noise beyond the Poisson statistics of the photons themselves, unlike a camera.",
    mathematics:
      "P(n) = mu^n exp(-mu) / n!, where n is the number of counts, mu = R t is the mean, R is the detection rate in counts per second and t is the window length. A shot is read as bright when n is greater than a threshold chosen to minimize the average misread probability.",
    simplifiedModel:
      "PMT counts are Poisson distributed, and a state change during the window is modeled as a random jump at a fixed rate; the camera case uses a Gaussian approximation with excess noise factor squared of 2.",
    quantities: [
      { label: "Bright count rate", value: "80", unit: "kcounts per second", class: "typical", note: "Configured default, one bright ion" },
      { label: "Dark count rate", value: "400", unit: "counts per second", class: "typical", note: "Configured default, includes scatter" },
      { label: "Detection window", value: "300", unit: "µs", class: "typical", note: "Configured default" },
      { label: "PMT quantum efficiency at 370 nm", value: "20 to 30", unit: "percent", class: "approximate" },
    ],
  },

  "emccd-camera": {
    tagline: "A camera that images the whole chain, used to see and align ions and for slower readout.",
    summary:
      "An electron-multiplying CCD (EMCCD) camera records an image of the ion chain, so the operator can see how many ions are trapped, where they are and whether one is missing. Its on-chip gain multiplies each photoelectron before the read-out noise is added, so single photons can be seen. The multiplication adds noise, an excess noise factor of about sqrt(2), which is equivalent to throwing away half the photons.",
    why: "The PMT array counts photons but does not show where they came from. A camera gives the picture: loading, alignment, focus and a check of the number and order of ions in the chain.",
    whatBreaks:
      "A warm sensor, or a gain set badly, floods the image with noise or loses single-photon sensitivity, and the chain appears dim or blurred. Because a frame takes milliseconds to read out, using the camera for fast detection instead of the PMT slows every shot.",
    engineering:
      "The sensor is a back-illuminated frame-transfer CCD with a quantum efficiency of 50 to 90 percent in the visible, less in the ultraviolet unless it has a UV coating. It is cooled to about minus 60 to minus 80 degrees Celsius to cut dark current. Electron multiplication gains of 100 to 1000 are used, and the read-out noise of a few electrons, before the gain, becomes much smaller than one photoelectron after it. A region of interest around the chain increases the frame rate to hundreds or thousands of frames per second. In some machines an intensified or sCMOS camera does the same job.",
    physics:
      "In an EMCCD, each photoelectron passes through a series of gain stages that multiply it by a random factor, and the variance of that multiplication adds to the shot noise. The effect is an excess noise factor F^2 = 2 for high gain, so signal to noise ratio is that of a detector with half the quantum efficiency. The benefit is that the read-out noise, which is a fixed number of electrons, is divided by the gain. When the signal is more than about a photoelectron per pixel, the multiplication noise is the larger penalty, and the PMT is better.",
    mathematics:
      "Variance of the output = F^2 x mean + read-out noise squared, where F^2 = 2 is the excess noise factor squared and the mean is in photoelectrons after the gain is divided out. In the default machine, the read-out noise is 0.2 photoelectron equivalent counts.",
    simplifiedModel:
      "The EMCCD output is treated as a Gaussian with variance F^2 times the mean plus the read noise squared, binned to integers.",
    quantities: [
      { label: "Excess noise factor", value: "sqrt(2)", class: "typical", note: "Fixed at high multiplication gain", source: "Robbins and Hadwen, IEEE Trans. Electron Devices 50, 1227 (2003)" },
      { label: "Read noise in the default model", value: "0.2", unit: "photoelectron counts rms", class: "illustrative", note: "Configured default after gain" },
      { label: "Sensor temperature", value: "minus 60 to minus 80", unit: "degrees C", class: "typical" },
    ],
  },
};
