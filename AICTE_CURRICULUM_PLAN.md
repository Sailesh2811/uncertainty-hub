# AICTE Curriculum Plan: Learn page matches the M.Tech in Quantum Technologies

Drafted 2026-10-29. Goal: `/learn` is organised exactly as the AICTE Model
Curriculum for M.Tech in Quantum Technologies (QTM 01 to 15 plus the suggested
specialisation electives), every syllabus item is taught by a lesson, and each
course cites the curriculum's own references. Q-Path is switched off for now.

Source: `MTECH Quantum Curriculum.pdf` (AICTE with DST, committee chaired by
Prof. Arindam Ghosh, IISc).

---

## Principles

- **A course is still a view over lesson ids.** Lesson ids, content folders,
  levels, progress keys and completion rules do not move. Existing lessons are
  regrouped, never renamed, so nobody loses progress.
- **The curriculum is the table of contents.** Courses carry the AICTE code
  (`QTM 01`), semester, type (core, lab, specialisation elective) and the
  L:T:P credits, and the Learn page groups them by semester.
- **Planned lessons are shown, not faked.** A course lists the syllabus items
  it does not teach yet as "In preparation" rows (`planned` in `courses.js`,
  title and syllabus line only). They are not in the roster, have no content
  JSON, cannot be opened, and count toward nothing. The page therefore matches
  the curriculum on day one and fills in course by course.
- **A course certificate waits for a whole course.** A course with any planned
  row issues no certificate (otherwise the first lesson of a new course would
  certify it).
- **References come from the curriculum.** Each course shows the AICTE
  reference list; new chapters cite the specific sections they follow
  (Griffiths, Shankar, Nielsen and Chuang, Wiseman and Milburn, Gerry and
  Knight, Kittel, Marder, Tinkham, Pathak, Bernstein et al., Schuld and
  Petruccione).
- **Existing purchases keep working.** Course unlocks are stored by the old
  course key. `entitlements.py` keeps a frozen `LEGACY_COURSES` table (old key
  to its lesson list) so a bought course still opens the same lessons.

---

## The new structure

Lessons in **bold** exist today. Lessons in *italics* are new (planned).

### Semester 1 (core)

**QTM 01 Mathematical Methods for Quantum Technologies** (3:1:0, 4 credits, free)
- **complex_numbers**, **vectors_and_kets**, **matrices_and_operators**, **tensor_products**, **probability_for_quantum**
- **differential_equations**: ODEs and initial value problems; free, driven and damped oscillators
- **wave_equation**: PDEs and boundary value problems; the wave equation and EM waves
- **statistics_and_noise**: Gaussian variables, law of large numbers, central limit theorem, Gibbs averages, thermal fluctuations, noise characterisation
- Refs: Kreyszig; Arfken and Weber

**QTM 02 Principles of Quantum Mechanics** (3:1:0)
- **postulates_and_dirac**: the postulates in bra-ket form
- **qubits_states**, **superposition**, **measurement** (the postulates on the smallest system)
- **one_dimensional_potentials**: wells, barriers, tunnelling
- **quantum_harmonic_oscillator**: ladder operators
- **approximation_methods**: perturbation theory and the variational method
- **angular_momentum_and_spin**: angular momentum algebra, spin half
- **identical_particles**: bosons and fermions
- **density_matrices**: density operator and mixed states
- **open_quantum_systems**: limits of closed systems, Lindblad basics
- **entanglement**, **bell_inequalities**: foundations
- Refs: Griffiths 3e; Shankar 2e; Manenti and Motta; Nielsen and Chuang; Pathak

**QTM 03 Overview of Quantum Technologies** (seminar): a short orientation
course tied to the four verticals, *four_verticals_tour* (computation,
communication, sensing, materials) linking to each course and lab.

**QTM 04 Classical and Quantum Information Theory** (3:1:0)
- **shannon_entropy**: information entropy
- **channel_coding**: noiseless and noisy channel encoding
- **quantum_entropy**: von Neumann entropy
- **distance_measures**
- **entanglement_measures**
- **quantum_channels**
- **quantum_channel_capacity**
- **quantum_networking**: classical and quantum networks
- Refs: Manenti and Motta; Nielsen and Chuang; Pathak

