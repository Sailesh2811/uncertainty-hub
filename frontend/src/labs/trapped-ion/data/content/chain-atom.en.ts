import type { ContentRecord } from "../schema";

/**
 * Prose for the ion chain, the beams that act on it, and the atom itself
 * (171Yb+ by default). The per-ion records ion-0 to ion-31 are written
 * elsewhere. Numbers come from `data/species.ts`, `config/defaults.ts` and the
 * trapped-ion literature; none is a measurement of one apparatus.
 */
export const CHAIN_ATOM_CONTENT: Record<string, ContentRecord> = {
  // ------------------------------------------------------------------- chain
  "ion-chain": {
    tagline: "A string of 1 to 32 ions held in a line, a few micrometers apart.",
    summary:
      "The ions sit along the trap axis and repel each other, while the trap pushes them toward the middle. They settle into an evenly spaced, slightly bunched row called a Coulomb crystal. The default chain has 4 ions of 171Yb+, about 4 µm apart in a 0.5 MHz axial well. Each ion is one qubit.",
    why: "A chain gives a register of identical qubits that are held in place by the trap alone, so no fabrication variation sets the qubit frequency. The ions also share motion, and that shared motion is what lets any one ion interact with any other.",
    whatBreaks:
      "If the radial confinement is too weak compared with the axial one, the chain buckles into a zigzag and the beams no longer hit the ions as planned. If an ion is lost, or a collision with background gas melts the crystal for a moment, the operator sees a missing or dark ion in the image and the sequence has to be restarted after recooling.",
    engineering:
      "The chain is set by the axial frequency (default 0.5 MHz) and the radial frequency (default 2.5 MHz), which are changed by DC and RF voltages. Lower axial frequency spreads the ions further apart, which helps individual addressing but makes the modes closer together and slower. A chain of N ions has 3N motional modes, which must be cooled. In practice chains of about 10 to 50 ions have been used for experiments, and as the chain grows its modes crowd together, which limits gate speed. Collisions with residual gas at 10^-11 mbar are rare, but over a long run they do occur and can melt the crystal for a moment.",
    physics:
      "Each ion feels the harmonic trap and the Coulomb repulsion of all the others. The positions solve the balance of these forces, with the length scale l = (e^2 / (4 pi eps0 m w_z^2))^(1/3), which is about 2.74 µm for 171Yb+ at an axial frequency of 1 MHz and about 4.3 µm at 0.5 MHz. The ions sit closer together near the center of the chain and farther apart toward the ends. If the radial frequency is lowered below a critical ratio of roughly 0.73 N^0.86 times the axial frequency, the line becomes unstable and the ions form a zigzag.",
    mathematics:
      "Dimensionless force balance for ion i: u_i = sum over j not equal to i of sign(u_i - u_j) / (u_i - u_j)^2, where u_i is the position in units of l. Zigzag appears when w_r / w_z is below about 0.73 N^0.86, with N the number of ions.",
    quantities: [
      { label: "Ions in the default chain", value: "4", class: "illustrative", note: "The widget allows 1 to 32." },
      { label: "Length scale l (171Yb+, 1 MHz axial)", value: "2.74", unit: "µm", class: "typical", source: "James, Appl. Phys. B 66, 181 (1998)" },
      { label: "Ion spacing in the default chain", value: "about 4", unit: "µm", class: "approximate", note: "For 4 ions at 0.5 MHz axial." },
      { label: "Zigzag threshold, w_r / w_z", value: "0.73 N^0.86", class: "approximate", note: "About 2.4 for 4 ions and about 14 for 32 ions." },
    ],
    simplifiedModel:
      "Ions are point charges in a harmonic axial trap and the radial trap is the harmonic pseudopotential; micromotion is not modeled in the chain solver.",
  },

  "normal-modes": {
    tagline: "The collective ways the whole chain can oscillate, shared by all the ions.",
    summary:
      "Because the ions repel each other, they move as a group rather than independently. A chain of N ions has N modes along the axis, the lowest being the whole chain sliding together at the axial frequency (the center of mass mode). For two ions the next mode, where they move in opposite directions, is at the square root of 3 times that frequency. All the ions take part in each mode.",
    why: "The two-qubit gate works by exciting a mode of motion and sharing it between two ions. That is why any pair in the chain can interact directly, which is called all-to-all connectivity. For comparison, superconducting qubits on a chip usually couple only to fixed neighbors.",
    whatBreaks:
      "A mode that is hot, or that drifts in frequency because the trap voltages move, changes the gate: the loop in phase space does not close and the ions stay entangled with their motion. The operator sees a drop in two-qubit fidelity, and a drift in the sideband frequency on a scan.",
    engineering:
      "Mode frequencies are measured by driving the ions with a weak tone and looking for a dip or a change in fluorescence, or by scanning the sideband of the Raman beams. For longer chains the mode frequencies move closer together, so the gate drive must be shaped (with amplitude or frequency modulation) to avoid exciting the other modes. The gate mode is often a radial mode, because those are packed in a narrow band and heat less than the axial center of mass mode, although there are choices both ways. Each mode must be cooled below the Lamb-Dicke limit before a gate. Mode frequencies shift with the trap settings, so they are rechecked often.",
    physics:
      "Linearizing the forces around the equilibrium gives a matrix whose eigenvectors are the mode shapes and whose eigenvalues are the squared mode frequencies. In units of the axial frequency, N=2 gives 1 and sqrt(3), and N=3 gives 1, sqrt(3) and sqrt(29/5), about 2.41. The center of mass mode always has the axial frequency because the Coulomb forces between the ions cancel when all move together. The radial modes have a similar structure, with the center of mass mode at the radial frequency and the others below it. Each mode m has a Lamb-Dicke parameter for each ion that sets how strongly a beam couples that ion to the mode, about 0.1 for the 355 nm pair at 1 MHz.",
    mathematics:
      "Axial force matrix in units of m w_z^2: K_ii = 1 + 2 sum over j not equal to i of 1/|u_i - u_j|^3, and K_ij = -2 / |u_i - u_j|^3. Mode frequencies are the square roots of the eigenvalues of K, in units of w_z.",
    quantities: [
      { label: "Center of mass mode (axial)", value: "1", unit: "w_z", class: "typical", note: "Always at the trap frequency." },
      { label: "Breathing mode, 2 ions", value: "1.73", unit: "w_z", class: "typical", note: "The square root of 3." },
      { label: "Third mode, 3 ions", value: "2.41", unit: "w_z", class: "typical", note: "The square root of 29/5." },
      { label: "Lamb-Dicke parameter, 355 nm Raman pair", value: "about 0.1", class: "approximate", note: "For 171Yb+ at 1 MHz." },
    ],
    simplifiedModel:
      "Ions are point charges in a harmonic axial trap and the radial trap is the harmonic pseudopotential; micromotion is not modeled in the mode solver.",
  },

  "cooling-beam": {
    tagline: "A 369.5 nm ultraviolet laser, invisible, tuned just below resonance to slow the ions.",
    summary:
      "The cooling beam is ultraviolet light at 369.5 nm that the eye cannot see (the 3D scene draws it in a stylized color). It is tuned a little below the S to P transition of 171Yb+, so an ion moving toward the beam sees it shifted closer to resonance and scatters more. Each scattered photon removes a bit of motion. The Doppler limit is about 470 µK, which is about 10 quanta of motion at 1 MHz.",
    why: "Ions arrive hot, and every move and every gate heats them. A gate needs the motion to be well below one quantum of the Lamb-Dicke size, so the machine must cool constantly: first by Doppler cooling and then by sideband or EIT cooling.",
    whatBreaks:
      "If the beam drifts to the blue side of resonance, it heats the ions and they boil out of the trap. If its power or detuning is wrong, the ions are warmer than expected, and the operator sees dim, blurred fluorescence and poor gate fidelity.",
    engineering:
      "The 369.5 nm light is made by frequency-doubling a 739 nm laser or by a UV diode, and is locked to a reference within a fraction of the 19.6 MHz linewidth. For 171Yb+, an electro-optic modulator adds sidebands at 2.1 GHz and 14.7 GHz so that the ion does not fall into the F=0 level and go dark, and a separate 935 nm infrared laser (invisible) empties the D level. The beam must have a component along all three axes of motion, so it is usually sent in at an angle to the trap axis. The same beam is used for state detection and for optical pumping. Calcium ions use 397 nm light with a 22.4 MHz linewidth instead.",
    physics:
      "A moving ion sees the light Doppler shifted by k v, so a red-detuned beam is scattered more strongly by an ion moving toward it, and the net force opposes the motion. Heating arises from the random direction of each emitted photon. The balance of cooling and heating gives a minimum temperature of hbar Gamma / (2 kB), reached at a detuning of half the linewidth below resonance (about 9.8 MHz for Gamma = 2 pi x 19.6 MHz). Beyond that limit, sideband cooling and EIT cooling reach a mean phonon number near 0.1 or lower, which is close to the motional ground state.",
    mathematics:
      "Scattering rate R = (Gamma / 2) s / (1 + s + (2 delta / Gamma)^2), where Gamma is the decay rate, s the saturation parameter and delta the detuning. Doppler limit T = hbar Gamma / (2 kB). Mean phonon number at the limit is about Gamma / (2 w), where w is the mode frequency.",
    quantities: [
      { label: "Wavelength", value: "369.5", unit: "nm", class: "typical", note: "Ultraviolet, invisible.", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Linewidth", value: "19.6", unit: "MHz", class: "typical", source: "data/species.ts" },
      { label: "Detuning (default model)", value: "-0.6", unit: "linewidths", class: "illustrative", note: "About 12 MHz below resonance. The optimum is -0.5." },
      { label: "Doppler limit", value: "470", unit: "µK", class: "typical", note: "About 10 quanta at 1 MHz." },
    ],
    simplifiedModel:
      "The ion is a three-level system with the hyperfine structure collapsed, and cooling is the standard one-dimensional two-beam model; sideband and EIT cooling are reduced to a single rate equation for one mode.",
  },

  "raman-beams": {
    tagline: "Two 355 nm ultraviolet beams, invisible, whose difference frequency flips the qubit.",
    summary:
      "Two ultraviolet beams at 355 nm (invisible in reality) cross at 90 degrees on the ions. Their frequencies differ by 12.6428 GHz, the qubit splitting, so together they drive the qubit through a virtual level without exciting the atom. Because the two beams point in different directions, they also give the ion a momentum kick along the trap axis, which is what lets them act on the motion for the two-qubit gate.",
    why: "A microwave field can rotate the qubit but cannot couple it to motion or address a single ion. Two focused beams do both, which gives single-qubit gates on chosen ions and the two-qubit gate between ions.",
    whatBreaks:
      "Intensity noise and beam pointing drift change the Rabi frequency and the entangling angle, and phase noise between the two beams blurs the gate. The operator sees falling fidelity in a Rabi flop or in a Bell state, and slow drifts that need recalibration.",
    engineering:
      "One mode-locked pulsed laser at 355 nm with a repetition rate of the order of 100 MHz can provide both frequencies, since pairs of comb teeth differ by a multiple of the repetition rate (Hayes et al., PRL 104, 140501 (2010)). Acousto-optic modulators shift and switch the beams, and the pair is arranged so the difference wave vector lies along the trap axis. The gate is a bichromatic drive with two tones, one above and one below the carrier by delta from a motional sideband. The beams are detuned about 33 THz from the 369.5 nm excited state, which keeps the spontaneous scattering low. The default two-qubit gate takes 30 µs.",
    physics:
      "For a Molmer-Sorensen gate the bichromatic drive produces a spin-dependent force on the mode. The motion traces a loop in phase space that closes at tau = 2 pi / delta, where delta is the detuning from the sideband, and the area of the loop gives the spins a phase. The entangling angle chi reaches pi/4 when the coupling g equals delta / 4, which makes a maximally entangling gate. The coupling is g = eta Omega / 2, where eta is the Lamb-Dicke parameter and Omega the Rabi frequency of each tone. All modes take part, but modes far from the drive give only small, closed loops.",
    mathematics:
      "Loop closes at tau = 2 pi / delta. Entangling angle chi = 2 g1 g2 (delta tau - sin(delta tau)) / delta^2, which is 4 pi g1 g2 / delta^2 at tau, and equals pi/4 when g1 = g2 = delta / 4. Lamb-Dicke parameter eta = dk sqrt(hbar / (2 m w)), where dk is the difference wave vector along the axis and w the mode frequency.",
    quantities: [
      { label: "Wavelength", value: "355", unit: "nm", class: "typical", note: "Ultraviolet, invisible." },
      { label: "Difference frequency", value: "12.6428", unit: "GHz", class: "typical", note: "The 171Yb+ clock splitting.", source: "data/species.ts" },
      { label: "Detuning from the excited state", value: "33", unit: "THz", class: "typical", source: "config/defaults.ts RAMAN.detuningHz" },
      { label: "Two-qubit gate time", value: "30", unit: "µs", class: "typical", source: "Ballance et al., PRL 117, 060504 (2016)" },
    ],
    simplifiedModel:
      "The gate model treats all modes exactly in the interaction picture, with a thermal motional state; carrier and off-resonant couplings, Lamb-Dicke nonlinearity and laser noise are not in the gate itself, and heating is applied as random kicks.",
  },

  "addressing-beam": {
    tagline: "A tightly focused beam, steered to one ion at a time, so one qubit is acted on.",
    summary:
      "The addressing beam is a Raman beam focused to a waist of about 1 to 2 micrometers (1.8 µm by default) and steered onto one ion at a time by an acousto-optic deflector (AOD). The ions are about 4 µm apart, so most of the light falls on the target and only a small amount reaches its neighbors. This is how a gate on one qubit leaves the others alone.",
    why: "A circuit needs gates on chosen qubits, not on the whole chain. Without a way to aim the light, every ion in the beam would be rotated together.",
    whatBreaks:
      "A beam that drifts or has a wide focus puts light on the neighbors, which is called crosstalk, and it shows as errors on idle qubits when another qubit is driven. Pointing drift of a fraction of a micrometer is visible as a changing Rabi frequency on the target ion.",
    engineering:
      "An AOD deflects the beam by a few milliradians as the RF drive frequency is changed, and several frequencies together can address several ions at once. A high-NA objective focuses the light to a waist of 1 to 2 µm, and the focusing lens aberrations must be kept small enough to avoid broad wings. The spacing of the ions is matched to the beam by choosing the axial frequency, because lower frequencies spread the ions more. Individual addressing with a 5-ion Yb+ chain was used in Debnath et al., Nature 536, 63 (2016).",
    physics:
      "A Gaussian beam of waist w has an amplitude that falls with distance d from its axis as exp(-d^2 / w^2), and the intensity falls as exp(-2 d^2 / w^2). With a spacing d of 4 µm and a waist w of 1.8 µm the ratio d / w is about 2.2, so the field at the neighbor is under 1 percent of the peak and the intensity is about 5 x 10^-5. Smaller waist reduces the crosstalk steeply but needs a better objective. The residual field on a neighbor adds a small error to its state during each gate.",
    mathematics:
      "Amplitude at the neighbor, relative to the target: rho = exp(-(d / w)^2), where d is the ion spacing and w the beam waist. The infidelity added per neighbor scales as (rho pi / 4)^2.",
    quantities: [
      { label: "Beam waist (default)", value: "1.8", unit: "µm", class: "illustrative", source: "config/defaults.ts NOISE.beamWaist" },
      { label: "Typical waist range", value: "1 to 2", unit: "µm", class: "typical" },
      { label: "Crosstalk amplitude at d / w = 2.2", value: "under 1", unit: "percent", class: "approximate" },
    ],
    simplifiedModel:
      "The error budget adds each mechanism as an independent term to first order; crosstalk uses a Gaussian beam profile and counts two neighbors.",
  },

  "collection-optics": {
    tagline: "A high-NA lens that collects the ion's fluorescence onto a detector.",
    summary:
      "To read a qubit, the 369.5 nm cycling light (ultraviolet, invisible) is shone on the ions for a few hundred microseconds. The bright state scatters about 10^7 photons per second, but the lens catches only a few percent, and the detector counts a fraction of those. In the default model that is 80,000 counts per second for a bright ion against 400 for a dark one, so a 300 µs window gives about 24 counts versus 0.1.",
    why: "The qubit state is not directly visible. Fluorescence turns it into a count of photons: a bright ion scatters light and a dark one does not, so the state can be read out by a threshold.",
    whatBreaks:
      "A misaligned or dirty lens, laser scatter from surfaces, or a noisy detector reduces the gap between bright and dark counts, and so raises the readout error. The operator sees overlapping bright and dark histograms and a lower measured fidelity.",
    engineering:
      "The objective has a numerical aperture of about 0.4 to 0.6, which collects 4 to 10 percent of the light that is emitted over all directions, and each lens, window and filter surface takes a bit more. The light goes to a photomultiplier tube (PMT) array, or to an EMCCD camera that can image each ion separately. The detection window is 300 µs by default. The trade-off is that a longer window gives a cleaner count but allows the ion to be pumped out of its state during the readout. The viewport and the objective must be anti-reflection coated for 369.5 nm.",
    physics:
      "A bright ion scatters up to about Gamma / 2 photons per second, which for 19.6 MHz is about 6 x 10^7, and in practice about 10^7 at moderate saturation. The photons arrive at random, so the count in a window follows a Poisson distribution with a mean of rate times time. The error is the overlap of the bright and dark distributions plus the chance that the ion changes state during the window by off-resonant pumping: at the default 20 per second from dark to bright and 5 per second from bright to dark, that is about 0.6 and 0.15 percent over 300 µs.",
    mathematics:
      "Counts follow P(n) = mu^n exp(-mu) / n!, where mu is the mean count: mu_bright = bright rate x window, mu_dark = dark rate x window. Geometric collection fraction = (1 - sqrt(1 - NA^2)) / 2, where NA is the numerical aperture of the lens.",
    quantities: [
      { label: "Numerical aperture", value: "0.4 to 0.6", class: "typical" },
      { label: "Detected rate, bright ion (default)", value: "80,000", unit: "counts/s", class: "illustrative", source: "config/defaults.ts DETECTION" },
      { label: "Dark count rate (default)", value: "400", unit: "counts/s", class: "illustrative" },
      { label: "Detection window (default)", value: "300", unit: "µs", class: "typical" },
    ],
    simplifiedModel:
      "The camera noise is a Gaussian approximation with an excess noise factor of 2 (EMCCD); the PMT is a plain Poisson counter.",
  },

  // -------------------------------------------------------------------- atom
  "ion-atom": {
    tagline: "A single 171Yb+ ion: one electron in a few levels, and the lasers that connect them.",
    summary:
      "The qubit is stored in the 171Yb+ ground state, 2S1/2, which splits into F=0 and F=1 by 12.6428 GHz. A 369.5 nm ultraviolet laser (invisible) connects it to the excited 2P1/2 level, which lives 8.1 ns, and a 935.2 nm infrared laser (invisible) rescues the ion from the long-lived 2D3/2 level. Each of the lasers has a role, and the level diagram shows which.",
    why: "A usable qubit needs a pair of states that live long, a transition that scatters many photons for detection and cooling, and a way to prepare a known state. 171Yb+ has all three with lasers that are practical to build.",
    whatBreaks:
      "If any laser is missing or off resonance, the ion stops cycling: with no repump it goes dark in tens of microseconds of cooling light, and with no pumping the state is not initialized. The operator sees the fluorescence disappear or the starting state become random.",
    engineering:
      "The mass is 170.936 amu and the nuclear spin 1/2. The levels used are 2S1/2 (qubit), 2P1/2 at 27062 cm^-1 (cooling and detection), and 2D3/2 (a dark level to repump). The same hardware is used with other ions: calcium, for instance, uses 397 nm, 866 nm and 854 nm light and a 729 nm optical qubit. The 171Yb+ choice makes many gates possible with one mode-locked laser or with a microwave horn. The hyperfine structure adds some complexity, because sidebands on the cooling and repump lasers are needed to close every cycle.",
    physics:
      "The ground state has two hyperfine levels, F=0 and F=1, split by the interaction of the electron with the nuclear spin of one half. The clock states F=0 and F=1 (both with mF=0) have a transition frequency that depends on the magnetic field only in second order, at 310.8 Hz per gauss squared. From the excited 2P1/2 level the ion decays 99.5 percent of the time to 2S1/2 and 0.5 percent to 2D3/2, which has a lifetime of 52.7 ms. The selection rules for the F=1 to F'=0 line make a closed cycle, so the ion scatters photons without changing state.",
    quantities: [
      { label: "Qubit splitting", value: "12.6428", unit: "GHz", class: "typical", note: "2S1/2 F=0 to F=1.", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Cooling wavelength and linewidth", value: "369.5 nm, 19.6 MHz", class: "typical", note: "Ultraviolet, invisible." },
      { label: "Repump wavelength", value: "935.2", unit: "nm", class: "typical", note: "Infrared, invisible." },
      { label: "2D3/2 lifetime", value: "52.7", unit: "ms", class: "typical" },
    ],
  },

  "qubit-states": {
    tagline: "Two hyperfine levels of the ground state, 12.6428 GHz apart, that make up the qubit.",
    summary:
      "The qubit is the pair 2S1/2 F=0, mF=0 (called 0) and F=1, mF=0 (called 1). They differ in energy by 12.6428 GHz, and because both have mF=0, the energy gap depends on the magnetic field only in second order: 310.8 Hz per gauss squared. The state 1 is bright under detection light and the state 0 is dark. The bloch widget shows a single qubit state on the Bloch sphere.",
    why: "The qubit must hold a superposition for much longer than a gate takes. A state insensitive to the magnetic field at first order is protected from the main noise source of the lab, and gives long coherence times.",
    whatBreaks:
      "Magnetic field noise dephases the superposition: at 5 gauss the field-dependent shift is about 7.8 kHz, and noise on it makes the Ramsey fringes decay. Leakage to the other Zeeman levels, or errors in pumping, show up as a state-preparation error of about 10^-3.",
    engineering:
      "A quantization field of a few gauss (default 5 G) sets the axis and splits the unwanted mF=±1 levels away by about 1.4 MHz per gauss. The apparatus is shielded or the field is actively stabilized so that its noise at the 10 micro-gauss level or below does not matter. Coherence times from seconds to minutes have been reached with dynamical decoupling (Wang et al., Nature Photonics 11, 646 (2017)). The state is prepared by optical pumping and read out by fluorescence. In 40Ca+ the qubit is different: S1/2 and the long-lived D5/2 level, 729 nm apart, which sets a limit of about 1.2 s on the coherence.",
    physics:
      "Any pair of states makes a two-level system whose state is a point on the Bloch sphere: the poles are 0 and 1, and the equator are equal superpositions. A resonant field of Rabi frequency Omega rotates the point about an axis in the equator at the angle Omega t. With a detuning delta the axis tips toward the pole and the rotation rate becomes sqrt(Omega^2 + delta^2). The energy gap for the clock states shifts as 310.8 Hz per gauss squared times B squared.",
    mathematics:
      "Rotation at rate W = sqrt(Omega^2 + delta^2), where Omega is the Rabi frequency and delta the detuning. Probability of the upper state P = (Omega^2 / W^2) sin^2(W t / 2). Clock shift = 310.8 Hz/G^2 x B^2, where B is the field in gauss.",
    quantities: [
      { label: "Qubit splitting", value: "12.6428", unit: "GHz", class: "typical", source: "data/species.ts" },
      { label: "Field sensitivity of the clock states", value: "310.8", unit: "Hz/G²", class: "typical", note: "Second order." },
      { label: "Field sensitivity of mF=±1", value: "1.4", unit: "MHz/G", class: "typical", note: "First order." },
      { label: "Quantization field (default)", value: "5", unit: "G", class: "illustrative" },
    ],
    simplifiedModel:
      "The Bloch widget treats a single two-level system under a resonant or detuned drive, with dephasing as a decay rate; the rest of the atom is left out.",
  },

  "excited-state": {
    tagline: "The 2P1/2 level, which lives 8.1 ns and is the working level of cooling and detection.",
    summary:
      "The 2P1/2 level is where the ion goes when it absorbs a 369.5 nm photon (ultraviolet, invisible). It decays in about 8.1 ns, which is a linewidth of 19.6 MHz, and in 99.5 percent of decays it returns to 2S1/2. The other 0.5 percent go to 2D3/2, a long-lived dark level. This cycle of absorb and emit, repeated about 10^7 times per second, is the source of the fluorescence and of laser cooling.",
    why: "Cooling and state readout both need a transition that can scatter a large number of photons quickly. A short-lived excited state with a closed decay gives that.",
    whatBreaks:
      "Off-resonant excitation of the F=1 level of 2P1/2 lets the ion fall into the F=0 ground level, which is dark, and a decay to 2D3/2 stops the cycle until the repump fixes it. The operator sees fluorescence that switches off at random: telegraph-like dark periods.",
    engineering:
      "The 2P1/2 level has two hyperfine levels, F'=0 and F'=1, split by 2.105 GHz. The cooling laser is set on F=1 to F'=0, which can only decay back to F=1, so the cycle is closed. Sidebands of 2.1 GHz and 14.7 GHz are put on the beam to pump and repump through F'=1. A different species has a different excited state: 40Ca+ has a 22.4 MHz 2P1/2 level at 397 nm, but 6.5 percent of its decays go to the D level.",
    physics:
      "The scattering rate of a two-level atom saturates at half the decay rate, Gamma / 2, for strong driving. Here that means about 6 x 10^7 photons per second at most, and about 10^7 at moderate saturation. The light's red detuning makes the force on a moving ion depend on its velocity, and the minimum temperature is hbar Gamma / (2 kB) at a detuning of Gamma / 2. The branching ratio of 1 in 200 to the D level sets how often the repump must act: at 10^7 scatters per second, an ion would enter the dark level about every 20 µs.",
    mathematics:
      "Scattering rate R = (Gamma / 2) s / (1 + s + (2 delta / Gamma)^2), with s the saturation parameter and delta the detuning. Lifetime = 1 / Gamma, so 8.1 ns gives Gamma = 1.2 x 10^8 per second, which is 2 pi x 19.6 MHz.",
    quantities: [
      { label: "Lifetime", value: "8.1", unit: "ns", class: "typical", source: "data/species.ts" },
      { label: "Linewidth", value: "19.6", unit: "MHz", class: "typical" },
      { label: "Decay to 2S1/2 / to 2D3/2", value: "99.5 / 0.5", unit: "percent", class: "typical", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Hyperfine splitting of 2P1/2", value: "2.105", unit: "GHz", class: "typical" },
    ],
    simplifiedModel:
      "The ion is a three-level system with the hyperfine structure collapsed, and the sidebands that keep the F=0 level coupled are assumed present.",
  },

  "metastable-state": {
    tagline: "The 2D3/2 level, a dark state with a 52.7 ms lifetime that needs a repump laser.",
    summary:
      "About one in 200 decays of the excited state lands in 2D3/2 instead of the ground state. That level lives 52.7 ms and the cooling laser does not touch it, so the ion goes dark. A 935.2 nm infrared laser (invisible) lifts it out to a short-lived level that decays back to 2S1/2. There is also a still longer-lived 2F7/2 level that is rarely reached.",
    why: "Without a repump, an ion in the cycling transition would be lost to the dark level in tens of microseconds of illumination, and cooling and readout would not work.",
    whatBreaks:
      "If the repump laser is off, unlocked or misaligned, the fluorescence disappears and the ion looks dark whatever its qubit state, which is a failure of readout. If the ion falls into 2F7/2 by a collision, it stays dark for years unless cleared by a 638 nm laser (visible, red).",
    engineering:
      "The 935.2 nm laser is a diode, locked to a wavemeter or a cavity, with a 3.07 GHz sideband from a modulator to reach both hyperfine levels of 2D3/2. It is combined with the cooling beam on the same path. The line it drives is 4.2 MHz wide, so the repump does not need to be very strong, but must be on at all times during cooling and detection. The default model returns the ion at an effective rate of 2 x 10^7 per second. Calcium has two D levels, so it needs both an 866 nm repump and an 854 nm quench.",
    physics:
      "A transition from P1/2 to D3/2 is a dipole transition and fast, but a transition from D3/2 down to S1/2 is electric quadrupole, which is why the lifetime is so long, 52.7 ms. The repump uses a different dipole transition from D3/2 up to the 3[3/2]1/2 level, from which the ion decays back to S1/2 in about 37 ns. The ion population in D3/2 in steady state is about the rate in (0.5 percent of the scattering rate) divided by the rate out (repump).",
    quantities: [
      { label: "2D3/2 lifetime", value: "52.7", unit: "ms", class: "typical", source: "Safronova and Safronova, PRA 83, 012503 (2011)" },
      { label: "Repump wavelength", value: "935.2", unit: "nm", class: "typical", note: "Infrared, invisible." },
      { label: "Branching of 2P1/2 into 2D3/2", value: "0.5", unit: "percent", class: "typical" },
    ],
  },

  "cooling-transition": {
    tagline: "The cycling line from 2S1/2 F=1 to 2P1/2 F'=0, for cooling and qubit readout.",
    summary:
      "This is the 369.5 nm line (ultraviolet, invisible) with a 19.6 MHz linewidth. From F=1 the light can only excite F'=0, which can only decay back to F=1, so the ion cycles and scatters millions of photons each second. F=0 is about 12.6 GHz off resonance and stays dark, which is how the two qubit states are told apart.",
    why: "Cooling and detection share one transition because both need a fast scatter, and it is only the detuning and the duration that differ: red-detuned for cooling, on resonance for a few hundred microseconds for detection.",
    whatBreaks:
      "If the laser frequency drifts by a few MHz, cooling gets worse and the bright rate falls, so the bright and dark distributions overlap more. The operator sees counts dropping slowly during the day and a gradual rise in readout error.",
    engineering:
      "The 369.5 nm light is locked within a small fraction of 19.6 MHz of the line and switched by acousto-optic modulators. A 14.7 GHz sideband is added to keep the F=0 level coupled during cooling, which is the transition from F=0 to F'=1. During detection that sideband is turned off, so that F=0 stays dark. Calcium's equivalent is the 397 nm S1/2 to P1/2 line, with a 22.4 MHz linewidth, and a single dipole transition: the detected state is S1/2 and the dark state is the shelved D5/2.",
    physics:
      "Selection rules for the F=1 to F'=0 line allow only a decay to F=1, so the cycle has no leaks to F=0 apart from off-resonant excitation, which is rare, at about 5 to 20 per second in the default model. The scattering rate at saturation is Gamma / 2. Detection takes the count in a window and decides bright or dark by a threshold.",
    quantities: [
      { label: "Wavelength", value: "369.5", unit: "nm", class: "typical", note: "Ultraviolet, invisible." },
      { label: "Linewidth", value: "19.6", unit: "MHz", class: "typical", source: "data/species.ts" },
      { label: "Ca+ equivalent", value: "397 nm, 22.4 MHz", class: "typical" },
    ],
  },

  "repump-transition": {
    tagline: "A 935.2 nm infrared line from 2D3/2 that returns the ion to the cycle.",
    summary:
      "This transition lifts the ion from the dark 2D3/2 level to a short-lived level (3[3/2]1/2) that decays back to 2S1/2 within about 37 ns. The light is infrared, 935.2 nm, and invisible in reality. About one in 200 excitations from the cooling line ends up in 2D3/2, so the repump has to be running whenever the cooling light is.",
    why: "It closes the cycle. Without it the ion would be lost to the dark level within tens of microseconds of cooling or detection light, and the fluorescence would stop.",
    whatBreaks:
      "A repump laser that is off resonance gives dark periods and a lower bright rate in readout. The operator sees the fluorescence flickering, and a long-lived dark ion that comes back after tens of milliseconds.",
    engineering:
      "The 935.2 nm laser is a diode, locked to a reference, and a 3.07 GHz sideband covers both hyperfine levels of 2D3/2, which are 0.86 GHz apart. It is combined with the cooling light on one path. The transition is about 4.2 MHz wide, so it is easy to saturate. In calcium the equivalent is an 866 nm laser (infrared, invisible) from D3/2 to P1/2, because 6.5 percent of the P1/2 decays go to D3/2, and an 854 nm laser (infrared, invisible) empties D5/2.",
    physics:
      "The population in the dark level rises at a rate of 0.5 percent of the photon scattering rate and is emptied at the repump rate, so for a repump fast compared with the scattering the dark fraction stays well under 1 percent. In the default model the repump returns the ion at an effective 2 x 10^7 per second. A weak repump lets the dark fraction grow and the fluorescence falls proportionally.",
    quantities: [
      { label: "Wavelength", value: "935.2", unit: "nm", class: "typical", note: "Infrared, invisible.", source: "Olmschenk et al., PRA 76, 052314 (2007)" },
      { label: "Sideband for hyperfine levels", value: "3.07", unit: "GHz", class: "typical" },
      { label: "Ca+ equivalent", value: "866 nm and 854 nm", class: "typical", note: "Infrared, invisible." },
    ],
  },

  "pumping-transition": {
    tagline: "A sideband on the 369.5 nm light that moves the ion into F=0 to start a circuit.",
    summary:
      "To start a computation, every ion must be in the same state, F=0. A 2.1 GHz sideband on the 369.5 nm beam (ultraviolet, invisible) lifts F=1 to F'=1 of the excited state, which can decay to F=0. F=0 has no resonant light, so the ion ends there with about 99.9 percent probability after a few microseconds.",
    why: "A quantum algorithm starts from a known state. Optical pumping gives that state without having to cool the ion into it, and it works for the whole chain at once.",
    whatBreaks:
      "If the sideband is off or the pumping is too short, some ions stay in F=1 and the circuit starts from a wrong state, so the result has a floor of errors. The operator sees a nonzero count for the bright state when it should be dark in a first measurement.",
    engineering:
      "The 2.105 GHz sideband is generated by an electro-optic modulator (EOM) on the cooling beam, with the modulator drive frequency tuned to the F'=1 splitting. The total pumping time is a few microseconds. The state preparation error is limited by off-resonant scatter and by the polarization purity, and errors of about 10^-3 are typical. Calcium has no hyperfine structure for 40Ca, so it is pumped into a chosen Zeeman sublevel by polarized 397 nm light or by the narrow 729 nm line.",
    physics:
      "Optical pumping moves population by repeated absorption and spontaneous emission toward a state that the light no longer excites, a dark state. Here the dark state is F=0, since the sideband and the cycling light do not match its transition frequency. Each cycle has a branching probability of about one third to land there, so a few photons are needed, and the end state is reached with a probability limited by leaks.",
    quantities: [
      { label: "Sideband frequency", value: "2.105", unit: "GHz", class: "typical", note: "F=1 to F'=1 resonance.", source: "data/species.ts" },
      { label: "Pumping fidelity into F=0", value: "about 99.9", unit: "percent", class: "approximate" },
    ],
  },

  "qubit-transition": {
    tagline: "The 12.6428 GHz hyperfine transition between the two qubit states.",
    summary:
      "The qubit transition between F=0 and F=1 can be driven by a microwave field (not light), or by a Raman pair of 355 nm laser beams (ultraviolet, invisible) whose difference frequency matches. The microwave field is simple and very reliable but acts on all ions at once and does not couple to motion. The Raman pair can address one ion and gives a momentum kick.",
    why: "Single-qubit gates are rotations on the Bloch sphere, and they need a field that is resonant with the qubit transition, with a well-controlled phase and duration.",
    whatBreaks:
      "A detuning error or an amplitude error gives a rotation that is off by some angle: the Rabi flop does not reach full contrast. The operator sees a Rabi oscillation that decays, or Ramsey fringes with the wrong period when the frequency or the field has drifted.",
    engineering:
      "A microwave horn near the chamber, fed from a synthesizer at 12.6428 GHz, gives a Rabi frequency of tens to a few hundred kHz: the default is 50 kHz, so a pi pulse takes 10 µs. A Raman pair from the 355 nm laser gives about 500 kHz by default, which is a pi pulse of 1 µs. The microwaves have a long wavelength (about 2.4 cm) so they cannot be focused on one ion. Calcium would use a laser at 729 nm for the qubit transition directly, which is an optical transition with a natural linewidth of 0.14 Hz.",
    physics:
      "A resonant drive rotates the state at the Rabi frequency Omega, so a pulse of length t = pi / Omega flips 0 to 1 completely. A detuned drive rotates more quickly about a tilted axis and gives only partial transfer. Rotations about the z axis come from the phase of the drive, or from waiting, since the clock states pick up a relative phase at the qubit frequency. A microwave field has a wave number too small to change the motion, so the Lamb-Dicke parameter is essentially zero.",
    mathematics:
      "Probability of the upper state P = (Omega^2 / W^2) sin^2(W t / 2), with W = sqrt(Omega^2 + delta^2), where Omega is the Rabi frequency and delta the detuning. A pi pulse has t = pi / Omega, which is 1 / (2 f) for a Rabi frequency of f hertz.",
    quantities: [
      { label: "Qubit frequency", value: "12.6428", unit: "GHz", class: "typical", source: "data/species.ts" },
      { label: "Microwave Rabi frequency (default)", value: "50", unit: "kHz", class: "typical", note: "Pi pulse of 10 µs." },
      { label: "Raman Rabi frequency (default)", value: "500", unit: "kHz", class: "typical", note: "Pi pulse of 1 µs." },
    ],
    simplifiedModel:
      "The Bloch widget treats a single two-level system under a resonant or detuned drive, with dephasing as a decay rate; the rest of the atom is left out.",
  },

  "raman-transition": {
    tagline: "A two-photon transition through a virtual level, 33 THz from the real excited state.",
    summary:
      "Two 355 nm beams (ultraviolet, invisible), whose frequencies differ by 12.6428 GHz, drive the ion from F=0 to F=1 through a virtual level about 33 THz below the 2P1/2 level. One beam takes the ion up toward the virtual level and the other brings it down to the other state. Neither beam alone does anything, and the ion is hardly excited, because the virtual level is far from any real one.",
    why: "It gives a way to drive the qubit with a laser, with the two beams in different directions so the transition also couples to motion. This is the interaction needed for two-qubit gates.",
    whatBreaks:
      "Small imbalance in the two beams or in their phase gives wrong rotations, and some real scattering of photons still happens off the excited state, which resets the ion's state. The operator sees a floor on the single-qubit and two-qubit error that does not improve when the pulse is made longer.",
    engineering:
      "The detuning of 33 THz (355 nm against 369.5 nm) is chosen as a compromise: a larger detuning cuts the scattering error per pulse in proportion to 1 over the detuning, but needs proportionally more laser power to hold the Rabi frequency, because the two-photon Rabi frequency also falls as 1 over the detuning (Ozeri et al., PRA 75, 042329 (2007)). A mode-locked 355 nm laser supplies both beams. Calcium qubits are normally driven on the 729 nm line directly, so no virtual level is needed.",
    physics:
      "In second order perturbation theory, two fields detuned by Delta from the excited state couple the two ground levels at an effective Rabi frequency Omega = g1 g2 / (2 Delta), where g1 and g2 are the single-photon couplings of each beam. The excited state is populated only in proportion to (g / Delta)^2, which makes spontaneous emission small. The difference of the two wavevectors gives the momentum kick, which sets the Lamb-Dicke parameter for each mode.",
    mathematics:
      "Effective Rabi frequency Omega = g1 g2 / (2 Delta), with g1 and g2 the single-beam couplings and Delta the detuning from the excited state. Scattering probability during a pi pulse is proportional to Gamma / Delta, where Gamma is the decay rate of the excited state.",
    quantities: [
      { label: "Detuning from the excited state", value: "33", unit: "THz", class: "typical", source: "config/defaults.ts RAMAN.detuningHz" },
      { label: "Beam difference frequency", value: "12.6428", unit: "GHz", class: "typical" },
      { label: "Beam angle", value: "90", unit: "degrees", class: "typical", note: "Gives a wave vector difference along the trap axis." },
    ],
  },
};
