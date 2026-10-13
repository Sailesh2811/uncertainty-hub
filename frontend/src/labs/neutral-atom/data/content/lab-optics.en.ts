import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the laser table, the optics that deliver the light and the
 * imaging system that reads the atoms out. Numbers come from
 * `config/defaults.ts`, `data/atoms.ts` and the physics modules; anything
 * beyond those is a typical literature value and is classed accordingly.
 */
export const LAB_OPTICS_CONTENT: Record<string, ContentRecord> = {
  "laser-table": {
    tagline: "The bench where every beam is made, tuned, shaped and sent to the atoms.",
    summary:
      "A neutral atom machine needs about a dozen frequencies, from 420 nm to 1064 nm, each with its own job: cooling, repumping, tweezers, Rydberg excitation and imaging. The laser table holds the sources, the locks that keep them on frequency, the modulators that switch and shift them, and the fibers that carry them to the cell. Near infrared and infrared beams are invisible to the eye; the 3D scene draws them as dashed crimson and orange lines.",
    why: "The atoms only respond to light at exact atomic frequencies, and every step of a computation (load, cool, hold, rearrange, entangle, read out) uses a different beam. Without a table that makes and controls them all the atoms cannot be trapped, moved or measured.",
    whatBreaks:
      "A drifting laser or a misaligned beam shows up first as a falling MOT atom number or a loss of Rydberg fidelity, and the usual repair is a re-lock or a realignment before any experiment can run. The atoms are fine; the light that talks to them is not.",
    engineering:
      "The table is a vibration-isolated breadboard with tapped holes every 25 mm. Lasers are on one side and the cell on a second table, joined by optical fibers, so that the heat and noise of the sources stay away from the cell. Free-space paths on the table carry beams through AOMs and EOMs to fiber couplers. The tweezer and Rydberg beams carry the most power, so they go through large-mode-area photonic-crystal fibers; machines that need more power than a fiber can take put those lasers on the experiment table and send them in free space.",
    quantities: [
      { label: "Wavelengths in the default machine", value: "420 to 1064", unit: "nm", class: "typical", note: "780, 795, 480 and 850 nm for rubidium, plus 420 and 1013 nm in the alternative ladder", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Distinct laser sources", value: "5 to 8", class: "architecture-dependent", note: "Cooling and repump, D1, tweezer, two Rydberg lasers and a reference" },
    ],
  },

  "laser-cooling": {
    tagline: "780 nm deep red light for the MOT, repump, imaging and push-out.",
    summary:
      "The cooling laser is a diode laser at the rubidium D2 line, 780.24 nm, amplified to about a watt by a tapered amplifier and split into the six MOT beams, the imaging beam and the push-out beam. It is tuned a few linewidths below the F=2 to F'=3 transition, whose natural linewidth is 6.07 MHz, and a repump on F=1 to F'=2 returns atoms that fall into the lower hyperfine level. The light is deep red and barely visible at the edge of the eye's range.",
    why: "A room-temperature rubidium atom moves at 240 m/s and a tweezer holds atoms that move below 0.1 m/s, so the atoms have to lose almost all their energy before they can be held. Scattering resonant photons does that, and the same light, when pointed at a camera, lets the machine see single atoms.",
    whatBreaks:
      "If the laser drifts off the line the MOT shrinks and the atom number falls, and a repump failure is visible as a cloud that fades within milliseconds while the cooling light is still on. A badly balanced beam pushes the cloud off the center of the quadrupole field.",
    engineering:
      "A distributed-feedback or external-cavity diode laser is locked by saturated absorption in a rubidium vapor cell, which fixes it to about 1 MHz. A tapered amplifier raises the power to about 1 W, and AOMs set the detuning of each use, shift the beam into the imaging and push-out detunings and switch the light in tens of nanoseconds. A 6.8 GHz fiber EOM can write the repump as a sideband on the same beam, so one laser serves both. Fibers carry the beams to the cell.",
    physics:
      "A moving atom sees the light Doppler shifted by k v, so red-detuned light is closer to resonance when the atom moves toward the beam, and the atom is slowed. Photons are scattered in random directions, so the recoil also heats, and the balance gives a limit of hbar Gamma over 2 kB, 146 microkelvin for rubidium. In a MOT the field gradient shifts the levels by the Zeeman effect, which turns the velocity damping into a position-dependent restoring force. From F=2 circularly polarized light can only excite F'=3, which decays only to F=2, so the atom cycles; off-resonant excitation of F'=2 leaks it to F=1 about once in a thousand scatters, and the repump brings it back.",
    mathematics:
      "T_D = hbar Gamma / (2 kB), where Gamma is the decay rate and hbar and kB are the reduced Planck and Boltzmann constants. Scattering rate R = (Gamma / 2) s / (1 + s + (2 Delta / Gamma)^2) for saturation parameter s and detuning Delta. The MOT force is F = hbar k (Gamma / 2) [s / (1 + s_tot + 4 (Delta - k v - mu B / hbar)^2 / Gamma^2) minus the same with opposite signs].",
    simplifiedModel:
      "The MOT model treats the atom as a closed two-level system with six beams, one axis at a time, and handles the repump only as a leak rate and a return rate.",
    quantities: [
      { label: "Wavelength", value: "780.24", unit: "nm", class: "typical", note: "Deep red, at the edge of visibility", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Natural linewidth", value: "6.07", unit: "MHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Doppler limit for 87Rb", value: "146", unit: "µK", class: "typical", note: "hbar Gamma over 2 kB", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Repump", value: "F=1 to F'=2", class: "typical", note: "6.835 GHz below the cooling light" },
    ],
  },

  "laser-d1": {
    tagline: "795 nm light for gray molasses cooling, Raman rotations and optical pumping.",
    summary:
      "The D1 laser is a diode laser at 794.98 nm on the 5S1/2 to 5P1/2 line, with a 6.8 GHz sideband for the repump. Tuned just above F=2 to F'=2 it cools atoms to about 9 microkelvin by gray molasses, and detuned by tens of GHz it drives Raman transitions between the hyperfine states. The light is near infrared and invisible.",
    why: "A MOT leaves atoms at hundreds of microkelvin, which cannot be loaded into a 1 mK tweezer without large losses. Gray molasses on the D1 line cools below the Doppler limit with little heating, and a Raman pair lets the machine rotate a single qubit that microwaves would rotate together with all the others.",
    whatBreaks:
      "If the detuning drifts the gray molasses turns into heating, and the atoms are warmer after the stage than before it. If the two Raman tones lose their phase relation, rotations lose contrast, which shows up as a Rabi oscillation that decays far faster than the dephasing time.",
    engineering:
      "An external-cavity diode laser is locked to a vapor cell and amplified to 100 mW. A fiber EOM adds the 6.8 GHz repump sideband for gray molasses, and an AOM or a second laser makes the Raman pair. For single-atom rotations the beam passes through an AOD pair that steers it to one atom. Raman beams are typically detuned 10 to 100 GHz from the D1 line to keep scattering below 1e-4 per pulse.",
    quantities: [
      { label: "Wavelength", value: "794.98", unit: "nm", class: "typical", note: "Invisible near infrared", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Gray molasses temperature", value: "about 10", unit: "µK", class: "typical", source: "Rosi et al., Sci. Rep. 8, 1301 (2018)" },
      { label: "Natural linewidth", value: "5.75", unit: "MHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
    ],
  },

  "laser-tweezer": {
    tagline: "850 nm infrared light, power-stabilized, that makes the traps that hold the atoms.",
    summary:
      "The tweezer laser sends watts of infrared light through the SLM or AODs and into the objective. At 850 nm, a 0.9 micrometer waist and 2.7 milliwatts per tweezer, each trap is 1 mK deep, 21 MHz in frequency units, with a radial frequency of 109 kHz. The light is invisible, and its wavelength is a design choice between 800 and 1064 nm.",
    why: "The trap must hold an atom for seconds against the heating and the collisions of the environment, and it must not disturb the qubit. Light far from resonance gives a deep trap with little scattering, and its power fixes the trap depth, the oscillation frequency and the dephasing of the qubit.",
    whatBreaks:
      "Power noise at the oscillation frequency, around 200 kHz, heats the atoms and shortens the lifetime. Slow power drift changes the depth and the qubit light shift, which appears as a Ramsey phase that wanders from shot to shot. A pointing change moves the whole array relative to the imaging.",
    engineering:
      "A Ti:sapphire laser or a high-power diode with a fiber amplifier supplies 5 to 50 W. A fast AOM and photodiode servo, a noise eater, stabilizes the power to a fraction of a percent and removes noise near twice the trap frequency. A 1064 nm laser is used when low scattering matters more than a high power budget, and 813 nm for strontium at the magic wavelength. Total transmission through the SLM or AODs and the objective is about 30 percent.",
    physics:
      "The light shift of the ground state is the sum over the nearby lines of the Rabi frequency squared over the detuning. Red of both D lines the atom is attracted to the intensity peak, and the depth is -(1/2 c epsilon0) alpha I. For a Gaussian beam the potential is U(r, z) = -U0 / (1 + z^2/zR^2) times exp(-2 r^2 / w(z)^2), with radial frequency sqrt(4 U0 / (m w0^2)) and axial frequency sqrt(2 U0 / (m zR^2)). The photon scattering rate scales as 1/detuning squared while the depth scales as 1/detuning, so far detuning is deep and quiet. Between the D1 and D2 lines near 790 nm the light shift changes sign.",
    mathematics:
      "U0 = (3 pi c^2 / 2) sum_j w_j (Gamma_j / omega_j^3) [1/(omega_j - omega) + 1/(omega_j + omega)] I0, where j runs over the lines with weights w_j, Gamma_j is a decay rate and I0 = 2P / (pi w0^2) the peak intensity. omega_r = sqrt(4 U0 / (m w0^2)). Scattering R = sum_j w_j (3 pi c^2 / (2 hbar omega_j^3)) (omega / omega_j)^3 [Gamma_j/(omega_j - omega) + Gamma_j/(omega_j + omega)]^2 I0.",
    simplifiedModel:
      "The light shift is the scalar shift from the two dominant lines, with the counter-rotating terms. The vector and tensor parts, and the weaker lines, are left out.",
    quantities: [
      { label: "Default wavelength", value: "850", unit: "nm", class: "typical", note: "Any value from 800 to 1064 nm is a valid choice", source: "Endres et al., Science 354, 1024 (2016)" },
      { label: "Power for a 1 mK deep tweezer at 0.9 µm waist", value: "2.7", unit: "mW", class: "approximate", note: "Computed from the scalar light shift of the D lines" },
      { label: "Radial and axial frequency", value: "109 and 23", unit: "kHz", class: "approximate", note: "Computed for 1 mK depth and 0.9 µm waist" },
      { label: "Photon scattering rate", value: "about 23", unit: "per s", class: "approximate", note: "At 1 mK depth and 850 nm" },
    ],
  },

  "laser-rydberg-lower": {
    tagline: "780 nm light, detuned 1 GHz, that starts the climb to a Rydberg state.",
    summary:
      "The lower leg of the two-photon Rydberg excitation takes the atom from 5S1/2 toward 5P3/2 with light tuned about 1 GHz away from the real level. Together with the 480 nm laser it reaches the 70S state with an effective Rabi frequency of a few MHz, 4 MHz in the default settings. It is a separate laser from the cooling light because it needs low noise and a different detuning.",
    why: "A single photon cannot reach a Rydberg state from the ground state in rubidium, because the 297 nm that would do it is in the deep ultraviolet. Two photons through the 5P3/2 level can, and the detuning keeps the atom from sitting in that short-lived level.",
    whatBreaks:
      "A small drift of this laser changes the detuning from the intermediate level and the two-photon resonance together, and the AC Stark shift of 2 pi times several MHz moves the resonance, so a gate runs off resonance. Noise on this laser adds directly to the Rydberg phase noise.",
    engineering:
      "A diode laser is locked to the ultrastable cavity through a transfer lock, so its frequency is stable to kilohertz, and a tapered amplifier lifts it to about 1 W. An AOM switches it in nanoseconds and shapes the pulse. It is focused to a waist of 10 to 30 micrometers across the entangling zone so every atom in the zone sees the same Rabi frequency.",
    quantities: [
      { label: "Wavelength", value: "780.24", unit: "nm", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Detuning from 5P3/2", value: "about 1", unit: "GHz", class: "architecture-dependent", note: "Larger detunings cut scattering and need more power" },
      { label: "Lower-leg single-photon Rabi frequency", value: "120", unit: "MHz", class: "approximate", note: "For a 4 MHz effective Rabi frequency, computed in the app" },
    ],
  },

  "laser-rydberg-upper": {
    tagline: "480 nm blue light that completes the climb to a Rydberg state.",
    summary:
      "The upper-leg laser couples 5P3/2 to the nS Rydberg state, with a wavelength near 479.6 nm for n=70. It is frequency-doubled from a 960 nm diode laser, amplified, and locked to an ultrastable cavity. Its power and noise are the hardest requirements of the machine, because the dipole matrix element to a Rydberg state is small and the phase noise of the laser directly dephases the gate.",
    why: "The Rydberg gate runs on an effective Rabi frequency of several MHz, and the coupling to the Rydberg state falls as 1/n*^(3/2), so the upper leg needs high intensity on the atoms and a very narrow line. The detuning from the intermediate level cannot be raised without more power here.",
    whatBreaks:
      "Phase noise in the 100 kHz to 1 MHz band, from the servo bumps of the lock, dephases the gate and shows up as a fidelity that does not improve with more power. A drop in power lowers the Rabi frequency and the gate is no longer a pi pulse, and a pointing drift changes the Rabi frequency across the array.",
    engineering:
      "A 960 nm diode laser and tapered amplifier feed a doubling cavity with a nonlinear crystal to give 1 to 2 W at 480 nm, with power stabilized to about 0.5 percent. It is locked by a Pound-Drever-Hall servo to an ultra-low-expansion cavity, with a linewidth below 1 kHz. The beam is shaped with a top-hat or a large flat Gaussian over the entangling zone, and sent through its own AOM, with counter-propagation relative to the 780 nm beam so that the Doppler shift is small. Alternatives are the 420 plus 1013 nm ladder, and for ytterbium or strontium a single 302 or 317 nm ultraviolet laser.",
    physics:
      "The two-photon excitation g to e to r with single-photon Rabi frequencies Omega1 and Omega2 and detuning Delta from e has an effective Rabi frequency Omega1 Omega2 / (2 Delta), and light shifts of Omega1^2 / (4 Delta) and Omega2^2 / (4 Delta) on the two levels. The atom occupies the intermediate level with probability (Omega1^2 + Omega2^2) / (8 Delta^2) on average and scatters from it at that fraction times its decay rate, 6 MHz. Atoms in motion see a two-photon detuning k_eff v, with k_eff the difference of the wavevectors, 5.0 per micrometer for counter-propagating 780 and 480 nm, 25 kHz rms at 10 microkelvin.",
    mathematics:
      "Omega_eff = Omega1 Omega2 / (2 Delta). R_scatter = Gamma_e (Omega1^2 + Omega2^2) / (8 Delta^2). sigma_Doppler = k_eff sqrt(kB T / m).",
    simplifiedModel:
      "The gate model uses three levels per atom with quasi-static noise, and takes the intermediate level out by adiabatic elimination. Atomic motion during the pulse is not simulated.",
    quantities: [
      { label: "Wavelength for 70S", value: "479.6", unit: "nm", class: "approximate", note: "Computed from the ionization limit and the quantum defect", source: "Li et al., PRA 67, 052502 (2003)" },
      { label: "Effective two-photon Rabi frequency", value: "1 to 10", unit: "MHz", class: "typical", note: "4 MHz in the default gate", source: "Levine et al., PRL 123, 170503 (2019)" },
      { label: "Intermediate-state detuning", value: "about 1", unit: "GHz", class: "architecture-dependent", note: "Several GHz in the highest-fidelity machines" },
      { label: "Laser power needed", value: "hundreds of mW to W", class: "architecture-dependent", note: "At a few GHz detuning" },
    ],
  },

  "laser-controllers": {
    tagline: "One controller per laser, on the shelf over the table: the current, temperature and lock for each head.",
    summary:
      "Each laser head on the table is driven from a controller on the shelf above it. The controller sets the diode current and the temperature, moves the grating with a piezo, and closes the feedback loop that holds the laser on its reference. The heads stay on the table, where the light is, and the electronics stay off it, where their heat and fans cannot move the beams.",
    why: "A diode laser's frequency moves with its current and temperature by many megahertz per milliamp and per millikelvin, so both must be held steady and corrected continuously for the light to stay on the atomic line.",
    whatBreaks:
      "A controller that loses its lock lets its laser drift off resonance. The symptom depends on which laser it was: a cooling laser off resonance and the MOT stops loading, and a Rydberg laser that drifts moves the two-photon resonance, so the gate is no longer a full rotation.",
    engineering:
      "A typical controller supplies a low-noise current of tens to a few hundred milliamps, regulates the diode temperature to about a millikelvin, and drives the grating piezo over tens of volts. The lock signal comes from the wavemeter for coarse tuning or from the ultrastable cavity for the Rydberg lasers, and the controller feeds the error back to the piezo for slow corrections and to the current for fast ones.",
    quantities: [
      { label: "Temperature stability", value: "about 1", unit: "mK", class: "typical" },
      { label: "Diode current", value: "tens to hundreds", unit: "mA", class: "typical" },
    ],
  },

  "ule-cavity": {
    tagline: "A rigid glass cavity that holds a laser frequency steady to a kilohertz.",
    summary:
      "The ultrastable cavity is a spacer of ultra-low-expansion glass between two mirrors, mounted in vacuum and held at its zero-expansion temperature. A Pound-Drever-Hall servo locks the Rydberg lasers to one of its resonances, and the lasers inherit its stability. A cavity of 10 cm length has a free spectral range of 1.5 GHz.",
    why: "A Rydberg gate lasts 0.3 microseconds and the atom's response depends on the laser phase, so noise at a few hundred kHz matters. A free-running diode has a linewidth of order 1 MHz, and a cavity-stabilized one reaches a kilohertz or less, which brings the phase noise error below 1e-4.",
    whatBreaks:
      "A temperature drift of the cavity shifts all locked lasers together and the two-photon resonance moves, which looks like a slow loss of Rydberg excitation. Acoustic noise on the mount adds frequency noise in the kilohertz range.",
    engineering:
      "The spacer sits on four supports at the Airy points inside a vacuum can at 1e-7 mbar, with two temperature-controlled shields. The lock uses a 20 MHz phase modulation from an EOM and a fast photodiode, with a servo bandwidth of a few MHz and a high-bandwidth path to the laser current or an AOM. The zero-expansion temperature is near room temperature and is found by scanning.",
    quantities: [
      { label: "Free spectral range", value: "1.5", unit: "GHz", class: "typical", note: "For a 10 cm spacer" },
      { label: "Locked laser linewidth", value: "below 1", unit: "kHz", class: "typical" },
      { label: "Length drift", value: "below 1 in 1e9", unit: "per K", class: "typical", note: "Near the zero-crossing temperature" },
    ],
  },

  wavemeter: {
    tagline: "Measures every laser's wavelength to a few MHz and keeps them on their lines.",
    summary:
      "A multiplexed wavemeter takes light from several lasers by fiber and reports each wavelength with a resolution of a few MHz. A slow software servo steers each laser to its set frequency, and the cooling, repump and D1 lasers are held to better than a linewidth this way.",
    why: "The atoms have lines about 6 MHz wide and the lasers have thermal drifts of tens of MHz per hour, so they need a reference. A wavemeter gives an absolute reference for many lasers with one instrument.",
    whatBreaks:
      "A wavemeter that drifts moves all the lasers it locks, and the symptom is a steady loss of MOT atoms and imaging signal that a re-lock to the vapor cell corrects. It is recalibrated on a rubidium line every day.",
    quantities: [
      { label: "Absolute accuracy", value: "a few", unit: "MHz", class: "typical", note: "After calibration on an atomic line" },
      { label: "Channels", value: "4 to 8", class: "architecture-dependent" },
    ],
  },

  "aom-bank": {
    tagline: "Crystals that switch, shift and shape beams in tens of nanoseconds.",
    summary:
      "An acousto-optic modulator diffracts a beam from a sound wave in a crystal. The first order is shifted by the RF frequency, and its power follows the RF amplitude, so an AOM is a fast switch and a fine frequency control. The cooling, repump, D1, imaging and Rydberg beams each have at least one.",
    why: "Every step of the sequence needs a beam at a different detuning and power for a different time, and a mechanical shutter takes milliseconds while an AOM takes tens of nanoseconds. It also sets the detuning of each beam from the lock without touching the laser.",
    whatBreaks:
      "An AOM that heats up shifts the beam pointing and changes the fiber coupling, so the power at the atoms falls during a long sequence. Leakage when the AOM is off lets resonant light reach the atoms between pulses.",
    quantities: [
      { label: "Rise time", value: "10 to 100", unit: "ns", class: "typical" },
      { label: "Diffraction efficiency", value: "70 to 90", unit: "percent", class: "typical", note: "Single pass" },
      { label: "RF frequency", value: "80 to 200", unit: "MHz", class: "typical" },
    ],
  },

  "eom-unit": {
    tagline: "Crystals that write sidebands on a laser, such as the 6.8 GHz repump.",
    summary:
      "An electro-optic modulator changes the phase of a beam with an applied voltage, which adds sidebands at the drive frequency. A fiber EOM at 6.8 GHz adds a repump sideband to the cooling light, and a small EOM at 20 MHz makes the sidebands for the Pound-Drever-Hall lock.",
    why: "One laser can then serve two jobs, which saves a laser and an alignment, and a lock that reads the phase of reflected light needs the sidebands.",
    whatBreaks:
      "A drifting bias or polarization at a fiber EOM changes the sideband ratio, so the repump gets weaker and the MOT fades while the carrier is still correct.",
    quantities: [
      { label: "Repump sideband frequency", value: "6.835", unit: "GHz", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Lock modulation", value: "about 20", unit: "MHz", class: "typical" },
    ],
  },

  "fiber-coupling": {
    tagline: "Single-mode fibers that carry clean beams from the laser table to the cell.",
    summary:
      "Optical fibers connect the laser table to the cell table. They clean the spatial mode of each beam, so pointing changes on the table do not move the beam at the atoms, and they remove the need to keep the sources next to the cell. Polarization-maintaining fibers keep the light linearly polarized.",
    why: "A pointing error of a fraction of a milliradian on the laser table becomes a millimeter at the cell, and a fiber converts the pointing noise into a small power change that a servo can remove.",
    whatBreaks:
      "Mechanical or thermal motion of a fiber changes its phase and polarization, and a drifting polarization turns into power fluctuations after the polarizer. Watt-level infrared and blue light are hard on a fiber, so the tweezer and Rydberg beams use large-mode-area fibers, and the largest machines send them in free space instead.",
    quantities: [
      { label: "Fiber transmission with coupling", value: "70 to 90", unit: "percent", class: "typical" },
      { label: "Power handled by a single-mode fiber", value: "up to a few", unit: "W", class: "architecture-dependent", note: "Limited by Brillouin scattering and damage" },
    ],
  },

  "beam-optics": {
    tagline: "Mirrors, dichroics and lenses that steer and combine the beams.",
    summary:
      "Every free-space beam passes through mirrors on kinematic mounts, lenses that set its size, waveplates and polarizers that set its polarization, and dichroic mirrors that combine the tweezer light with the fluorescence on the same objective. Here the dichroic over the objective passes the 850 nm tweezer light straight down and reflects the 780 nm fluorescence sideways to the cameras.",
    why: "The same objective focuses the tweezers and collects the fluorescence, and the two beams are at different wavelengths, so a dichroic separates them. Telescopes make the tweezer beam fill the objective.",
    whatBreaks:
      "A thermally drifting mount moves a beam by micrometers, and a one-micrometer shift of a tweezer relative to the imaging grid appears as an array that no longer lines up with the camera sites.",
    quantities: [
      { label: "Dichroic edge", value: "between 780 and 850", unit: "nm", class: "typical" },
    ],
  },

  "slm-unit": {
    tagline: "A liquid-crystal display for light phase that makes a static grid of tweezers.",
    summary:
      "A spatial light modulator shows a phase pattern that a lens turns into a pattern of spots in the focal plane. A hologram computed by the Gerchberg-Saxton algorithm makes hundreds to thousands of tweezers at once in any geometry: square, triangular, honeycomb, kagome, rings or layers. A 1024 by 1024 device with 12.5 micrometer pixels can hold about 16000 spots.",
    why: "Making each tweezer with its own beam is impossible at scale, and an SLM generates all of them from one beam. It also corrects aberrations of the optics, which keeps every spot diffraction limited.",
    whatBreaks:
      "A pattern that is not uniform leaves some tweezers shallower than others, so atoms in them are lost first and gates in them are slower. The SLM updates in milliseconds, so it cannot move atoms during a sequence, and it loses a few percent of the light to the zero-order spot.",
    engineering:
      "A liquid-crystal-on-silicon panel is illuminated by an expanded beam, and the phase pattern is calculated on the control computer with a weighted Gerchberg-Saxton algorithm, with feedback from camera images of the array to flatten the spot intensities to a few percent. The refresh is tens of milliseconds, so the array is static during a circuit, and a separate AOD tweezer moves atoms.",
    quantities: [
      { label: "Pixels", value: "1024 by 1024", class: "typical" },
      { label: "Spots reachable", value: "about 1e4", class: "approximate", note: "Heuristic from the pixel count and the hologram quality" },
      { label: "Efficiency", value: "60 to 80", unit: "percent", class: "typical" },
    ],
  },

  "aod-unit": {
    tagline: "Crossed deflectors that make a movable grid of tweezers and steer a beam to one atom.",
    summary:
      "A pair of acousto-optic deflectors, one for each axis, sends a beam into a grid of spots set by the RF tones sent to the crystals. The same pair, with swept tones, moves tweezers across the array, and it points a single Raman or Rydberg beam at a chosen atom. The pair resolves about 64 spots on each axis.",
    why: "Rearrangement and shuttling need tweezers that move while the atoms stay in them, at microsecond time scales, and an SLM is too slow. An AOD changes the position of every spot with a change of RF frequency.",
    whatBreaks:
      "The intensity of each spot is the product of the row and column tone powers, so a miscalibrated drive gives atoms that are lost in the shallow spots. The diffraction efficiency also falls away from the center of the band, which the drive has to correct.",
    engineering:
      "Each AOD is a tellurium dioxide crystal with a bandwidth of 30 to 50 MHz around 80 MHz and a time-bandwidth product of about 100, so it resolves about 64 spots with the AWG drive. A tone sum with phases chosen to keep the peak intensity low avoids the nonlinear mixing of the crystal. Sweeping a tone by 1 MHz moves its spot by about a micrometer.",
    quantities: [
      { label: "Resolvable spots per axis", value: "about 64", class: "typical", source: "Endres et al., Science 354, 1024 (2016)" },
      { label: "Tone frequency", value: "70 to 100", unit: "MHz", class: "typical" },
      { label: "Move time per lattice spacing", value: "about 100", unit: "µs", class: "approximate", note: "Minimum-jerk sweep at the default spacing" },
    ],
  },

  "tweezer-objective": {
    tagline: "The lens that focuses the tweezers to under a micrometer and collects the fluorescence.",
    summary:
      "A high-numerical-aperture objective, NA 0.6 by default, sits close to the glass cell. It focuses the tweezer beams to a waist near 0.9 micrometers and collects the photons the atoms scatter, about 10 percent of them into its solid angle, 5 percent after all losses. It has to be diffraction limited over a field of a few hundred micrometers at both 850 nm and 780 nm.",
    why: "A focus below a micrometer is what makes a trap deep for a milliwatt, and the same lens, since it is the closest optic, is the best place to collect light. Using one lens for both keeps the images registered to the traps.",
    whatBreaks:
      "A tilt or a dirty surface adds aberrations that enlarge the focus and cut the trap depth, so some tweezers are shallower and some atoms are lost. Thermal drift of the objective moves the array in the image by a fraction of a micrometer.",
    engineering:
      "A multi-element objective corrected for the thickness of the glass cell window, with a working distance of 10 to 20 mm, mounted on a piezo stage for focus. The cell window is a thin glass face, 1 to 2 mm, with an anti-reflection coating at 780 and 850 nm. A dichroic above it separates the tweezer path from the imaging path.",
    quantities: [
      { label: "Numerical aperture", value: "0.5 to 0.7", class: "typical", source: "Endres et al., Science 354, 1024 (2016)" },
      { label: "Diffraction-limited focus", value: "0.5 to 0.9", unit: "µm", class: "typical" },
      { label: "Light collected into the solid angle", value: "about 10", unit: "percent", class: "approximate", note: "For NA 0.6" },
    ],
  },

  "imaging-system": {
    tagline: "The path that turns scattered photons from single atoms into a picture.",
    summary:
      "The imaging system is the objective, a dichroic that separates the fluorescence from the tweezer light, relay lenses, filters and a camera. The default is an sCMOS camera and an EMCCD is the alternative. A 20 millisecond exposure collects about 300 photons per atom.",
    why: "Every measurement of the machine is a picture, and the loading, the rearrangement, the readout and the loss check all use it.",
    whatBreaks:
      "A leak of tweezer light into the camera washes out the image and raises the background. Stray 780 nm light from the MOT beams does the same, so the cell is dark during imaging.",
    engineering:
      "The path has a bandpass filter at 780 nm, a few relay lenses with unit magnification to place the atoms on the camera pixels, and a shutter that closes during loading. The camera is synchronized to the imaging beam by the FPGA.",
  },

  "imaging-path": {
    tagline: "A dichroic, relay lenses and a filter that carry the fluorescence to the camera.",
    summary:
      "The imaging path takes the light collected by the objective, separates it from the tweezer light with a dichroic mirror, and relays it onto the camera with a magnification of 10 to 50. A narrow bandpass filter at 780 nm removes the stray tweezer and Rydberg light.",
    why: "The tweezer light is a billion times brighter than the fluorescence, so the path has to reject it by 12 orders of magnitude or the images are all background.",
    whatBreaks:
      "A filter that degrades or a dichroic with a small leak shows up as a raised background count and a worse separation of atoms from empty sites.",
    quantities: [
      { label: "Rejection of tweezer light", value: "above 1e12", class: "typical", note: "With dichroic, filter and baffles" },
      { label: "Magnification", value: "10 to 50", class: "architecture-dependent" },
    ],
  },

  "scmos-camera": {
    tagline: "A low-noise camera that reads the whole array in one exposure.",
    summary:
      "An sCMOS camera with a few million pixels reads every site of the array at once. Each atom scatters about 3e5 photons per second and the camera counts about 5 percent of them, 300 photons in 20 milliseconds, against a background of a few. The read noise is about 1.5 electrons. In the default settings the detection fidelity is above 99.9 percent and an atom survives the exposure with 99.3 percent probability.",
    why: "Neutral atom readout is a photograph, so the camera is the readout electronics. A low-noise, large-sensor camera lets one exposure measure thousands of atoms and the result is available to the FPGA in tens of milliseconds.",
    whatBreaks:
      "A raised background or a shorter exposure moves the two photon-count distributions toward each other and the fidelity falls. If the atoms are lost during the exposure the dim ones look empty, which is a loss error and not a wrong state.",
    engineering:
      "The camera is cooled to about minus 20 degrees C, has a quantum efficiency of 80 percent at 780 nm, and reads a region of interest around the array to shorten the readout to a few milliseconds. A threshold on the counts per site gives the occupancy. The FPGA triggers the exposure and the imaging beam together.",
    physics:
      "The counts of an atom are Poisson distributed with mean N_s = R eta t, with R the scattering rate, eta the detection efficiency and t the exposure, and the empty site gives a Poisson background. The sCMOS read noise adds in quadrature. The probability of a misread is the overlap of the two distributions at the threshold, and atoms lost mid-exposure give a count between the two, which the app computes as a mixture over the loss time.",
    mathematics:
      "P(n | mean m) = m^n exp(-m) / n!. Misread probability = (1/2) [P(n > thr | background) + P(n <= thr | signal)]. N_s = R eta t.",
    simplifiedModel:
      "The count distributions are Poisson with a Gaussian read noise, binned to integers. Loss during the exposure is a random event at a constant rate, and the atom is assumed to stay in the cycling state.",
    quantities: [
      { label: "Signal", value: "about 300", unit: "photons", class: "approximate", note: "At 3e5 scattered per second, 5 percent efficiency, 20 ms" },
      { label: "Detection fidelity", value: "above 99.9", unit: "percent", class: "approximate", note: "Computed in the app for the default settings" },
      { label: "Read noise", value: "about 1.5", unit: "e rms", class: "typical" },
    ],
  },

  "emccd-camera": {
    tagline: "A camera that amplifies the signal on the chip, for very faint light.",
    summary:
      "An electron-multiplying CCD multiplies each photoelectron on the chip before it is read out, which makes the read noise negligible. The multiplication adds noise of its own, an excess noise factor of the square root of 2, which doubles the variance of the signal. It wins when the signal is a few photons and loses when the atoms are bright.",
    why: "Imaging with weak light, for example of atoms in a narrow transition or with a low-NA lens, needs a detector that is limited by photon noise alone, which an EMCCD is.",
    whatBreaks:
      "The gain of the multiplier ages and drifts, and a wrong gain calibration moves the threshold for atom detection. EMCCDs are slower and have fewer pixels, so large arrays use sCMOS.",
    engineering:
      "The sensor is cooled to minus 60 degrees C, the gain is set to a few hundred and the exposure is read out through a frame-transfer register, which gives a fast frame rate for a small region.",
    quantities: [
      { label: "Excess noise factor squared", value: "2", class: "typical", source: "Robbins and Hadwen, IEEE Trans. Electron Devices 50, 1227 (2003)" },
      { label: "Effective read noise", value: "below 1", unit: "e", class: "typical" },
    ],
  },
};