**QTM 05 Programming for Quantum Technologies** (lab)
- **python_and_algorithms**: data structures, sorting, searching in Python
- **qasm_and_qiskit**: OpenQASM and Qiskit
- **qutip_simulations**: closed and open systems in QuTiP
- **cirq_and_pennylane**: the other frameworks; Julia and CUDA-Q noted
- Needs: QuTiP, Cirq and PennyLane on the executor allowlist
- Refs: Qiskit Textbook; CUDA-Q docs; Python tutorial; Downey

**QTM 06 Quantum Technology Lab 1** (lab, virtual)
- **electronics_for_quantum**: logic, RLC filters and Q factor, op amps
- **experiments_showing_quantum**: Franck-Hertz, photoelectric effect, Balmer lines, Compton, band gap
- **optical_bench**: beam splitters, wave plates, gratings, Michelson and Mach-Zehnder interferometers
- Refs: Boylestad; Lipson; Saleh and Teich

**QTM 07 Technical Communication**: no lessons. The page states the course is
run by the institution and links the Notebook as the place to write.

### Semester 2 (core)

**QTM 08 Introduction to Quantum Sensing** (3:1:0)
- ***classical_sensing_and_noise***: photodetection; Johnson, telegraph and 1/f noise
- **quantum_limits**: Fisher information, classical and quantum Cramér-Rao bounds
- ***quantum_measurement_theory***: projective, POVM, weak continuous, error-disturbance, SQL, QND
- ***states_of_light***: Fock, coherent and squeezed states
- ***phase_space_and_tomography***: Wigner, P and Husimi Q functions, tomography
- ***quantum_photodetection***: square-law and linear detectors, homodyne quadratures
- **ramsey_interferometry**, **entangled_probes**, **sensors_in_the_field**: single-photon, entanglement, atomic and spin sensing
- Refs: Wiseman and Milburn; Braginsky and Khalili; Manenti and Motta

**QTM 09 Introduction to Quantum Materials** (3:1:0)
- **band_theory**: metals, semiconductors, insulators; semiconductor devices for QT
- **correlated_systems_and_magnetism**: para- and ferromagnetism, Hall effect, magnetoresistance, Faraday and Kerr
- **superconductivity**: BCS, Ginzburg-Landau, DC and AC Josephson effects, superconducting devices
- **two_dimensional_materials**: graphene, TMDs
- **topological_matter**: topology basics, Berry phase, Aharonov-Bohm effect, topological phases
- **material_growth**: MBE, CVD and MOVPE, PLD, crystal growth
- Refs: Marder 2e; Tinkham

**QTM 10 Introduction to Quantum Computation** (3:1:0). Our deepest subject,
so it is five separate courses, QTM 10.1 to 10.5 (owner's decision,
2026-10-29), each with its own certificate:
- 10.1 Qubits and gates: **single_gates**, **multi_qubit_system**, **gate_decomposition** (universality, Solovay-Kitaev)
- 10.2 Physical qubits: **qubit_modalities**, **superconducting_chip**, **trapped_ions_and_atoms**, **diamond_and_spin_qubits** (quantum dots added), **cryogenics_and_control**
- 10.3 Computation and complexity: **turing_machines_and_reversibility**, **query_complexity** (Bernstein-Vazirani, Simon), **deutsch_jozsa**, **grovers_algorithm**, **optimality_of_grover**, **complexity_classes**
- 10.4 Fourier and factoring: **qft**, **phase_estimation**, **shors_algorithm**
- 10.5 Near-term and error correction: **vqe**, **qaoa**, **hhl_algorithm**, **noise_model**, **quantum_error_correction**, **surface_code**, **fault_tolerant_quantum_computing**, **nisq_and_roadmap** (advantage claims, roadmaps)
- Refs: Manenti and Motta; Nielsen and Chuang; Pathak; Gaitan; McMahon; Wong

**QTM 11 Introduction to Quantum Communication** (3:1:0)
- **polarisation_optics_and_detectors**: wave plates, PBS, QAM, homodyne and heterodyne, PMTs and APDs
- **superdense_coding**, **quantum_teleportation**
- **quantum_key_distribution** (BB84), **entanglement_based_qkd** (E91, BBM92)
- **more_qkd_protocols**: B92, COW, DPS
- **qkd_in_practice**
- **quantum_memories**
- **quantum_repeaters**
- **quantum_links**: free space, satellite and fibre implementations; the quantum internet
- Refs: Nielsen and Chuang; Pathak

