# Course Expansion Plan: 7 courses to 14

Drafted 2026-10-23. Seven new courses, 33 new lessons, 4 new projects, built one
course at a time. The current 7 courses and 31 lessons are not touched except
where Phase 0 says so.

---

## Phase 0: groundwork (do once, before any content)

These are traps in today's code that adding lessons would spring.

1. **Freeze the programme certificate.** `services/mastery.py::required_lessons()`
   scans the content tree, so the moment a new quiz-track JSON lands, every
   existing certificate holder silently loses eligibility (it is recomputed
   on each visit). Replace it with a fixed tuple of the 25 current quiz-track
   ids (`PROGRAMME_LESSONS`), with a test that says why. New courses earn
   their own course certificates instead.
2. **Ship courses whole, never lesson by lesson.** A content JSON is live the
   moment it exists (roster scan, review seeding, tutor context), and a
   course certificate is issued when every lesson listed in the course is
   done, so a one-lesson course gives out a certificate after one lesson.
   Rule: one branch per course (`course/<key>`), merged only when every lesson,
   the capstone and the course entry are done. No draft flag is needed.
3. **Make the course count derived.** `Pricing.jsx:298` says "all seven
   courses". Read `COURSES.length` instead. Grep for any other hard-coded
   count while doing this.
4. **Course checklist test.** Extend `courses.test.js` so that adding a course
   fails until every piece below exists: the `courses.js` entry, the
   `course_certificates.py` `COURSES` + `SERIAL_CODES` entries, the
   `CourseArt.jsx` figure and the capstone workspace.

---

## Definition of done

### Per lesson
- [ ] `backend/content/<level>/<id>.json`. The id matches the file name and the roster. The quiz drills come with their `solution`s (beginner level). Every guided experiment has a `predict` block. No em or en dashes.
- [ ] Roster `lib/lessons.js`, blurb in `lib/learningPath.js`, search copy in `lib/seo.js`
- [ ] Chapter in `components/chapters/<Name>.jsx`, registered in `chapterRegistry.js`, with a colocated `<Name>.test.jsx`
- [ ] Follows the margin-rail layout, with "Try this" goals and predict prompts (lesson polish cycle standard)
- [ ] Physics in a `chapters/figures/<x>Math.js` module whose worked examples are pinned in a test
- [ ] Lab in `components/simulators/`, registered in `SimulationSection.jsx`
- [ ] `npm run check:roster`, `npm test`, `npm run lint`, backend `pytest -q` all green

### Per course
- [ ] `lib/courses.js` entry (intro, needs, after, figure, capstone)
- [ ] `services/course_certificates.py` `COURSES` + a three-letter `SERIAL_CODES` entry
- [ ] `CourseArt.jsx` drawing
- [ ] Capstone project: an existing one, or a new one (`Projects.jsx` + `project_index.py` + `seo.js` + brief JSON + validators)
- [ ] Price check: buyable at the course price via `content_prices` with no change needed (`COURSE_KEYS` is derived)
- [ ] Browser check of `/learn`, one chapter, the certificate page

---

## Build order

The first course is the pilot: it proves the checklist. After it, one course at a time.

| # | Course | Key / serial | Lessons | Capstone | Why this slot |
|---|---|---|---|---|---|
| 1 | Quantum Information Theory | `information` / INF | 5 | `quantum-state-tomography` (**built**) | Biggest conceptual gap; the noisy simulator and `chshGame.js` already exist |
| 2 | Quantum Cryptography and Communication | `crypto` / CRY | 5 | `bb84-quantum-key-distribution` (exists) | Builds on 1 (no-cloning, fidelity); capstone ready |
| 3 | Compiling and Running on Real Hardware | `compiling` / CMP | 5 | **new** `transpile-and-run-on-ibm` | Uses `/api/hardware`, Hardware Weather, the pulse studio |
| 4 | Quantum Sensing and Metrology | `sensing` / SNS | 4 | **new** `ramsey-magnetometer` | Reuses `nvMath.js`, `NvSensorLab` |
| 5 | Mathematical Toolkit | `toolkit` / MTH | 5 | **new** `statevector-simulator-from-scratch` | Funnel course; needs the placement decision below |
| 6 | Quantum Complexity and Algorithms Theory | `complexity` / CPX | 5 | `hhl-linear-systems` (exists) | Theory heavy, few new labs |
| 7 | Alternative Models of Computation | `models` / ALT | 4 | **new** `cluster-state-mbqc` | Most new simulator work; last |

