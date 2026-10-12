import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the tweezer array stage: the traps, the atoms, the
 * rearrangement and the Rydberg interaction at the scale of tens of
 * micrometers. Numbers come from `config/defaults.ts` and the physics modules.
 */
export const ARRAY_STAGE_CONTENT: Record<string, ContentRecord> = {
  "tweezer-array": {
    tagline: "A grid of optical tweezers, each holding at most one atom, 3 to 6 micrometers apart.",
    summary:
      "The array is the set of tweezers, in any geometry you choose: square, triangular, honeycomb, kagome, a ring, or stacked layers. In the default settings it is a 5 by 5 square block with 4 micrometer spacing, which is smaller than the Rydberg blockade radius of 7.7 micrometers, so neighbors blockade each other. It can be made by an SLM hologram or by crossed AODs, and you can switch between the two in the panel.",
    why: "Qubits must be identical, individually addressable and arranged so that chosen ones interact. Light provides all of that at once: the pattern of the light is the geometry of the machine, and it can be changed by software.",
    whatBreaks:
      "Uneven tweezer depths lose atoms first in the shallow ones and make gates in them slower or faster than the others. A tilt of the pattern relative to the camera moves sites off the pixels the planner expects.",
    engineering:
      "The array comes from the objective, which images a pattern made earlier in the beam path. A spatial light modulator or an AOD pair makes the pattern, and a camera image of the traps is used to flatten their intensities to a few percent. The array is at the center of the objective's field, and its size is limited by laser power, field of view and the number of spots the SLM or AOD resolves.",
    physics:
      "Each tweezer is an independent Gaussian trap with depth U0 and the neighbors do not overlap when the spacing is several waists. The distances between the atoms set the Rydberg interaction V = C6 / r^6, which at 4 micrometers is 2 pi times 210 MHz, so neighbors are strongly blockaded while atoms 12 micrometers apart interact at 2 pi times 290 kHz. The geometry is therefore also the graph on which the Rydberg Hamiltonian acts.",
    simplifiedModel:
      "The array has independent traps of equal depth. Crosstalk between tweezers and the intensity variation of the SLM and AOD are not modeled.",
    quantities: [
      { label: "Spacing", value: "2 to 10", unit: "µm", class: "typical", note: "4 µm by default" },
      { label: "Sites in current machines", value: "hundreds to 6100", class: "architecture-dependent", source: "Manetsch et al., arXiv:2403.12021 (2024)" },
    ],
  },

  "trapped-atoms": {
    tagline: "Single rubidium atoms, about half the sites full after loading.",
    summary:
      "Each tweezer holds zero or one atom. After loading about 50 to 60 percent of the sites are full, and they glow when imaged: the atoms are shown as bright points whose brightness follows the fluorescence. Click one to see its index, its state and its temperature, and descend to look at the atom itself.",
    why: "Single atoms are identical and isolated, so every qubit is the same and the gates are the same everywhere. Single occupancy is a result of the collisional blockade, which removes extra atoms, and it is what lets the machine count qubits.",
    whatBreaks:
      "An atom that is lost during a sequence shows up as an empty site in the next image and the whole result of that shot must be thrown away or corrected. Two atoms in one site would show as a brighter spot.",
    engineering:
      "A loaded array is imaged for about 10 milliseconds, the occupancy is found by a threshold on each site, and the planner uses it to rearrange. In this scene atoms are drawn as one instanced mesh with a shader whose brightness follows the fluorescence, so thousands of atoms render in one draw call.",
    physics:
      "Loading is a parity process. Atoms arrive with a Poisson distribution of mean mu, and light-assisted collisions remove them in pairs, so a site has one atom if the number was odd. The probability is (1 - exp(-2 mu)) / 2, which approaches one half from below, and the number of filled sites in N tweezers is binomial with a spread of the square root of N p (1 - p). Enhanced loading with blue-detuned light has reached 80 to 90 percent.",
    mathematics:
      "p_fill = (1 - exp(-2 mu)) / 2. For N sites, mean N p_fill, standard deviation sqrt(N p_fill (1 - p_fill)).",
    simplifiedModel:
      "Loading is the parity model of light-assisted collisions, with an optional saturating probability for enhanced loading. It does not simulate the collisions or the dynamics of the cloud.",
    quantities: [
      { label: "Fill after loading", value: "50 to 60", unit: "percent", class: "typical", source: "Schlosser et al., Nature 411, 1024 (2001)" },
      { label: "Enhanced loading", value: "80 to 90", unit: "percent", class: "typical", source: "Brown et al., PRX 9, 011057 (2019)" },
      { label: "Atom temperature after cooling", value: "about 10", unit: "µK", class: "typical" },
    ],
  },

  "tweezer-foci": {
    tagline: "Gaussian beams focused to a 0.9 micrometer waist, with a Rayleigh range near 3 micrometers.",
    summary:
      "Each tweezer is a Gaussian beam focused by the objective. The waist is 0.9 micrometers at 850 nm and the beam widens by the square root of 2 over a Rayleigh range of 3.0 micrometers along the axis. The trap is therefore an elongated tube, 3.3 times longer than it is wide, which is why the axial frequency, 23 kHz, is about five times lower than the radial one.",
    why: "The depth depends on the intensity, so a small focus makes a deep trap for a small power. The shape sets which way the atom oscillates fastest, and the radial and axial frequencies decide how it is cooled, how it is heated and how it moves during rearrangement.",
    whatBreaks:
      "Aberrations make the focus larger and the trap shallower, and a focus that drifts along the axis shifts the atom out of the best focus, where the trap is deepest.",
    engineering:
      "The objective of NA 0.6 gives a diffraction-limited waist of 0.45 micrometers for a fully filled pupil, and the working waist is made larger, 0.7 to 1 micrometer, by under-filling it so that the Rayleigh range is long enough to load atoms from the cloud.",
    physics:
      "The intensity of a Gaussian beam is I(r, z) = I0 (w0 / w(z))^2 exp(-2 r^2 / w(z)^2), with w(z) = w0 sqrt(1 + z^2 / zR^2) and zR = pi w0^2 / lambda. The potential follows the intensity, so the radial frequency is sqrt(4 U0 / (m w0^2)) and the axial frequency sqrt(2 U0 / (m zR^2)). Atoms at 10 microkelvin have an rms spread of 45 nanometers radially and 0.2 micrometers axially, a small part of the focus.",
    mathematics:
      "w(z) = w0 sqrt(1 + (z / zR)^2), zR = pi w0^2 / lambda, omega_r = sqrt(4 U0 / (m w0^2)), omega_z = sqrt(2 U0 / (m zR^2)).",
    simplifiedModel:
      "The beam is an ideal Gaussian focus. The anharmonic correction to the frequency is a first-order shift of 3E / (8 U0) and the thermal motion is computed with RK4 in the exact Gaussian potential.",
    quantities: [
      { label: "Waist", value: "0.9", unit: "µm", class: "typical", note: "Default; adjustable in the panel", source: "Endres et al., Science 354, 1024 (2016)" },
      { label: "Rayleigh range at 850 nm", value: "3.0", unit: "µm", class: "approximate", note: "Computed from the waist and wavelength" },
      { label: "Radial frequency", value: "109", unit: "kHz", class: "approximate", note: "Computed for 1 mK depth" },
    ],
  },

  "array-objective": {
    tagline: "The lens above the array that focuses the tweezers and collects the fluorescence.",
    summary:
      "The objective sits a fraction of a centimeter above the array. It focuses the tweezer light into the grid of foci and collects the photons the atoms scatter. In this view it is drawn above the array, and in the exploded view it lifts to show the foci under it.",
    why: "One lens does both jobs, so the image and the traps stay registered, and a high numerical aperture gives a small focus and a large collection angle.",
    whatBreaks:
      "A tilted or dirty objective degrades the foci and the image together, so the traps are shallower and the atoms are dimmer at the same time.",
    engineering:
      "A multi-element objective with correction for the cell window, NA 0.6 and a working distance of 10 to 20 mm, with a field of view of a few hundred micrometers and a transmission above 90 percent at 780 and 850 nm.",
    quantities: [
      { label: "Numerical aperture", value: "0.6", class: "typical", note: "0.5 to 0.7 is common" },
      { label: "Field of view", value: "a few hundred", unit: "µm", class: "architecture-dependent" },
    ],
  },

  "slm-pattern": {
    tagline: "The phase hologram that turns one beam into a grid of tweezers.",
    summary:
      "The SLM shows a phase pattern computed by the Gerchberg-Saxton algorithm, a swirl of fringes that diffracts one beam into the whole array. The panel computes the hologram and the focal-plane intensity of a small array and reports the uniformity of the spots and the share of light that lands in them.",
    why: "An SLM can make any geometry, including kagome and honeycomb lattices and three-dimensional stacks, by changing the pattern in software, and it makes thousands of tweezers from a single beam.",
    whatBreaks:
      "A pattern that is not uniform gives some atoms a shallower trap. The refresh time of tens of milliseconds means that an SLM cannot move atoms during a circuit.",
    engineering:
      "The weighted Gerchberg-Saxton algorithm runs 20 to 50 iterations of two FFTs. The result is displayed on a 1024 by 1024 SLM and the spot intensities are measured by a camera and fed back to the weights.",
    quantities: [
      { label: "Uniformity achieved", value: "above 0.9", class: "typical", note: "For small arrays in 40 iterations" },
      { label: "Light in the spots", value: "60 to 80", unit: "percent", class: "typical" },
    ],
  },

  "aod-tones": {
    tagline: "A comb of radio-frequency tones, one per row and per column, that makes and moves tweezers.",
    summary:
      "Two crossed AODs each get a sum of tones. Every pair of one row tone and one column tone makes a tweezer at a position set by the frequencies, with an intensity set by the product of the two powers. Moving a tone by 1 MHz moves its spot by about a micrometer.",
    why: "It is the only way to make tweezers that move smoothly in microseconds, which rearrangement and shuttling need. The same grid is also a static array when the tones are fixed.",
    whatBreaks:
      "A pair of tones that crosses another tone's path picks up an extra atom, so the plan must keep rows and columns apart. Nonlinear mixing in the crystal makes ghost spots.",
    engineering:
      "The AWG sums the tones with phases chosen to minimize the peak power, and the amplitudes are corrected for the diffraction efficiency across the band. The number of tones per axis, about 64, is set by the time-bandwidth product of the crystal.",
    quantities: [
      { label: "Spot shift per MHz", value: "about 1", unit: "µm", class: "approximate" },
      { label: "Number of tones", value: "up to about 64", class: "typical" },
    ],
  },

  "transport-tweezer": {
    tagline: "A tweezer that picks up an atom, carries it along a smooth path and sets it down.",
    summary:
      "During rearrangement an AOD tweezer is ramped up around a chosen atom, moved along a minimum-jerk path to an empty site and ramped down. Several atoms with the same displacement move together. Each move takes about 100 microseconds per lattice spacing and loses the atom with a probability near 0.2 percent.",
    why: "Atoms land at random in the array, and the only way to a defect-free block is to move them. Smooth paths are needed because a sudden acceleration shakes the atom out of the trap.",
    whatBreaks:
      "A move that is too fast heats the atom, and above the maximum acceleration the trap can hold it escapes. A tweezer crossing a site that holds an atom picks that one up too.",
    engineering:
      "The minimum-jerk profile 10 t^3 - 15 t^4 + 6 t^5 minimizes the peak jerk, and the move time is chosen so the peak acceleration stays at 10 percent of the maximum the trap can hold. Atoms are moved along the row or column lanes between sites.",
    physics:
      "The trap holds an atom against an acceleration of at most a_max = 2 U0 exp(-1/2) / (m w0), 1.3e5 m/s^2 for the default trap. A minimum-jerk move of distance d in time T has a peak acceleration of 5.77 d / T^2, so a 4 micrometer move may not be faster than 13 microseconds, and moves are made several times slower than this to keep the heating small. The panel integrates the atom's motion in the moving Gaussian well.",
    mathematics:
      "x_trap(t) = d (10 tau^3 - 15 tau^4 + 6 tau^5), tau = t / T. a_peak = (10 / sqrt(3)) d / T^2. a_max = 2 U0 exp(-1/2) / (m w0).",
    simplifiedModel:
      "The move is one-dimensional along the displacement. The loss per move is a constant plus a term per lattice spacing, calibrated to typical reported values.",
    quantities: [
      { label: "Move time per spacing", value: "about 100", unit: "µs", class: "typical" },
      { label: "Loss per move", value: "about 0.2", unit: "percent", class: "typical", source: "Endres et al., Science 354, 1024 (2016)" },
      { label: "Maximum holding acceleration", value: "1.3e5", unit: "m/s^2", class: "approximate" },
    ],
  },

  "target-region": {
    tagline: "The block of sites that rearrangement fills completely.",
    summary:
      "The target region is the rectangle of sites chosen to be defect free. The planner assigns a spare atom from the loaded array outside it to every empty site inside, using greedy, Hungarian or auction matching, and the moves run in parallel batches. The panel shows the number of moves and batches, the time, the loss and the probability of a defect-free result.",
    why: "Quantum circuits need a known number of working qubits in a known place. Loading is random, so the machine must create the order itself.",
    whatBreaks:
      "If the loaded array has fewer atoms than target sites, rearrangement cannot succeed, so the loaded array is made about twice the target. If the planner is slow atoms are lost while waiting.",
    engineering:
      "The control computer chooses the target position to maximize the atoms already inside it, solves the assignment, groups the moves by displacement, and streams the waveforms to the AWG. The array is imaged again after the moves and the cycle repeats if a site is empty.",
    physics:
      "With n empty target sites and m spare atoms, the Hungarian algorithm finds the one-to-one assignment with the lowest total distance in O(n^2 m) steps. The success probability is about (1 - p_move)^{number of moves} times the probability that the final image finds no atom lost, and the number of moves grows roughly as the number of sites to the power 1.5, so large targets fail more often.",
    mathematics:
      "Minimize the sum over assigned pairs of the distance d(i, a(i)), where a is a one-to-one map from empty target sites i to spare atoms. P_success is about (1 - p_move)^(N_moves) times (1 - p_image)^(N_target).",
    simplifiedModel:
      "Moves are straight lines with a constant loss per move plus a term per spacing. Parallel batches pick up atoms only at row and column intersections and avoid unwanted pickups. Collision avoidance between moving atoms is not modeled.",
    quantities: [
      { label: "Loaded array over target", value: "about 2", class: "typical" },
      { label: "Rearrangement time of 100 atoms", value: "about 50", unit: "ms", class: "approximate", note: "Computed in the app; most is imaging" },
    ],
  },

  "potential-surface": {
    tagline: "The depth and shape of the trap, drawn as a surface 1 mK deep at the center.",
    summary:
      "The surface shows the potential energy of an atom in the tweezer against distance across and along the beam. At the default settings it is 1 mK deep, 21 MHz in frequency units, with the atom sitting 10 microkelvin above the bottom. Move the power, the waist, the wavelength or the temperature and the surface and the numbers change.",
    why: "The depth sets how long the atom stays in the trap, the frequency sets how fast it oscillates, and the light shift sets how much the qubit dephases. They all come from this one surface.",
    whatBreaks:
      "A trap that is too shallow loses atoms to the heating of the imaging light and collisions, and one that is too deep scatters more light and dephases the qubit faster.",
    engineering:
      "The depth is set by the power through the polarizability. For rubidium at 850 nm and 0.9 micrometers it is 2.7 milliwatts for 1 mK. The wavelength choice trades power, scattering and differential light shift against each other.",
    physics:
      "The depth is U0 = -alpha(lambda) I0 / (2 c epsilon0) with alpha summed over the D1 and D2 lines. At 850 nm it is attractive, and it changes sign near 790 nm between the lines. The hyperfine states differ in light shift by a fraction eta = omega_hf / Delta_eff of the depth, 2.4e-4, which is 5 kHz at 21 MHz and dephases the qubit in 6 ms when the atom is at 10 microkelvin. A hotter atom feels the anharmonicity and its frequency drops by 3E / (8 U0).",
    mathematics:
      "U0 = (3 pi c^2 / 2) sum_j w_j (Gamma_j / omega_j^3) [1 / (omega_j - omega) + 1 / (omega_j + omega)] I0. eta = omega_hf / Delta_eff, with 1 / Delta_eff = sum_j w_j / (omega_j - omega).",
    simplifiedModel:
      "The model is the scalar light shift from the two dominant lines with the counter-rotating terms. Vector and tensor shifts, which are small for linear polarization, and weaker lines are left out.",
    quantities: [
      { label: "Depth", value: "1", unit: "mK", class: "typical", note: "21 MHz in frequency units" },
      { label: "Differential light shift fraction", value: "2.4e-4", class: "approximate", note: "Computed for 850 nm", source: "Kuhr et al., PRA 72, 023406 (2005)" },
      { label: "Dephasing time T2*", value: "about 6", unit: "ms", class: "approximate", note: "At 10 µK" },
    ],
  },

  "rydberg-shell": {
    tagline: "The size of a Rydberg atom, drawn at real scale against the tweezer.",
    summary:
      "A Rydberg atom at n=70 has an orbit of 0.36 micrometers in radius, a third of the tweezer waist and about 1300 times the size of a ground-state atom. In the scene an excited atom grows a translucent, pulsing shell of that radius around its core. Atoms in a superposition show the shell faintly, and the brightness follows the Rydberg probability of the simulation.",
    why: "The huge size is the source of the strong interaction and of the sensitivity of Rydberg atoms to fields, and seeing it at scale makes the blockade picture concrete.",
    whatBreaks:
      "A Rydberg atom in a tweezer feels the repulsive ponderomotive potential of the light and can be pushed out of the trap if the tweezer stays on during a long pulse, and the very large polarizability makes it sensitive to stray electric fields.",
    engineering:
      "Tweezers are usually switched off for the duration of the Rydberg pulse, a few hundred nanoseconds, or the Rydberg state is chosen so the trapping is gentle. Electric fields are compensated to under a few mV/cm with electrodes outside the cell.",
    physics:
      "The mean radius of a Rydberg state is about (3/2) n*^2 a0, with n* = n - delta and the quantum defect delta = 3.13 for rubidium nS, so 0.36 micrometers at n=70. The lifetime scales as n*^2.94 for spontaneous decay, 330 microseconds at n=70, and the blackbody rate as T / n*^2 shortens it to 130 microseconds at 300 K. The polarizability scales as n*^7.",
    quantities: [
      { label: "Orbit radius at n=70", value: "0.36", unit: "µm", class: "approximate", note: "Computed from n* and the Bohr radius" },
      { label: "Size over the ground state", value: "about 1300", class: "approximate" },
      { label: "Lifetime at 300 K", value: "about 130", unit: "µs", class: "approximate", note: "Radiative plus blackbody", source: "Beterov et al., PRA 79, 052504 (2009)" },
    ],
  },

  "blockade-sphere": {
    tagline: "The region around a Rydberg atom where no second atom can be excited, about 7.7 micrometers.",
    summary:
      "The blockade sphere is drawn as a translucent ball around each excited atom, with a radius of 7.7 micrometers for the default 70S state and 4 MHz Rabi frequency. Any atom inside it is shifted out of resonance and cannot be excited, so atoms 4 micrometers apart share a single excitation. Pick atoms in the panel and the heat map on the array shows the Rydberg probability of each.",
    why: "The blockade is what turns a set of identical atoms into a programmable many-body system and the CZ gate. Whether two atoms interact, and how strongly, is a matter of their distance in units of this radius.",
    whatBreaks:
      "If the atoms are too far apart the blockade is weak and the gate fails, and if they are too close, the extra shifts from the neighbors spoil the uniformity of the interaction across the array.",
    engineering:
      "The blockade radius is chosen by the Rabi frequency and the Rydberg level: it scales as Omega^(-1/6) and as n*^(11/6). The spacing of the array and the Rabi frequency are set together so that gate pairs are well inside R_b and the other atoms are outside.",
    physics:
      "The interaction of two atoms in nS states is the van der Waals energy V = C6 / r^6, with C6 scaling as n*^11. The blockade radius R_b = (C6 / hbar Omega)^(1/6) is where it equals the Rabi frequency. N atoms inside one blockade volume form a collective state with Rabi frequency sqrt(N) Omega. For arrays larger than R_b the Hamiltonian H = sum (Omega / 2) sigma_x - Delta n + sum V_ij n_i n_j is solved exactly for up to 14 atoms and in the blockade subspace for about 24.",
    mathematics:
      "R_b = (C6 / (hbar Omega))^(1/6). Collective Rabi frequency sqrt(N) Omega. H = sum_i (Omega / 2) sigma_x^i - Delta sum_i n_i + sum_{i<j} V_ij n_i n_j.",
    simplifiedModel:
      "The state vector is exact for up to 14 atoms. Beyond that the model keeps only states with no two excitations inside R_b, which is perfect blockade. C6 is an approximate table value scaled with n*.",
    quantities: [
      { label: "Blockade radius, Rb 70S, Omega 4 MHz", value: "7.7", unit: "µm", class: "approximate", note: "Computed in the app" },
      { label: "C6 for 87Rb 70S", value: "about 860", unit: "GHz µm^6", class: "approximate", note: "Order of magnitude right for Rb, approximate", source: "Saffman, Walker and Molmer, RMP 82, 2313 (2010)" },
      { label: "Interaction at 4 µm", value: "about 210", unit: "MHz", class: "approximate", note: "C6 over r^6" },
    ],
  },

  "fluorescence-light": {
    tagline: "The photons each atom scatters, collected by the objective and sent to the camera.",
    summary:
      "An atom lit by resonant 780 nm light scatters about 3e5 photons per second in all directions. The objective collects about 5 percent after losses, 300 photons in a 20 millisecond exposure. In the scene bright atoms emit a soft halo whose size follows the fluorescence and lost or pushed-out atoms are dark.",
    why: "The fluorescence is the measurement. It tells which sites are occupied before and after rearrangement and gives the result of a circuit.",
    whatBreaks:
      "If the imaging light is not detuned below resonance it heats the atom and it is lost during the exposure, and if the collection is poor the two photon-count distributions overlap.",
    engineering:
      "The imaging beam is sent from the side with two beams that make a molasses so the atom is cooled while it scatters. The camera collects through the objective and the dichroic. A bandpass filter rejects the tweezer light.",
    physics:
      "Detected counts are Poisson distributed with mean R eta t, so 300 for an atom and about 3 for background. The misread probability is the overlap of the two distributions at the threshold, 1e-4 at the default settings, plus the probability that the atom is lost during the exposure, 0.7 percent.",
    quantities: [
      { label: "Scattered photons per atom", value: "3e5", unit: "per s", class: "typical" },
      { label: "Detected photons in 20 ms", value: "about 300", class: "approximate", note: "At 5 percent efficiency" },
      { label: "Detection fidelity", value: "above 99.9", unit: "percent", class: "approximate", note: "Computed in the app" },
    ],
  },
};