**QTM 12 Quantum Technology Lab 2** (lab)
- **running_on_hardware**, **transpilation_and_routing**, **pulse_level_control**, **benchmarking**
- **rf_and_noise_lab**: IQ modulation, noise spectra, FPGA correlation measurements
- **photon_experiments_lab**: heralded and entangled photons, Hong-Ou-Mandel, Grangier, Bell test, QRNG, BB84 bench
- Refs: Bachor and Ralph

### Semesters 3 and 4

**QTM 13 Industry Seminar**, **QTM 14 Project 1**, **QTM 15 Project 2**: no
lessons. The page links the 29 projects as the project bank.

### Specialisation electives

**Advanced Quantum Algorithms**: **variational_quantum_algorithms**,
**hamiltonian_simulation**, **quantum_chemistry**, **quantum_walks**,
**adiabatic_computing**, **measurement_based_computing**, **dequantization**.
Refs: Nielsen and Chuang; Lipton and Regan; Mermin; Wittek.

**Classical and Quantum-assisted Machine Learning**: **classical_ml_basics**
(regression, classification, SVMs, backpropagation), **neural_networks**
(CNN, RNN, GNN, KNN, generative and agentic AI), **quantum_machine_learning**,
**quantum_kernels_and_qsvm**, **quantum_neural_networks** (QCNN, QRNN, quantum
backpropagation and its use cases). Refs: Bishop; Schuld and Petruccione. **Done 2026-10-30**: four lessons with in-browser JS learners in `lib/ml/`; quantum_machine_learning reviewed as the overview.

**Post-Quantum Cryptography**: **rsa_and_the_quantum_threat**,
**post_quantum_cryptography**, **lattice_cryptography**,
**code_and_hash_cryptography**, **isogeny_and_multivariate**,
**nist_standards_and_attacks**. Refs: Bernstein, Buchmann and Dahmen; Stinson
and Paterson; Stallings. **Done 2026-10-30**: five lessons with toy, labelled-insecure labs in `lib/pqc/`; post_quantum_cryptography reviewed as the overview.

**Quantum Optics**: **field_quantisation**, **optical_coherence** (HBT,
bunching, HOM, coherence functions, operator ordering),
**light_matter_interaction** (Rabi, Jaynes-Cummings), **master_equation** (Fermi
golden rule, Born-Markov Lindblad), **photonic_computing**, **bosonic_codes**.
Refs: Gerry and Knight; Walls and Milburn; Fox; Ficek and Wahiddin; Agarwal. **Done 2026-10-30**: four advance lessons, physics in `lib/optics/`; photonic_computing and bosonic_codes reviewed.

**Solid State Physics**: **crystal_structure** (Bravais lattices, Wigner-Seitz,
reciprocal space, Brillouin zones), **phonons**, **electrons_in_solids** (Drude,
Bloch, density of states). Refs: Kittel; Ashcroft and Mermin; Marder. **Done 2026-10-30**: three lessons in `lib/solid/`, each checked against direct diagonalisation or brute force.

**Optimization Problems**: **linear_programming**, **integer_programming**,
**nonlinear_optimisation**, **optimisation_applications** (portfolio, TSP,
capacity planning, and where QAOA and annealing fit). **Done 2026-10-30**: four lessons in `lib/optimisation/`, exact-fraction LP and IP solvers, honest solver comparison on the capstone's portfolio.

**Optical Communication**: **optical_links**, **transmitters_and_modulation**,
**receivers_and_noise**, **fibres_and_multiplexing**. **Done 2026-10-30**: four lessons in `lib/comm/`.

**Advanced Quantum Algorithms** reviewed 2026-10-30: syllabus review card, honest use cases, cross-links to the ML, Programming and Optimisation lessons, course framing fixed, Further reading added. All seven electives are complete.

Unplaced today, kept as an elective-adjacent extra under Fault Tolerance
in QTM 10.5: **topological_quantum_computing**.

Count: 64 existing lessons regrouped, about 62 new lessons planned.

---

## Phases