### Pacing within a course
1. Course outline: lesson ids, levels, one-paragraph scope each. The owner approves it.
2. The physics module and its pinned test for lesson 1, then the chapter, then the lab.
3. Repeat for each lesson. **One lesson per working session.**
4. Capstone, course entry, certificate, art.
5. Full test sweep, browser pass, merge.

---

## Lesson lists (levels use the existing five tracks; no new track)

### 1. Quantum Information Theory (outline v2, after an overlap audit)

Existing coverage it builds on, not repeats: `noise_model` shows the Bloch ball
but says "no density matrices" on purpose; `entanglement` part 08 plays the CHSH
game (85% vs 75%); `superdense_coding` part 07 states the Holevo bound; fidelity
is used as a number in teleportation, QEC and networking without definition.

| # | id | Title | Level | Lab (new, `components/simulators/`) |
|---|---|---|---|---|
| 1 | `density_matrices` | Density Matrices: ρ, purity, ensembles that look identical, partial trace of a Bell pair | intermediate | `DensityMatrixLab`: mix states, see ρ and the point in the Bloch ball; trace out one qubit |
| 2 | `quantum_channels` | Channels and Kraus Operators: noise_model's flips as Kraus sets, amplitude damping, the environment picture, no-cloning by linearity | intermediate | `ChannelLab`: apply a channel and watch the sphere squash to an ellipsoid |
| 3 | `distance_measures` | Telling States Apart: trace distance as the best guess (Helstrom), fidelity, why channels only bring states closer | advance | `DistinguishLab`: two states, the best measurement, its success rate |
| 4 | `quantum_entropy` | Entropy: Shannon to von Neumann, entanglement entropy, Schmidt form, the Holevo bound proved | advance | `EntropyLab`: Schmidt coefficient slider, entropy of each side |
| 5 | `bell_inequalities` | Beyond the CHSH Game: the inequality, Tsirelson's 2√2, GHZ all-or-nothing, loopholes and the 2015 tests | advance | extends `chshGame.js`: angle sliders, S up to 2√2 |

Physics module: `lib/quantum/densityMatrix.js` (2x2 and 4x4 complex ρ, partial
trace, Kraus application, trace distance, fidelity, von Neumann entropy) with
worked examples pinned in a test; every lab reads it.

Capstone: **`quantum-state-tomography`, built 2026-10-23** (intermediate, card
2.07 on /projects, the last of the intermediate stage so the free projects did
not move). Brief `backend/content/projects/quantum-state-tomography.json`,
checks `lib/projectWorkspaces/quantum-state-tomography.js`, lab
`TomographyLab.jsx`, numerics `lib/quantum/tomography.js`. Five code steps: one
qubit from exact expectations, three-basis measurement on Aer, nine-setting
Bell tomography, the Smolin-Gambetta-Smith repair plus a 1/√N shot sweep, and a
noisy device (2% CNOT, 3% readout) against the model F = ¼(1 + 3(1−λ)(1−2r)²).
Every solution passes its check and every starter fails it; slowest solution
5.1 s. Lesson hooks the chapters should set up: density matrix and Bloch ball
(lesson 1), depolarizing as a channel (lesson 2), trace distance as the best
guess and fidelity (lesson 3). The lab's Score module and code step 4 use
trace distance, so lesson 3 must define it before the capstone.

