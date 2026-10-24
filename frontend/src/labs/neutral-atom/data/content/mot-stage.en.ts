import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the MOT stage: the cloud, the beams, the coils and the
 * hand-off to the tweezers. Numbers come from `config/defaults.ts` and
 * `physics/mot.ts`.
 */
export const MOT_STAGE_CONTENT: Record<string, ContentRecord> = {
  "mot-cloud": {
    tagline: "About ten million atoms at a few hundred microkelvin, collected from the vapor.",
    summary:
      "The cloud is the fluorescing ball at the center of the six beams. With the default settings it holds about 1e7 rubidium atoms in a ball 0.23 mm in rms radius, at a few hundred microkelvin, and fills in about 2 seconds from a vapor of 1e-9 mbar. Its size, density and temperature respond to the detuning, intensity and field gradient in the panel.",
    why: "A tweezer is only 1 mK deep and 1 micrometer wide, and the atoms start as a gas at 300 K spread through a centimeter-sized cell. The MOT gathers and cools them in one step to a cloud the tweezers can load from.",
    whatBreaks:
      "If the cloud is too hot or too sparse, tweezers load few atoms, and the array begins half empty. If the cloud flickers, the repump or a beam is unstable, and the loading rate varies shot to shot.",
    engineering:
      "The cloud is loaded for a few seconds, compressed for about 20 milliseconds by raising the gradient and the detuning, and then cooled further by gray molasses. The atom number is read from the fluorescence on a photodiode and the temperature is measured by release and recapture or time of flight.",
    physics:
      "Atoms slower than the capture velocity of about 23 m/s are caught, so the loading rate is R = n A v_c^4 / (4 sqrt(pi) u^3) for vapor density n, beam area A and thermal speed u, and the number follows N(t) = R tau (1 - exp(-t / tau)) with a lifetime tau of about 2 seconds set by collisions with the vapor. The temperature is bounded below by the Doppler limit, and the density by radiation trapping at about 1e11 per cubic centimeter, so a large cloud grows as N to the 1/3 power.",
    mathematics:
      "N(t) = N_ss (1 - exp(-t / tau)), N_ss = R tau. T_min = hbar Gamma (1 + s + (2 Delta / Gamma)^2) / (4 kB (2 |Delta| / Gamma)).",
    simplifiedModel:
      "The model is a closed two-level atom with the force of the six beams along each axis in turn, a vapor with a Maxwell-Boltzmann distribution, and a density cap from radiation trapping. It does not include multiple scattering forces or the full hyperfine structure.",
    conceptualNote:
      "The cloud is drawn as a glowing ball so it can be seen. Real atoms are far too small and sparse to see by eye; the glow stands for the fluorescence a camera collects, and the radius is the rms size computed from the model.",
    quantities: [
      { label: "Atoms at saturation", value: "about 1e7", class: "approximate", note: "Default settings, 1e-9 mbar rubidium partial pressure" },
      { label: "Loading time constant", value: "about 2", unit: "s", class: "approximate" },
      { label: "Temperature of the MOT", value: "100 to 500", unit: "µK", class: "typical", source: "Metcalf and van der Straten, Laser Cooling and Trapping (1999)" },
    ],
  },

  "mot-beams": {
    tagline: "Three pairs of counter-propagating 780 nm beams, circularly polarized, tuned below the line.",
    summary:
      "Six beams cross at the center: two horizontal pairs at 45 degrees to the cell's long axis, through its side faces, and one pair tilted 30 degrees off vertical, through the top and bottom faces beside the objective. Each has a radius of about 1 cm and an intensity near 1.5 times the saturation intensity, and is tuned about 2.5 linewidths, 15 MHz, below the F=2 to F'=3 line. Opposite beams have opposite circular polarizations, which is what lets the magnetic field turn the cooling into trapping.",
    why: "One pair of beams cools along one axis, so three pairs cool in all directions, and with the field they trap. The detuning sets the temperature and the capture velocity.",
    whatBreaks:
      "If the power in two opposing beams is unbalanced, the cloud is pushed off the center. A wrong polarization handedness turns the trap into an anti-trap and the cloud disappears.",
    engineering:
      "The light comes from one fiber splitter that feeds six collimators, each expanding its beam to a 1 cm radius behind a quarter-wave plate. The repump rides on the cooling light as a sideband and the D1 light shares the same fibers, so all three leave every collimator. Some machines retroreflect one beam per axis instead, with a mirror and a waveplate on the far side.",
    mathematics:
      "F = hbar k (Gamma / 2) [ s / (1 + s_tot + 4 (Delta - k v - mu' B(x) / hbar)^2 / Gamma^2) - s / (1 + s_tot + 4 (Delta + k v + mu' B(x) / hbar)^2 / Gamma^2) ]",
    quantities: [
      { label: "Detuning", value: "-2.5", unit: "linewidths", class: "typical", note: "About -15 MHz" },
      { label: "Intensity per beam", value: "1.5", unit: "I_sat", class: "typical", note: "I_sat is 1.67 mW/cm^2 for the cycling transition", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Beam radius", value: "about 1", unit: "cm", class: "typical" },
    ],
  },

  "repump-beam": {
    tagline: "Light on F=1 to F'=2 that brings atoms back into the cooling cycle.",
    summary:
      "The repump is a beam, a few milliwatts, tuned to the F=1 to F'=2 transition, 6.835 GHz below the cooling light. Here it is a sideband on the cooling light, so it leaves all six collimators with it. Atoms that leaked from F=2 to F=1 by off-resonant scattering are excited by it and fall back to F=2 half of the time.",
    why: "The cooling light cannot see atoms in F=1, so each time an atom leaks there it stops scattering. Without a repump the cloud goes dark in a few milliseconds.",
    whatBreaks:
      "If the repump is weak or off resonance the cloud fades and the atom number drops, and the temperature rises because fewer atoms are being cooled.",
    engineering:
      "A second laser locked to the repump line or a 6.8 GHz sideband of the cooling laser from a fiber EOM. A power of 1 to 5 mW over the cloud is enough, since the leak rate is about one atom in a thousand scatters.",
    quantities: [
      { label: "Repump transition", value: "F=1 to F'=2", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
      { label: "Leak per scattered photon", value: "about 1e-3", class: "approximate", note: "Computed from the F'=2 off-resonant excitation" },
    ],
  },

  "d1-beams": {
    tagline: "795 nm light, tuned above the line, that cools the cloud to about 10 microkelvin.",
    summary:
      "After loading, the MOT field is switched off and the light is changed to gray molasses on the D1 line. The beams are tuned about 6 linewidths above F=2 to F'=2 and cool the atoms to about 9 microkelvin in this model, a factor of 16 below the Doppler limit. The same beams, with polarization gradient cooling on the D2 line, give 14 microkelvin.",
    why: "A 1 mK tweezer is deep for atoms at 10 microkelvin and shallow for atoms at 500. Sub-Doppler cooling raises the fraction of atoms that are captured and lowers the heating when they are loaded.",
    whatBreaks:
      "A stray magnetic field above a few milligauss destroys the dark states and the cooling fails, and a wrong detuning heats the atoms instead.",
    engineering:
      "The beams use the six MOT paths, with a 795 nm laser and a 6.8 GHz sideband for the repump. The sequence ramps the detuning and the intensity down over about 10 milliseconds. The coils are nulled to a milligauss by the shims.",
    physics:
      "Light tuned above F=2 to F'=2 couples atoms in a bright state at a rate that grows with the light shift, and pumps them into a dark superposition otherwise. Moving atoms are pumped back to the bright state where the potential is high, climb out, and lose energy. The temperature scales as hbar Omega^2 / (kB |Delta|) with a coefficient smaller than for polarization gradients, which gives 9 microkelvin for the default settings.",
    mathematics:
      "kB T = c hbar Omega^2 / |Delta|, with Omega^2 = Gamma^2 s_tot / 2 and c = 1/8 for lin-perp-lin polarization gradient cooling and 1/16 for gray molasses in this model.",
    simplifiedModel:
      "The sub-Doppler temperature uses one scaling law with fixed coefficients and a floor of ten recoil temperatures. The cooling rate is the optical pumping rate.",
    quantities: [
      { label: "Gray molasses temperature", value: "about 9", unit: "µK", class: "approximate", note: "Computed in the app for the default settings", source: "Rosi et al., Sci. Rep. 8, 1301 (2018)" },
      { label: "Polarization gradient temperature", value: "about 14", unit: "µK", class: "approximate", source: "Dalibard and Cohen-Tannoudji, JOSA B 6, 2023 (1989)" },
    ],
  },

  "anti-helmholtz-coils": {
    tagline: "Two coils with opposite currents that make a field that grows linearly from zero.",
    summary:
      "Two circular coils on a common axis carry opposite currents, so the field cancels at the midpoint and grows in every direction, 12 G/cm along the axis and half that across. The Zeeman shift this causes is what turns the cooling light into a trap. The coils are water-cooled and switched off in about a millisecond after loading.",
    why: "The beams alone cool but do not confine. A position-dependent shift of the atomic levels makes the beam that points to the center the one closest to resonance, which pushes atoms back.",
    whatBreaks:
      "If the gradient is too low the capture region shrinks and the number falls, and if the coils are slow to switch off the eddy currents in nearby metal leave a field that shifts the molasses.",
    engineering:
      "A pair of coils of 40 turns of 4 mm hollow copper with water in the tube, 10 cm in radius and 10 cm apart, at about 20 A, around the cell, with a fast IGBT switch and a freewheeling circuit to damp the turn-off.",
    physics:
      "On the axis the field is B = b z, where b is the axial gradient, and across the axis it is b/2 times the distance, because the field has no divergence. The cycling transition shifts by 1.4 MHz per gauss, so a 12 G/cm gradient shifts the line by 17 MHz per cm, about 3 linewidths per millimeter. That makes the force restoring, F = -beta (v + (mu' b / hbar k) x).",
    simplifiedModel:
      "The Zeeman shift is taken as g_eff = 1 for the cycling transition and linear in the field. Fields from the shim coils and the Earth are not included.",
    quantities: [
      { label: "Axial gradient", value: "12", unit: "G/cm", class: "typical", note: "10 to 20 G/cm is the usual range" },
      { label: "Zeeman shift of the cycling transition", value: "1.4", unit: "MHz/G", class: "typical", source: "Steck, Rubidium 87 D Line Data (2019)" },
    ],
  },

  "shim-coils": {
    tagline: "Three pairs of coils that null the stray field and set the bias field.",
    summary:
      "The shim coils are three pairs of rectangular coils on the coil cage, one per axis, that cancel the Earth's field and any residual from the electronics to under a milligauss, and during the later stages set a bias field of a few gauss along a chosen axis. The bias defines the direction of the atomic spins.",
    why: "Sub-Doppler cooling needs the stray field below a few milligauss, and the qubit needs a stable, uniform field of a few gauss along one axis.",
    whatBreaks:
      "A drifting stray field warms the molasses and a noisy bias current dephases the Zeeman-sensitive states. A field gradient across the array makes the qubit frequency depend on the atom's position.",
    engineering:
      "Three pairs of coils on a cage, driven by low-noise current supplies with a stability of 1e-5, programmed by the FPGA. The compensation is found by scanning the cooling temperature against each coil current.",
    quantities: [
      { label: "Bias field", value: "about 3", unit: "G", class: "typical" },
      { label: "Residual field after compensation", value: "below 1", unit: "mG", class: "typical" },
    ],
  },

  "quadrupole-field": {
    tagline: "The magnetic field lines: zero at the center and growing outward.",
    summary:
      "The field of an anti-Helmholtz pair is zero at the center and grows linearly, with field lines running out along the axis and in across it. It is a field, not a beam, and in the scene it is drawn as lines whose color is the field strength.",
    why: "The field and its linear growth are what make the restoring force of the MOT, and its zero at the center is where the cloud forms.",
    whatBreaks:
      "A stray field moves the zero off the center of the beams and the cloud moves with it.",
    engineering:
      "The field lines are computed from the coil geometry and drawn in the scene so the zero point and the gradient can be seen.",
    quantities: [
      { label: "Gradient across the axis", value: "6", unit: "G/cm", class: "typical", note: "Half the axial value" },
    ],
  },

  "vapor-flux": {
    tagline: "Rubidium vapor entering from the dispenser that the MOT captures from.",
    summary:
      "While the dispenser runs, rubidium atoms stream through the cell at room-temperature speeds of a few hundred meters per second, at a pressure near 1e-9 mbar. Only the slowest ones, below 23 m/s in the default MOT, are captured: roughly one atom in a thousand of those passing through the beams.",
    why: "The vapor is the source of every atom in the machine, and its pressure sets the loading rate and, through collisions, the lifetime of the cloud.",
    whatBreaks:
      "Too little vapor makes the loading slow, and too much shortens the cloud lifetime and leaves a background that continues to disturb the tweezers.",
    engineering:
      "The dispenser pulses for a few seconds before loading. The vapor pressure is monitored by the absorption of a weak probe beam. A 2D MOT or Zeeman slower replaces the vapor in machines that need a better vacuum.",
    quantities: [
      { label: "Thermal speed of rubidium at 300 K", value: "240", unit: "m/s", class: "approximate", note: "The most probable speed" },
      { label: "Capture velocity", value: "about 23", unit: "m/s", class: "approximate", note: "Default settings, computed from the force law" },
    ],
  },

  "tweezer-focus": {
    tagline: "The point at the center of the cloud where the tweezer light is focused.",
    summary:
      "The tweezer beams are focused to a waist of under a micrometer in the middle of the cloud. When the cooling light shines on the cloud, atoms that fall into a focus are trapped by its dipole force, and light-assisted collisions remove them in pairs, so each tweezer ends with one atom or none. Descending enters the array.",
    why: "The cloud is a reservoir. The tweezer is where one atom at a time is picked from it and held for the computation.",
    whatBreaks:
      "If the tweezer is not at the cloud center, or the cloud is too hot, the loading probability falls and the array starts with fewer atoms than expected.",
    engineering:
      "The objective is focused on the cloud by a piezo stage, the tweezers are on during the molasses, and the loading time is about 100 milliseconds. A final blue-detuned step can raise the filling above one half.",
    physics:
      "The trap depth is U0 = alpha I0 / (2 c epsilon0), and the atoms with total energy below U0 inside the focus volume are captured. Two atoms in one focus collide in the presence of the light and leave with the energy released, so the number of atoms in a site is the parity of the number that arrived. For a Poisson mean mu the fill is (1 - exp(-2 mu)) / 2.",
    quantities: [
      { label: "Loading time", value: "about 100", unit: "ms", class: "typical" },
      { label: "Fill probability", value: "50 to 60", unit: "percent", class: "typical", note: "0.5 is the limit of collisional blockade", source: "Schlosser et al., Nature 411, 1024 (2001)" },
    ],
  },
};