**Phase 1: structure (one change, no new content). Done 2026-10-29.**
Deviation from the draft above: the beginner qubit lessons sit in QTM 10.1, not QTM 02 (QTM 10's syllabus opens with qubits versus bits and gates), and QTM 10.4 holds VQE, QAOA and HHL with Fourier and Shor.
1. Q-Path off: remove the nav tab, `/path` redirects to `/learn`, sitemap drops it. Code stays.
2. `courses.js` rewritten to the structure above with `code`, `semester`, `kind`, `ltp`, `credits`, `references`, `modules` (QTM 10 only) and `planned` rows.
3. Learn page groups by semester and electives, shows code, credits, references and planned rows.
4. Mirrors kept equal: `course_certificates.py` (`COURSES`, `SERIAL_CODES`), `entitlements.py` (+ `LEGACY_COURSES`), `CourseArt.jsx`, capstones, `qpath.js` placement tables, `Projects.jsx`, tests.
5. Tests, `check:roster`, `check:bundle`, backend pytest green.

**Phase 2 onward: content, one course at a time**, in this order, each
shipped whole per the lesson Definition of Done in
`COURSE_EXPANSION_PLAN.md`, and each existing lesson in the course reviewed
against its syllabus line and references as it is touched:
1. QTM 02 Principles of QM. **Done 2026-10-29**: seven new lessons (five intermediate, approximation_methods and open_quantum_systems advance; physics in `lib/qm/`), and density_matrices and bell_inequalities audited (Tr(ρA), von Neumann equation, EPR and Bell 1964). QTM 02 now issues its certificate.
2. QTM 01 Mathematical Methods (the three new lessons). **Done 2026-10-29**: differential_equations, wave_equation, statistics_and_noise written (beginner level, free, prelude), and the five older lessons audited against the syllabus (Argand plane, completeness and Gram-Schmidt, functions of a matrix and e^{-iHt}, Further reading on every exit). QTM 01 now issues its certificate.
3. QTM 08 Sensing, then the Quantum Optics elective (they share states of light). **QTM 08 done 2026-10-29**: five new lessons, physics in `lib/sensing/`, one shared quadrature convention (x = (a + a†)/√2, vacuum variance ½, as in the oscillator lesson); the four existing lessons refined; outline reordered so Ramsey precedes Quantum Limits. QTM 08 now issues its certificate.
4. QTM 04 Information Theory. **Done 2026-10-29**: shannon_entropy, channel_coding (intermediate), entanglement_measures, quantum_channel_capacity (advance), physics in `lib/info/`; quantum_entropy, distance_measures, quantum_channels audited (relative entropy and Klein, complementary channel). Outline reordered to channels, distance, entropy, the order the chapters build in. QTM 04 now issues its certificate.
5. QTM 11 Communication. **Done 2026-10-31**: polarisation_optics_and_detectors (intermediate), more_qkd_protocols, quantum_memories, quantum_links (advance), physics in `lib/qcomm/`, sharing the key-rate model in `lib/quantum/qkdPipeline.js`. QTM 11 now issues its certificate.
6. QTM 10 additions. **Done 2026-10-31**: turing_machines_and_reversibility (QTM 10.3, intermediate, `lib/complexity/`) and nisq_and_roadmap (QTM 10.5, advance, `lib/ft/`, reusing the fault tolerance lesson's resource model).
7. QTM 09 Materials, then Solid State Physics. **QTM 09 done 2026-10-30**: six lessons (three intermediate, three advance), physics in `lib/materials/`; superconductivity reads `scMath.js` and `transmonMath.js` so it agrees with Superconducting Chip.
8. QTM 05 Programming. **Done 2026-10-29** (moved ahead at the owner's request): four intermediate code-lab lessons on the shared `CodeExerciseLab`; QuTiP added to the sandbox; in-lesson runs meter as coursework (`lesson` surface).
9. QTM 06 and QTM 12 virtual labs. **QTM 06 done 2026-10-29**: three intermediate lessons whose labs are virtual benches (seeded noisy readings, a readings table copied as CSV, a fit against the accepted value); physics in `lib/lab/`. **QTM 12 done 2026-10-31**: rf_and_noise_lab and photon_experiments_lab (hardware track), physics in `lib/lab/`. With it no course has a lesson in preparation; `PLANNED_LESSONS` is empty and the planned-row tests use made-up fixtures.
10. ML, PQC, Optimisation, Optical Communication electives