Project stages are now explicit sizes (`_STAGE_SIZES` in
`services/entitlements.py`: 6, 7, 6, 6) instead of slices of six, so later
capstones can join a stage; add a new project at the end of its stage.

Course entry: key `information`, serial INF, placed after Protocols (needs
entanglement and teleportation).

### 2. Quantum Cryptography and Communication
| id | Title | Level |
|---|---|---|
| `quantum_key_distribution` | BB84 and Catching an Eavesdropper | intermediate |
| `entanglement_based_qkd` | E91 and Device Independence | advance |
| `qkd_in_practice` | Error Correction, Privacy Amplification, Decoy States | advance |
| `quantum_repeaters` | Entanglement Swapping and Purification | advance |
| `post_quantum_cryptography` | Post-Quantum Cryptography (why Shor forces it) | research |

The existing `quantum_networking` lesson stays in Protocols. Moving a lesson recomputes certificates on both courses, so cross-link to it instead.

### 3. Compiling and Running on Real Hardware
| id | Title | Level |
|---|---|---|
| `gate_decomposition` | Gate Sets and Decomposition (ZYZ, CNOT counts, Solovay-Kitaev) | intermediate |
| `transpilation_and_routing` | Coupling Maps, SWAPs and Heavy Hex | advance |
| `running_on_hardware` | Shots, Readout Mitigation, a Real Run | hardware |
| `pulse_level_control` | Pulses and DRAG | hardware |
| `benchmarking` | RB, XEB and Quantum Volume | advance |

### 4. Quantum Sensing and Metrology
| id | Title | Level |
|---|---|---|
| `ramsey_interferometry` | Ramsey Interferometry | intermediate |
| `quantum_limits` | Standard Quantum Limit, Heisenberg Limit, Fisher Information | advance |
| `entangled_probes` | GHZ Probes and Spin Squeezing | advance |
| `sensors_in_the_field` | NV Magnetometers, Atomic Clocks, Gravimeters | hardware |

### 5. Mathematical Toolkit
| id | Title | Level |
|---|---|---|
| `complex_numbers` | Complex Numbers and Phases | beginner |
| `vectors_and_kets` | Vectors and Dirac Notation | beginner |
| `matrices_and_operators` | Matrices, Unitaries, Eigenvalues | beginner |
| `tensor_products` | Tensor Products | beginner |
| `probability_for_quantum` | Probability for Quantum | beginner |

Numeric drills fit every lesson here (the beginner track is the one with drills).

### 6. Quantum Complexity and Algorithms Theory
| id | Title | Level |
|---|---|---|
| `query_complexity` | Query Complexity: Bernstein-Vazirani and Simon | intermediate |
| `optimality_of_grover` | Lower Bounds and Why Grover Is Optimal | advance |
| `complexity_classes` | BQP, NP and Sampling Hardness | advance |
| `hhl_algorithm` | HHL and Its Fine Print | advance |
| `dequantization` | Dequantization and Honest Baselines | research |

### 7. Alternative Models of Computation
| id | Title | Level |
|---|---|---|
| `measurement_based_computing` | Cluster States and MBQC | advance |
| `adiabatic_computing` | Adiabatic Computing and Annealing | advance |
| `photonic_computing` | Linear Optics, KLM and Boson Sampling | hardware |
| `bosonic_codes` | Cat and GKP Codes | research |

---

## Open decisions (owner)

1. **Where the Mathematical Toolkit sits.** It is beginner level, so it lands
   in the beginner roster. Recommended: append it after `entanglement` as an
   optional refresher, and number the course 0 on `/learn`. Putting it first
   would make it everyone's "next lesson".
2. **Is the Toolkit free?** Recommended yes (add it to `FREE_LESSONS` on both
   sides) as the signup funnel.
3. **Course price.** New courses inherit the current course price
   automatically. Is that right for the smaller 4-lesson courses?
4. ~~**Project stages.**~~ Settled 2026-10-23: uneven stages, each new project
   appended to the end of its level, so `FREE_PROJECTS` never moves.
