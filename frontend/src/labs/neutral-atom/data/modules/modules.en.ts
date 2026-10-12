import type { LearningModule } from "@lab-na/data/modules/types";

/**
 * The curriculum: sixteen reading modules, in order. Modules are the reading
 * surface; the component cards are the reference surface. Numbers follow
 * `config/defaults.ts` and the models described in `src/physics/*.ts`, so what
 * is written here matches what the live panels compute.
 */
export const MODULES: LearningModule[] = [
  {
    id: "m01-the-machine",
    number: "01",
    title: "The Machine, From Lab to Atom",
    summary:
      "A neutral atom computer is a glass cell, a handful of lasers and a lot of timing electronics, built around hundreds of atoms held by light a few micrometers apart. This module walks inward from the lab to one atom and says what each layer is for.",
    anchor: "atom-computer",
    alsoSee: ["glass-cell", "laser-table", "rf-electronics", "control-system"],
    sections: [
      {
        heading: "Where the qubits live",
        level: "concept",
        body: "The qubits are single rubidium-87 atoms held in the foci of tightly focused laser beams, called optical tweezers, inside an ultra-high-vacuum glass cell. In the default settings the tweezers are 4 micrometers apart, and a 5 by 5 block holds 25 atoms in a patch 16 micrometers across, far smaller than the cell. The atoms are not fabricated: every rubidium atom is identical to every other, which is the main reason this platform scales. Everything else in the lab exists to cool the atoms, place them, steer light onto them and count the photons they emit.",
      },
      {
        heading: "Five layers, from the room inward",
        level: "engineering",
        body: "The outermost layer is the lab: an optical table on vibration isolation, a laser table and racks of control electronics. Inside it sits the glass cell, held near 1e-11 mbar by an ion pump and a getter, with an alkali dispenser that supplies the rubidium. In the cell a magneto-optical trap collects a cloud of cold atoms from the vapor. A high-numerical-aperture objective focuses the tweezer light into an array, and the same objective collects the fluorescence. Each atom has internal levels that carry the qubit, and a laser pair lifts them to a Rydberg state for gates.",
      },
      {
        heading: "One experiment, in order",
        level: "concept",
        body: "A run starts with a few seconds of loading in the MOT, then a cooling stage to about 10 microkelvin. Atoms load into the tweezers, each site ending with one atom about half the time. A camera image finds them, the AODs rearrange them into a defect-free block, and optical pumping prepares the qubit state. Gates are pulses: a microwave or Raman rotation takes tens of microseconds, and a Rydberg CZ gate takes about 0.3 microseconds. At the end the camera images the array for about 20 milliseconds and the result is a pattern of occupied and empty sites. The sequence repeats hundreds of times, because each run returns one random outcome and the answer is a distribution.",
      },
      {
        heading: "The frequency hierarchy that sets the scale",
        level: "physics",
        body: "The machine works because its rates are widely separated. The optical frequency is 385 THz, the qubit splitting is 6.8 GHz, the Rydberg Rabi frequency is a few MHz, the tweezer trap frequency is about 100 kHz and the qubit coherence is milliseconds to seconds. A 0.3 microsecond gate is thirty tweezer oscillations long, so the atom is effectively still, and a 6 millisecond dephasing time allows tens of thousands of gates. The length scale that matters is the blockade radius, R_b equal to (C6 over hbar Omega) to the 1/6, which for rubidium 70S at 4 MHz is 7.7 micrometers: atoms closer than this share one excitation, atoms farther do not.",
      },
    ],
  },
  {
    id: "m02-atom-species",
    number: "02",
    title: "Choosing an Atom",
    summary:
      "Rubidium, caesium, ytterbium and strontium are all used. This module compares them by the two things that matter most: how the qubit is stored and how the atom is cooled.",
    anchor: "atom-model",
    alsoSee: ["qubit-states", "cooling-transition", "rydberg-transition"],
    sections: [
      {
        heading: "Alkali atoms: one electron, hyperfine qubit",
        level: "concept",
        body: "Rubidium and caesium have one outer electron, and the two hyperfine levels of the ground state, 6.834682 GHz apart in rubidium and 9.192631770 GHz in caesium, form the qubit. The mF=0 states are nearly insensitive to magnetic field. Cooling uses the D2 line at 780 nm or 852 nm with a width of about 6 MHz, a Doppler limit of 146 microkelvin for rubidium, and a repump laser that returns atoms that fall into the other hyperfine level. All the lasers are diodes, which is why most early machines were alkali.",
      },
      {
        heading: "Alkaline-earth-like atoms: two electrons, narrow lines",
        level: "engineering",
        body: "Strontium and ytterbium have two outer electrons and a ground state with no electron spin. They have a broad blue transition for fast imaging and a very narrow intercombination line, 7.5 kHz at 689 nm in strontium and 182 kHz at 556 nm in ytterbium, whose Doppler limit is below a microkelvin. The long-lived 3P0 state gives an optical clock qubit. Ytterbium-171 has a nuclear spin of one half, so its ground state also holds a nuclear spin qubit that is nearly immune to light and fields.",
      },
      {
        heading: "Rydberg access and erasure",
        level: "physics",
        body: "Alkali atoms reach Rydberg states with two photons (780 and 480 nm for rubidium), which needs an intermediate level and its detuning. Strontium and ytterbium reach them with one ultraviolet photon from 3P0, near 317 nm and 302 nm, which avoids intermediate-state scattering. They also allow erasure conversion: a Rydberg decay leaves the atom in a state that fluorescence can tell apart from the qubit, so about half of the errors become known errors.",
      },
    ],
    caveat: "Cesium, ytterbium and strontium are shown as level diagrams and tweezer numbers. The MOT, loading and gate panels run for all four species, but the machine drawn in 3D is the rubidium one.",
  },
  {
    id: "m03-vacuum",
    number: "03",
    title: "Vacuum and the Glass Cell",
    summary:
      "Atoms are held by a trap about a thousand times shallower than room temperature, so any gas molecule that hits one can knock it out. This module explains why the cell is at 1e-11 mbar and what the pumps do.",
    anchor: "cell-body",
    alsoSee: ["ion-pump", "getter-pump", "alkali-dispenser", "cryogenic-cell"],
    sections: [
      {
        heading: "Why pressure sets the lifetime",
        level: "concept",
        body: "A 1 mK tweezer is deep for an atom at 10 microkelvin and shallow for a room-temperature molecule. A collision transfers energy to the atom, and if it exceeds the depth the atom leaves. At 1e-11 mbar a trapped atom survives about 50 seconds, and the lifetime is proportional to 1 over pressure. The collision energy loss scales as the trap depth to the power 2/5, so deeper traps help only slowly.",
      },
      {
        heading: "The cell and its pumps",
        level: "engineering",
        body: "The science cell is fused silica with anti-reflection coatings, 10 to 50 millimeters across, so that a high-numerical-aperture objective can sit within a centimeter of the atoms. A small metal stem connects it to an ion pump and a non-evaporable getter, and to a rubidium dispenser, a bakeout heater and an ion gauge. A baked cell reaches 1e-11 mbar. The rubidium vapor is only needed during loading, so the dispenser is pulsed, and the pressure returns to its base value within seconds.",
      },
      {
        heading: "Alternative loading paths",
        level: "engineering",
        body: "A dispenser inside the cell is the simplest source. A 2D MOT in an upstream chamber with a high vapor pressure sends a slow, cold beam of atoms through a small hole into the main cell, which loads faster at a lower background. Strontium and ytterbium, which are solid at room temperature, are heated in an oven and slowed by a Zeeman slower. All three appear in the 3D scene as variants you can switch.",
      },
      {
        heading: "The cryogenic variant",
        level: "physics",
        body: "A cell cooled to 4 K pumps almost everything on the walls, reaching 1e-13 mbar or below, and cuts the blackbody radiation that shortens the Rydberg lifetime. In this model the lifetime of an atom in a 1 mK tweezer becomes about ten minutes, and the n=70 Rydberg lifetime lengthens from 130 to 330 microseconds. The cost is a cold shield with an aperture for the objective and a cryocooler, and the vibration it brings.",
      },
    ],
    caveat: "The lifetime model scales as pressure and depth to the minus 2/5 and is anchored to a typical 50 s lifetime at 1e-11 mbar. Real lifetimes depend on the gas species and the exact potential.",
  },
  {
    id: "m04-lasers-and-colours",
    number: "04",
    title: "Lasers and Colors",
    summary:
      "A neutral atom machine needs a dozen frequencies, from 420 nm to 1064 nm, with very different requirements. This module lists them and says how each is made and held.",
    anchor: "laser-table",
    alsoSee: ["laser-cooling", "laser-d1", "laser-tweezer", "ule-cavity"],
    sections: [
      {
        heading: "The colors, by job",
        level: "concept",
        body: "Cooling, repump, imaging and push-out all use the 780 nm D2 line, drawn here in deep red. The D1 line at 795 nm does gray molasses and Raman gates, and the tweezer light is infrared between 800 and 1064 nm. The Rydberg excitation uses 780 nm and 480 nm light, or 420 and 1013 nm in the alternative ladder. Near infrared and infrared light is invisible, and the 3D scene draws it in stylized crimson dashes. Microwaves at 6.8 GHz are not light at all and are drawn as ribbons.",
      },
      {
        heading: "Frequency control",
        level: "engineering",
        body: "The cooling and repump lasers need to be within a MHz of the 6 MHz line and are locked to a vapor cell or a wavemeter. The Rydberg lasers are different: the 480 nm laser has to be narrow enough that its phase noise does not dephase a 4 MHz Rabi oscillation, so it is locked to an ultrastable cavity with a Pound-Drever-Hall servo and has a linewidth of order kilohertz. AOMs switch and shift beams in tens of nanoseconds, EOMs write sidebands, and fibers carry the light to the cell and clean its mode.",
      },
      {
        heading: "Power budget",
        level: "engineering",
        body: "A tweezer of 1 mK at 850 nm needs 2.7 milliwatts at the atom, so an array of 1000 atoms at a total efficiency of 30 percent needs about 9 W. The 480 nm Rydberg beam needs hundreds of milliwatts to watts focused on the array. Both are amplified by tapered or fiber amplifiers, and power stabilization to a fraction of a percent keeps the trap depth and the Rabi frequency fixed.",
      },
    ],
  },
  {
    id: "m05-mot",
    number: "05",
    title: "Trapping a Cloud in a MOT",
    summary:
      "Every atom in the array started as vapor in a MOT. This module shows how the forces from light and a magnetic field collect atoms from a room-temperature gas.",
    anchor: "mot-cloud",
    alsoSee: ["mot-beams", "anti-helmholtz-coils", "repump-beam", "vapor-flux"],
    sections: [
      {
        heading: "Cooling and trapping with the same light",
        level: "concept",
        body: "Six laser beams, tuned below the 780 nm line, cross at the center. An atom moving toward a beam sees it shifted up in frequency toward resonance and scatters more, so it is slowed from every direction. The coils add a magnetic field that is zero at the center and grows outward, and the Zeeman shift makes the beam pushing back toward the center the one closest to resonance, so atoms are also pushed to the center.",
      },
      {
        heading: "The numbers in the default MOT",
        level: "engineering",
        body: "Detuning of 2.5 linewidths, 1.5 saturation intensities per beam, a 12 G/cm gradient and beams 1 cm in radius capture atoms slower than 23 m/s, a loading rate of 6e6 atoms per second at 1e-9 mbar of rubidium vapor. Collisions with the vapor and the background limit the lifetime to about 2 seconds, so the cloud saturates near 1e7 atoms, 0.23 mm in rms radius, at a temperature near 500 microkelvin.",
      },
      {
        heading: "Rate equation for loading",
        level: "physics",
        body: "The atom number follows dN/dt equals R minus N over tau, so N(t) equals N_ss times (1 minus e to the minus t over tau), with N_ss equal to R tau. The loading rate R is the flux of vapor atoms slower than the capture velocity through the beam area, n A v_c to the 4th over 4 sqrt(pi) u cubed for v_c much smaller than the thermal speed u. The temperature is set by the balance of Doppler friction and recoil heating, and is lowest near a detuning of half a linewidth with low intensity, at 146 microkelvin.",
      },
      {
        heading: "Why a repump",
        level: "engineering",
        body: "The cooling light is 267 MHz from the F'=2 level, which it excites about once in a thousand scatters. F'=2 can decay to the F=1 level that the cooling light cannot see. A second laser on F=1 to F'=2 returns the atoms. It is often a sideband of the cooling laser.",
      },
    ],
    caveat: "The model is one-dimensional per axis with a closed two-level atom. Real MOTs have rescattering that limits the density to about 1e11 per cubic centimeter, which the model includes as a cap, and hotter, larger clouds than the model predicts at high intensity.",
  },
  {
    id: "m06-sub-doppler",
    number: "06",
    title: "Colder Than the Doppler Limit",
    summary:
      "A MOT cloud at hundreds of microkelvin cannot be loaded into a 1 mK tweezer efficiently. Sub-Doppler stages reach about 10 microkelvin, and Raman sideband cooling in the tweezer goes lower.",
    anchor: "d1-beams",
    alsoSee: ["mot-beams", "laser-d1", "tweezer-foci"],
    sections: [
      {
        heading: "From compressed MOT to molasses",
        level: "concept",
        body: "After loading, the gradient and detuning are raised for a few milliseconds to compress the cloud, then the coils are turned off and the light is tuned further from resonance. Polarization gradient cooling and gray molasses take the temperature from about 500 microkelvin to 14 and 9 microkelvin in the default model, a factor of ten below the Doppler limit of 146 microkelvin.",
      },
      {
        heading: "Why polarization gradients cool",
        level: "physics",
        body: "Where two beams with orthogonal linear polarizations overlap, the polarization changes with position, and so does the light shift of each ground sublevel. An atom moving in this landscape climbs hills in the shift and is pumped to the lower sublevel at the top, losing energy on every cycle, the Sisyphus effect. The temperature scales as hbar Omega squared over |Delta|, with a floor of a few times the recoil temperature of 0.36 microkelvin.",
      },
      {
        heading: "Gray molasses on D1",
        level: "engineering",
        body: "Tuned above the F=2 to F'=2 transition on the 795 nm line, the light pumps atoms into a superposition of the two hyperfine states that does not couple to it, a dark state. Only atoms near the top of the potential are pumped back to the bright state, which gives cooling with little scattering and a compressed cloud, ideal for loading tweezers. A 6.8 GHz sideband on the same laser repumps.",
      },
      {
        heading: "Sideband cooling in the tweezer",
        level: "physics",
        body: "Once in the tweezer the atom is cooled further by driving a Raman transition that lowers its motional quantum number by one, and pumping it back to the starting hyperfine state. It works because the trap frequency of about 100 kHz is larger than the linewidth of the sideband, and eta of 0.19 keeps the atom in the Lamb-Dicke regime. The mean quantum number falls from a few to below 0.1, a ground state fraction near 90 percent.",
      },
    ],
    caveat: "The sub-Doppler temperature uses the lin-perp-lin scaling with fixed coefficients, and floors at 10 recoil temperatures. Real results depend on stray magnetic fields and beam balance.",
  },
  {
    id: "m07-tweezers",
    number: "07",
    title: "Optical Tweezers",
    summary:
      "A focused beam of light holds one atom at its focus. This module derives the trap depth, the frequencies and the heating, and shows how an array of them is made.",
    anchor: "tweezer-foci",
    alsoSee: ["potential-surface", "laser-tweezer", "slm-pattern", "aod-tones"],
    sections: [
      {
        heading: "The potential",
        level: "concept",
        body: "A red-detuned beam attracts atoms to the point of highest intensity. Near the focus of a Gaussian beam the potential is U of r and z equal to minus U0 over (1 plus z squared over zR squared) times e to the minus 2 r squared over w squared. For 850 nm light focused to a 0.9 micrometer waist the Rayleigh range is 3.0 micrometers, so the trap is an elongated tube a few times longer than it is wide.",
      },
      {
        heading: "Depth, power and frequencies",
        level: "engineering",
        body: "The scalar polarizability of rubidium sums the D1 and D2 lines, giving 2.7 milliwatts for a depth of 1 mK at 850 nm, 8.4 milliwatts at 1064 nm and 0.5 milliwatts at 800 nm. The radial frequency is the square root of 4 U0 over m w0 squared, 109 kHz, and the axial frequency is the square root of 2 U0 over m zR squared, 23 kHz. A hotter atom feels the anharmonic Gaussian and oscillates more slowly by 3 E over 8 U0.",
      },
      {
        heading: "What the trap light costs",
        level: "physics",
        body: "The trap light scatters 23 photons per second at 850 nm, which heats the atom by about 3 microkelvin per second and limits the lifetime. Farther detuning scatters less: 1064 nm scatters about six times less at the same depth, with three times the power. The two hyperfine states shift differently by a fraction eta of 2.4e-4 of the depth, which dephases the qubit and is the subject of module 9.",
      },
      {
        heading: "Making an array: SLM and AOD",
        level: "engineering",
        body: "A spatial light modulator shows a phase pattern computed by the Gerchberg-Saxton algorithm, and a lens turns it into a grid of spots, one per atom, thousands at a time. A pair of crossed acousto-optic deflectors makes the same grid from the product of row and column tones, and by sweeping the tone frequencies it also moves the atoms. The SLM is better for large static arrays and the AOD for movable ones, and many machines use both.",
      },
    ],
    caveat: "The potential uses the two strongest lines only. The vector and tensor light shifts and the contribution of the many weaker lines are left out, which is accurate to a few percent for alkali atoms.",
  },
  {
    id: "m08-arrays-and-rearrangement",
    number: "08",
    title: "Making and Rearranging Arrays",
    summary:
      "Loading fills each tweezer with an atom about half the time. Rearrangement uses a second set of tweezers to move atoms until a chosen block is full.",
    anchor: "trapped-atoms",
    alsoSee: ["target-region", "transport-tweezer", "aod-tones", "tweezer-array"],
    sections: [
      {
        heading: "Random loading and collisional blockade",
        level: "concept",
        body: "Atoms arrive at a tweezer at random from the cold cloud. If two are present they undergo light-assisted collisions that remove both, so a site ends with one atom if an odd number arrived and none if an even number did. The fill probability is (1 minus e to the minus 2 mu) over 2 for mean arrival number mu, which stays below 0.5. A 100-site array holds 50 atoms with a spread of 5.",
      },
      {
        heading: "Imaging and planning",
        level: "engineering",
        body: "A fluorescence image finds the atoms, and a planner picks a target block and assigns a spare atom to each empty site. A greedy planner takes the nearest spare atom first, and the Hungarian algorithm finds the assignment with the smallest total distance, in time proportional to n squared m. The auction algorithm reaches the same optimum by bidding. The planner needs more atoms than target sites, so the loaded array is about twice the target.",
      },
      {
        heading: "Moves and losses",
        level: "engineering",
        body: "Moves are made by AOD tweezers that pick up an atom, carry it along a minimum-jerk path, and drop it. Moves with the same displacement and a row and column pattern that picks up no extra atom run in parallel, so a plan of hundreds of moves needs tens of batches. Each move takes about 100 microseconds per lattice spacing and loses the atom with a probability near 0.2 percent. Repeating the image and plan recovers atoms lost during the first pass.",
      },
      {
        heading: "How it scales",
        level: "physics",
        body: "The number of moves grows faster than the number of targets, roughly as N to the 1.5 for a compact target, and each adds a loss probability, so the success probability falls as (1 minus p) to the number of moves. In the default model a 4 by 4 target is ready in about 20 ms, mostly spent on the images, and nearly always succeeds. A 16 by 16 target takes about 100 ms and succeeds one time in five, because every atom must survive the check image, and beyond a few hundred atoms success needs lower imaging and move losses. The panel runs the Monte Carlo and shows the trend for the chosen algorithm.",
      },
    ],
    caveat: "Moves are straight lines in the array plane and the AOD is assumed to pick up exactly the atoms at its row and column intersections. Real planners also manage the path to avoid collisions and the AOD's intensity variation.",
  },
  {
    id: "m09-qubit-and-coherence",
    number: "09",
    title: "The Qubit and Its Coherence",
    summary:
      "The qubit is two hyperfine states of the ground state. This module shows how it is rotated, how long it lasts and what limits it.",
    anchor: "qubit-states",
    alsoSee: ["microwave-source", "qubit-transition", "raman-transition", "magnetic-shield"],
    sections: [
      {
        heading: "Choosing the states",
        level: "concept",
        body: "The qubit is F=1, mF=0 and F=2, mF=0 of the 5S1/2 level, separated by 6.834682 GHz. Their frequency changes with magnetic field only at second order, 575 hertz per gauss squared, so a 3 gauss bias with a 1 milligauss of noise shifts the qubit by about 3.5 hertz. A microwave field rotates every atom together with a Rabi frequency of about 20 kHz, and a Raman beam pair rotates one atom.",
      },
      {
        heading: "Rotations on the Bloch sphere",
        level: "concept",
        body: "A resonant pulse turns the state about an axis in the equatorial plane at a rate Omega, so a pulse of area pi flips the qubit and pi over 2 makes an equal superposition. Detuning tilts the axis, which shortens the oscillation and lowers its contrast. Ramsey and echo sequences use two pi over 2 pulses with a wait.",
      },
      {
        heading: "What dephases it",
        level: "physics",
        body: "The tweezer light shifts the two states by slightly different amounts, with a fraction eta of 2.4e-4 of the 21 MHz trap depth, about 5 kHz. The atom is not at the bottom of the trap but spread thermally, so at 10 microkelvin each atom has a slightly different qubit frequency, and Ramsey fringes decay as (1 plus (t over tau) squared) to the minus 3/4, with 1/e time T2* of 6 milliseconds. T2* scales as 1/T, so atoms at 20 microkelvin dephase in 3 ms.",
      },
      {
        heading: "Echo and the limits",
        level: "physics",
        body: "A pi pulse in the middle of the wait cancels the static spread. What remains is the change of the light shift during the wait, from heating of the atom by scattering and technical noise of a fraction of a microkelvin per second, giving an echoed coherence time of about half a second. Beyond that, vacuum loss of about 50 seconds ends the experiment.",
      },
    ],
    caveat: "The T2* model uses a thermal distribution of the potential energy in a 3D harmonic trap. It ignores the motion of the atom during the wait, which the echo time model includes only through the heating rate.",
  },
  {
    id: "m10-rydberg-and-blockade",
    number: "10",
    title: "Rydberg Atoms and Blockade",
    summary:
      "Ground-state atoms barely interact. Exciting one to a Rydberg state gives it a huge, controllable interaction. This module is the physics behind every gate.",
    anchor: "rydberg-state",
    alsoSee: ["blockade-sphere", "rydberg-shell", "laser-rydberg-upper", "rydberg-transition"],
    sections: [
      {
        heading: "Why Rydberg",
        level: "concept",
        body: "In a Rydberg state, with principal quantum number n of 50 to 100, the outer electron orbits far from the core. The orbit radius at n=70 is 0.36 micrometers, 1300 times the ground state, and the atom is a large, easily polarized object. Two Rydberg atoms interact with a van der Waals energy C6 over r to the sixth, where C6 grows as n to the 11th: 860 GHz micrometers to the sixth for rubidium 70S in this model, or 1.2 GHz at 3 micrometers.",
      },
      {
        heading: "The blockade radius",
        level: "physics",
        body: "If a laser drives atoms with Rabi frequency Omega, a second atom within the distance R_b equal to (C6 over hbar Omega) to the 1/6 is shifted out of resonance and cannot be excited. For Omega equal to 2 pi times 4 MHz this is 7.7 micrometers, within the usual 3 to 6 micrometer spacing. N atoms inside one blockade volume share a single excitation, and oscillate at the square root of N times Omega, which the many-body panel shows.",
      },
      {
        heading: "Getting there with two photons",
        level: "engineering",
        body: "A 780 nm photon couples 5S to 5P3/2 and a 480 nm photon couples 5P3/2 to 70S. They are detuned together by about 1 GHz from the intermediate level, so the effective Rabi frequency is Omega1 times Omega2 over twice the detuning, 4 MHz for 120 and 66 MHz single-photon frequencies. The atom scatters from the intermediate level at the rate Gamma times the population, which is the largest error at a 1 GHz detuning.",
      },
      {
        heading: "Lifetime",
        level: "physics",
        body: "A Rydberg atom decays by spontaneous emission with a lifetime scaling as n* to the 2.94 (330 microseconds at n=70) and by blackbody radiation at 300 K, which shortens it to 130 microseconds. The blackbody rate scales as the temperature over n squared and almost vanishes in a 4 K cell. The lifetime must be much longer than the gate, which is 0.3 microseconds.",
      },
    ],
    caveat: "C6 comes from a single approximate table value per species, scaled with n*, so it is right to tens of percent for rubidium and to an order of magnitude for the other species.",
  },
  {
    id: "m11-the-cz-gate",
    number: "11",
    title: "The CZ Gate",
    summary:
      "The CZ gate flips the sign of the |11> state. This module walks through the pulse, the blockade physics behind it and the errors that limit it.",
    anchor: "entangling-zone",
    alsoSee: ["global-rydberg-beam", "blockade-sphere", "rydberg-state"],
    sections: [
      {
        heading: "The idea",
        level: "concept",
        body: "Only the |1> state couples to the Rydberg state. A laser pulse that takes an atom from |1> to the Rydberg state and back gives it a phase of minus one. If both atoms are in |1> and blockade each other, the pair behaves like a single two-level system with a Rabi frequency enhanced by the square root of 2, so it returns at a different time and picks up a different phase. The difference between the phases is the conditional phase, pi for a CZ gate.",
      },
      {
        heading: "Two protocols",
        level: "engineering",
        body: "The Jaksch protocol uses a pi pulse on the control atom, a 2 pi pulse on the target and a pi pulse on the control, 4 pi over Omega in total, which is 0.5 microseconds at 4 MHz. It needs each atom addressed separately. The time-optimal protocol is a single global pulse of constant Rabi frequency with a phase that varies smoothly in time, A cos(omega t minus phi) plus delta t, and a duration of 7.6 over Omega, 0.30 microseconds. The app finds its parameters by numerical optimization and reports a fidelity above 0.99999 in the ideal limit.",
      },
      {
        heading: "What limits the fidelity",
        level: "physics",
        body: "Finite blockade, with an error proportional to (Omega over V) squared, is 7e-6 at 3 micrometers. Rydberg decay costs about T over 2 tau, 9e-4 at 130 microseconds. Doppler dephasing, with a detuning spread of 25 kHz at 10 microkelvin, costs 1e-4. Intensity noise, laser frequency noise and timing add 1e-4 together at the default settings. The largest error at a 1 GHz intermediate detuning is photon scattering from the 5P3/2 level, 2 percent, and it falls as 1 over the detuning, which is why high-fidelity machines use larger detunings and more power.",
      },
      {
        heading: "Erasure",
        level: "physics",
        body: "In ytterbium and strontium, the Rydberg state decays to levels outside the qubit manifold. A fluorescence image after the gate sees those atoms as erased, so about half of the errors in experiments, and perhaps 98 percent in future designs, become errors the machine knows about. The panel shows how the hidden error falls with the detected fraction.",
      },
    ],
    caveat: "The gate is simulated with three levels per atom and quasi-static noise. It ignores atomic motion, the hyperfine structure of the intermediate level and the light shift of the |0> state.",
  },
  {
    id: "m12-multiqubit-and-analog",
    number: "12",
    title: "Multiqubit Gates and Analog Mode",
    summary:
      "The blockade acts on many atoms at once. This module covers the native CCZ gate and the analog mode, where the laser sweep itself is the computation.",
    anchor: "blockade-sphere",
    alsoSee: ["tweezer-array", "rydberg-shell", "entangling-zone"],
    sections: [
      {
        heading: "Native CCZ and CCCZ",
        level: "concept",
        body: "Put a target atom at the center of two or three control atoms that are close enough to blockade the target but far enough from one another not to blockade each other. A pi pulse on the controls and a 2 pi pulse on the target imprint a phase of pi that depends on all of them, which is a CCZ gate or, with three controls, a CCCZ gate. A CCZ replaces a circuit of about six CZ gates.",
      },
      {
        heading: "The many-body Hamiltonian",
        level: "physics",
        body: "With each atom a two-level system g and r, the Hamiltonian is the sum of (Omega over 2) times sigma x, minus Delta times the Rydberg number, plus the sum of V_ij n_i n_j over pairs. The state vector has 2 to the N entries, so 14 atoms is 16384 complex numbers and is solved exactly. Perfect blockade removes the states with two excitations closer than R_b, which leaves a Fibonacci number of states for a chain: 121393 for 24 atoms. That is how the app simulates 20 to 24 atoms in a browser worker.",
      },
      {
        heading: "Ordered phases",
        level: "concept",
        body: "Start with all atoms in g at large negative detuning and ramp Omega up. Then sweep Delta slowly through zero to a positive value and ramp Omega down. In a blockaded chain the ground state at large positive detuning is the checkerboard where every other atom is excited, the Z2 phase. The order parameter, the squared sublattice imbalance, rises close to 1 for a slow sweep and the app plots it with the measured bitstrings.",
      },
      {
        heading: "Maximum independent set",
        level: "engineering",
        body: "If the atoms are placed as the vertices of a graph, edges between those closer than the blockade radius, the blockade forbids connected pairs both being excited, and the state with the most excitations is the largest independent set of the graph. An adiabatic sweep finds it, and the panel shows the probability of measuring a maximum independent set and the mean size over the maximum.",
      },
    ],
    caveat: "The solver treats each atom as two-level and ignores motion. The blockade basis assumes perfect blockade inside R_b and drops the weak long-range tails only for the pairs it forbids.",
  },
  {
    id: "m13-imaging-and-readout",
    number: "13",
    title: "Imaging and Readout",
    summary:
      "Neutral atom readout is a photograph of the array. This module explains how a single atom is seen, how a qubit state is turned into presence or absence, and what the errors are.",
    anchor: "scmos-camera",
    alsoSee: ["imaging-path", "tweezer-objective", "fluorescence-light", "emccd-camera"],
    sections: [
      {
        heading: "Seeing one atom",
        level: "concept",
        body: "An atom illuminated by resonant light scatters about 3e5 photons per second. The objective collects about 5 percent of them after losses, so a 20 millisecond exposure gives 300 counts at the site, against a few of background. The light is detuned below resonance so that it also cools the atom, which holds it in the 1 mK trap during the exposure.",
      },
      {
        heading: "Counting statistics",
        level: "physics",
        body: "The counts are Poisson distributed with a mean of 300 for an atom and 3 for an empty site, and an sCMOS camera adds about 1.5 electrons of read noise. A threshold at 12 counts separates them with an error of 1e-4. Atoms lost during the exposure turn from bright to dark halfway through, and the app mixes the count distributions over the time of loss, so longer exposures improve the separation at first and then lose atoms.",
      },
      {
        heading: "Presence is the measurement",
        level: "concept",
        body: "Imaging only tells whether an atom is there. To read the qubit state, a push-out pulse on the F=2 to F'=3 transition first removes atoms in F=2, so an atom found afterward was in F=1. The two states are read as present and absent, and an atom that was lost for any reason looks like the pushed-out state, so loss is a readout error. Survival imaging, which keeps the atom, lets the machine tell loss from a measurement result.",
      },
      {
        heading: "Two camera types",
        level: "engineering",
        body: "An sCMOS camera has low read noise and many pixels, and is the default. An EMCCD multiplies the signal on the chip, which makes read noise negligible but doubles the shot-noise variance, so it wins only when light is very faint. The panel compares them at the chosen efficiency and exposure.",
      },
    ],
  },
  {
    id: "m14-zones-and-measurement",
    number: "14",
    title: "Zoned Architecture and Mid-Circuit Measurement",
    summary:
      "Gates, storage and readout are done in different regions, and atoms travel between them on AOD tweezers. This module shows what that buys and costs.",
    anchor: "zoned-array",
    alsoSee: ["storage-zone", "entangling-zone", "readout-zone", "transport-lanes"],
    sections: [
      {
        heading: "Three zones",
        level: "concept",
        body: "The storage zone holds the qubits 6 micrometers apart, shielded from the Rydberg light. The entangling zone is a row of slots where atoms come together in pairs 3 micrometers apart, with slots far enough apart, 1.1 R_b plus the pair spacing, that atoms of different pairs do not blockade one another. A single global Rydberg pulse acts on every slot at once. The readout zone is lit by imaging light, so atoms measured there do not scatter light onto the rest.",
      },
      {
        heading: "Parallel gates",
        level: "engineering",
        body: "Because the pulse is global, the number of pairs the machine entangles in one pulse is the number of slots, about 30 in a 400 micrometer zone at 12 micrometers per slot. Moves into and out of the zone take about 200 microseconds each, far longer than the 0.3 microsecond gate, so moving time dominates short circuits. The compiler layers the circuit, groups the gates of each layer into rounds of at most the slot count, and reports the time spent moving, gating and measuring.",
      },
      {
        heading: "Mid-circuit measurement",
        level: "concept",
        body: "A chosen atom is moved to the readout zone, imaged for about 1 millisecond and returned or replaced, while the others stay in storage. That is what error correction needs, because ancilla atoms are measured every cycle. The compiler counts mid-circuit measurements, and the survival probability includes the move losses of 0.2 percent per atom per move.",
      },
      {
        heading: "Connectivity against other platforms",
        level: "physics",
        body: "A circuit between distant atoms costs only a move, so the connectivity is reconfigurable and nonlocal. A trapped-ion chain couples every pair directly but runs gates in sequence at 100 microseconds each, and a fixed superconducting line of couplers needs three gates per swap for distant pairs, at 40 nanoseconds each. The circuit panel runs the same circuit through all three and shows the total gates and the time.",
      },
    ],
    caveat: "The schedule does not overlap moves with gates in other zones, and atoms always return to storage after a round. Real compilers overlap and reuse positions to cut the moving time.",
  },
  {
    id: "m15-errors-and-loss",
    number: "15",
    title: "Error and Loss Budget",
    summary:
      "Where does the fidelity go? This module explains each term of the budget and which of them are errors and which are losses.",
    anchor: "entangling-zone",
    alsoSee: ["laser-rydberg-upper", "cryogenic-cell", "scmos-camera", "transport-lanes"],
    sections: [
      {
        heading: "Gate errors",
        level: "engineering",
        body: "Each mechanism is simulated on its own: finite blockade, Rydberg decay, Doppler dephasing, laser frequency noise, intensity noise and timing error, from the gate dynamics, plus photon scattering from the intermediate level from the two-photon model. They are shown per gate and multiplied by the number of gates in the circuit. At the default settings a CZ gate has a fidelity of 97.7 percent, dominated by scattering.",
      },
      {
        heading: "Loss",
        level: "engineering",
        body: "Atom loss is its own category because a lost atom is detectable. Vacuum collisions cost 1 minus e to the minus N t over tau, atoms lost in moves cost 0.2 percent each, imaging costs about 0.7 percent per atom, and Rydberg decay can cause loss when the state is anti-trapped. Loss that is detected can be discarded or corrected, and the machine counts it separately from wrong answers.",
      },
      {
        heading: "Readout and filling",
        level: "engineering",
        body: "Measurement error is one minus the imaging fidelity per atom, 1e-4 by default. The array filling term is the probability that rearrangement leaves a defect, 2 percent in the default model, which can be handled by repeating the shot. Addressing crosstalk onto a neighbor falls as e to the minus 2 d squared over w squared, and is negligible at 5 micrometers for a 1.2 micrometer beam.",
      },
      {
        heading: "Estimating a circuit",
        level: "physics",
        body: "The circuit fidelity is the product of one minus each term over the number of times it occurs, which is the standard first-order accounting. The budget panel shows the terms as a stacked bar and the product as the estimate. It changes with every slider: more detuning cuts scattering, a 4 K cell lengthens the Rydberg lifetime, colder atoms cut Doppler dephasing.",
      },
    ],
    caveat: "Error terms are added at first order and the CCZ error is taken as twice the CZ error. Correlated errors and leakage are not modeled.",
  },
  {
    id: "m16-scaling-and-comparison",
    number: "16",
    title: "Scaling and the Other Platforms",
    summary:
      "How big can a neutral atom machine get, and how does it compare with trapped ions and superconducting qubits? This module gives the numbers and the honest trade-offs.",
    anchor: "tweezer-array",
    alsoSee: ["slm-unit", "aod-unit", "laser-tweezer", "zoned-array"],
    sections: [
      {
        heading: "What limits the array",
        level: "engineering",
        body: "Four limits, each with a model in the scaling panel. Laser power: every tweezer needs 2.7 milliwatts for 1 mK at 850 nm, so 1000 atoms at 30 percent efficiency need 9 W. Field of view: a 0.5 millimeter field at 5 micrometers spacing holds about 3000 sites. SLM resolution: a 1024 pixel device makes about 16000 spots. AOD bandwidth: 64 resolvable tones per axis make 4096 spots. Arrays of more than six thousand atoms have been demonstrated.",
      },
      {
        heading: "Time and loading",
        level: "engineering",
        body: "Loading is probabilistic, so the array must be about twice the target, and rearrangement takes longer as arrays grow because it needs more moves, each with a loss. Imaging takes 20 milliseconds and each cycle lasts several tens of milliseconds, far slower than a superconducting error correction cycle of about a microsecond, which is why zoned machines overlap work and why faster, lossless loading is an active field.",
      },
      {
        heading: "Honest comparison",
        level: "concept",
        body: "Neutral atoms have the largest qubit counts, reconfigurable connectivity and gates of about a microsecond including setup, with fidelities near 99.5 percent. Trapped ions have the best gate fidelities above 99.9 percent and all-to-all coupling in a chain, but slower gates and smaller chains. Superconducting qubits have the fastest gates, tens of nanoseconds, and mature fabrication, but short coherence and fixed nearest-neighbor coupling. No platform is ahead on every axis.",
      },
      {
        heading: "Bottlenecks",
        level: "concept",
        body: "For neutral atoms they are laser power, atom loss and the time to rearrange. For ions they are shuttling and the wiring for many electrodes. For superconducting chips they are wiring into the cold stage, fabrication variation and the refrigerator. The compare panel lists these side by side with their classes.",
      },
    ],
    caveat: "Reference values are typical of published devices, not of a product. The panel marks each as typical, approximate or architecture-dependent.",
  },
];

export const MODULE_BY_ID: Map<string, LearningModule> = new Map(MODULES.map((m) => [m.id, m]));
