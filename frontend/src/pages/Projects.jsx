import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Lock } from 'lucide-react'
import { COURSES } from '../lib/courses.js'
import { getProjectProgress } from '../lib/engagement.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { opensProject, useEntitlements } from '../lib/entitlements.js'
import ContentSearch from '../components/ContentSearch.jsx'
import { tokenize, matches, resultLabel } from '../lib/contentSearch.js'
import Shelf from '../components/Shelf.jsx'
import FilterChips from '../components/FilterChips.jsx'
import { TOOLS } from '../lib/tools.js'
import './Projects.css'

/**
 * Projects — the practicals, set as a schedule.
 *
 * This page used to carry three separate ways to jump between four levels (a
 * hero ladder, a sticky pill nav, and a scroll-spy), difficulty meters that
 * restated the level name, "Live" badges that were true of every card, and 24
 * cards each holding a 90-word paragraph. All of it competed with the one
 * thing a reader is here to do: pick a project.
 *
 * It is now the practical schedule that runs alongside the syllabus on
 * /learn — the same furniture (ruled level bars, mono numbering, serif prose),
 * one contents line instead of three navigations, and each project as a card
 * carrying only what you need to choose it: the opening sentence of the
 * brief, the paper it reproduces (authors and year; the full citation is in
 * the workspace), whether it caps a course on /learn, and, signed in, how far
 * you got. Levels are open sections rather than boxes holding boxes, and the
 * page no longer fades in on scroll: reading surfaces are static.
 */

const LEVELS = [
  {
    key: 'beginner',
    label: 'Beginner',
    level: 1,
    scope:
      'The phenomena themselves, one circuit at a time: superposition harvested as randomness, entanglement tested against a bound it should not be able to beat, and the oracle algorithms that first showed interference doing real work.',
    assumes: 'Basic Python. No quantum background.',
    projects: [
      {
        tag: 'Randomness',
        slug: 'quantum-random-number-generator',
        title: 'Quantum Random Number Generator',
        description:
          'Build a circuit that puts qubits into superposition with Hadamard gates and measures them to harvest true, physically-sourced random bits, then run statistical randomness tests on the output. You will deeply understand superposition, measurement collapse, and the Born rule, and why quantum randomness is fundamentally non-deterministic, unlike a classical pseudo-random seed. Real-world use: cryptographic key/seed generation, Monte Carlo simulation, and provably fair gaming and lotteries.',
        papers: [
          { cite: 'Quantum Random Number Generators by Herrero-Collantes & Garcia-Escartin (2017)', arxiv: '1604.03304' },
        ],
      },
      {
        tag: 'Entanglement',
        slug: 'bell-state-entanglement-chsh',
        title: 'Bell State, Entanglement and the CHSH Game',
        description:
          'Construct the four Bell states, then implement the CHSH game / Bell-inequality test and measure a quantum strategy that beats the classical bound of 2 (up to the Tsirelson bound of about 2.83). You will deeply understand entanglement, non-locality, and why these correlations cannot be explained by any local hidden-variable theory. Real-world use: certifying genuine quantum behaviour in hardware, device-independent randomness, and the foundations of quantum-secure protocols.',
        papers: [
          { cite: 'Bell nonlocality by Brunner et al. (2014)', arxiv: '1303.2849' },
        ],
      },
      {
        tag: 'Search',
        slug: 'grovers-search-unstructured-database',
        title: "Grover's Search on a Tiny Unstructured Database",
        description:
          "Implement Grover's algorithm on a 2-3 qubit search space, building an oracle that marks a target item and an amplitude-amplification (diffusion) operator that boosts its probability. You will deeply understand quantum oracles, amplitude amplification, and the quadratic (square-root) speedup over classical brute-force search. Real-world use: unstructured search, satisfiability (SAT) solving, and accelerating brute-force subroutines inside larger optimization tasks.",
        papers: [
          { cite: 'A fast quantum mechanical algorithm for database search by Grover (1996)', arxiv: 'quant-ph/9605043' },
        ],
      },
      {
        tag: 'Oracles',
        slug: 'deutsch-jozsa-bernstein-vazirani',
        title: 'Deutsch-Jozsa and Bernstein-Vazirani Oracle Algorithms',
        description:
          "Build oracles for the Deutsch-Jozsa problem (decide whether a function is constant or balanced in a single query) and the Bernstein-Vazirani problem (recover a hidden bit-string in one query), then compare against the many classical queries required. You will deeply understand quantum parallelism, phase kickback, and how interference extracts a global property of a function at once. Real-world use: the conceptual blueprint for the oracle-based speedups underlying Shor's and Grover's algorithms.",
        papers: [
          { cite: 'Quantum Algorithms Revisited by Cleve, Ekert, Macchiavello & Mosca (1998)', arxiv: 'quant-ph/9708016' },
        ],
      },
      {
        tag: 'Teleportation',
        slug: 'quantum-teleportation-protocol',
        title: 'Quantum Teleportation Protocol',
        description:
          "Build the three-qubit teleportation circuit, sharing a Bell pair, performing a Bell-basis measurement, sending two classical bits, and applying conditional corrections to reconstruct an unknown state on the receiver's qubit. You will deeply understand entanglement as a resource, the essential role of classical communication, and the no-cloning theorem (the original state is destroyed). Real-world use: quantum repeaters, quantum networks, and moving qubits between modules of a quantum computer.",
        papers: [
          { cite: 'Advances in Quantum Teleportation by Pirandola et al. (2015)', arxiv: '1505.07831' },
        ],
      },
      {
        tag: 'Cryptography',
        slug: 'bb84-quantum-key-distribution',
        title: 'BB84 Quantum Key Distribution Simulation',
        description:
          'Simulate the BB84 protocol, Alice encodes random bits in random bases, Bob measures in random bases, they sift a shared key, and you inject an eavesdropper to watch the error rate spike. You will deeply understand the no-cloning theorem, conjugate bases, and how measurement disturbance turns eavesdropping into a detectable signal. Real-world use: physically secure key exchange for communications, banking, and government/defence links.',
        papers: [
          { cite: 'Quantum cryptography: Public key distribution and coin tossing by Bennett & Brassard (1984/2014)', arxiv: '2003.06557' },
        ],
      },
      {
        tag: 'Simulation',
        slug: 'statevector-simulator-from-scratch',
        title: 'Build a Statevector Simulator from Scratch',
        description:
          'Write the program every quantum simulator starts as. Store a state as a vector of complex amplitudes, apply gates as matrices, lift a one-qubit gate onto any qubit of many with tensor products, add CNOT, measure by sampling the squared amplitudes, and check your simulator against a Bell pair and a GHZ state. Every idea in the Mathematical Toolkit, used once.',
        papers: [
          { cite: 'QuEST and High Performance Simulation of Quantum Computers by Jones, Brown, Bush & Benjamin (2019)', arxiv: '1802.08032' },
        ],
      },
    ],
  },
  {
    key: 'intermediate',
    label: 'Intermediate',
    level: 2,
    scope:
      'Variational methods and the classical problems they are aimed at, chemistry, routing, portfolios, classification, alongside the two algorithms, factoring and phase estimation, that fault-tolerant hardware is being built to run.',
    assumes: 'Gates and circuits, and working knowledge of Qiskit or PennyLane.',
    projects: [
      {
        tag: 'Optimization',
        slug: 'qaoa-maxcut-network-partitioning',
        title: 'QAOA for Max-Cut: Network Partitioning and Logistics',
        description:
          'Implement the Quantum Approximate Optimization Algorithm from scratch for Max-Cut on small graphs (4-8 nodes), encoding the edges as a cost Hamiltonian and tuning the cost/mixer angles with a classical optimizer. You will deeply understand the cost-versus-mixer Hamiltonian structure, the p-layer depth-versus-quality trade-off, and the hybrid quantum-classical optimization loop. Max-Cut maps directly to network design, clustering, VLSI circuit layout, and partitioning workloads across servers.',
        papers: [
          { cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone & Gutmann (2014)', arxiv: '1411.4028' },
        ],
      },
      {
        tag: 'Chemistry',
        slug: 'vqe-ground-state-chemistry',
        title: 'VQE for Ground-State Energy of H2 and LiH (Quantum Chemistry)',
        description:
          'Build a Variational Quantum Eigensolver that prepares a parameterized ansatz, measures the expectation value of a molecular Hamiltonian (mapped to qubits via Jordan-Wigner or Bravyi-Kitaev), and minimizes the energy classically to find the ground state of H2 and LiH. You will master ansatz design, Pauli-term measurement and grouping, and the variational principle on NISQ hardware. This is the workhorse of quantum chemistry, with direct relevance to drug discovery and novel-materials design.',
        papers: [
          { cite: 'A variational eigenvalue solver on a quantum processor by Peruzzo et al. (2014)', arxiv: '1304.3061' },
          { cite: 'Hardware-efficient VQE for Small Molecules and Quantum Magnets by Kandala et al. (2017)', arxiv: '1704.05018' },
        ],
      },
      {
        tag: 'Machine Learning',
        slug: 'quantum-kernel-svm',
        title: 'Quantum Kernel Methods and the Quantum Support Vector Machine',
        description:
          'Construct a quantum feature map that embeds classical data into a high-dimensional Hilbert space, estimate the kernel (state-overlap) matrix on a quantum device, and feed it to a classical SVM to classify a real dataset. You will deeply understand feature maps, kernel estimation via circuit overlaps, and where a quantum advantage in classification might, and might not, appear. The real-world payoff is supervised classification for tasks such as fraud detection and medical diagnostics.',
        papers: [
          { cite: 'Supervised learning with quantum enhanced feature spaces by Havlíček et al. (2019)', arxiv: '1804.11326' },
        ],
      },
      {
        tag: 'Factoring',
        slug: 'shor-factoring-rsa',
        title: "Shor's Algorithm: Factoring 15 and 21, and the Threat to RSA",
        description:
          "Implement Shor's factoring algorithm end-to-end for N = 15 and N = 21: the classical reduction to period-finding, the modular-exponentiation oracle, and the quantum Fourier transform to extract the period. You will deeply understand period-finding, the QFT, and why factoring is exponentially faster on a quantum computer. This is the canonical demonstration of why large-scale quantum computers break RSA, motivating the global move to post-quantum cryptography.",
        papers: [
          { cite: 'Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer by Shor (1995)', arxiv: 'quant-ph/9508027' },
        ],
      },
      {
        tag: 'Phase Estimation',
        slug: 'quantum-phase-estimation-chemistry',
        title: 'Quantum Phase Estimation as a Building Block for Chemistry Energies',
        description:
          "Implement Quantum Phase Estimation to read out the eigenphase of a unitary (for example a controlled time-evolution operator), then apply it to estimate a molecular ground-state energy, the high-accuracy, fault-tolerant alternative to VQE. You will deeply understand controlled-unitary powers, the inverse QFT, the precision-versus-ancilla-qubit trade-off, and QPE's role as the engine inside HHL and quantum-chemistry pipelines. Real uses span precise chemistry energies and linear-systems solvers.",
        papers: [
          { cite: 'Quantum algorithm providing exponential speed increase for finding eigenvalues and eigenvectors by Abrams & Lloyd (1999)', arxiv: 'quant-ph/9807070' },
          { cite: 'Simulated Quantum Computation of Molecular Energies by Aspuru-Guzik et al. (2005)', arxiv: 'quant-ph/0604193' },
        ],
      },
      {
        tag: 'Finance',
        slug: 'portfolio-optimization-quantum-finance',
        title: 'Portfolio Optimization with QAOA / VQE (Quantum Finance)',
        description:
          'Formulate mean-variance portfolio selection as a QUBO (balancing expected return against risk under a budget constraint), then solve it with both QAOA and VQE and benchmark against the exact classical eigensolver. You will deeply understand QUBO/Ising encodings of constrained optimization, penalty terms for budget constraints, and how ansatz depth and entanglement structure affect convergence. This maps directly to asset allocation and risk management in finance.',
        papers: [
          { cite: 'Quantum Computing for Finance: State-of-the-Art and Future Prospects by Egger et al. (2020)', arxiv: '2006.14510' },
          { cite: 'PO-QA: A Framework for Portfolio Optimization using Quantum Algorithms by Zaman et al. (2024)', arxiv: '2407.19857' },
        ],
      },
      {
        tag: 'Characterisation',
        slug: 'quantum-state-tomography',
        title: 'Quantum State Tomography: Rebuild a State from Its Measurements',
        description:
          'Rebuild a density matrix from measurement counts: one qubit from three settings, a Bell pair from nine. Find that a finite number of shots gives an estimate with a negative eigenvalue, repair it with the closest physical state, measure how the error falls with shots, and predict what a noisy device reports from its gate and readout errors. This is how labs check that a chip made the state it was asked to make.',
        papers: [
          { cite: 'Measurement of qubits by James, Kwiat, Munro & White (2001)', arxiv: 'quant-ph/0103121' },
          { cite: 'Efficient Method for Computing the Maximum-Likelihood Quantum State from Measurements with Additive Gaussian Noise by Smolin, Gambetta & Smith (2012)', arxiv: '1106.5458' },
        ],
      },
      {
        tag: 'Sensing',
        slug: 'ramsey-magnetometer',
        title: 'Build a Ramsey Magnetometer from a Diamond Spin',
        description:
          'Turn one nitrogen vacancy spin into a magnetometer. Simulate Ramsey fringes with photon shot noise, watch dephasing shrink them, find the wait time that gives the smallest field error, fit an unknown field from counts, use a spin echo to catch an oscillating field, and compute the sensitivity in tesla per root hertz. This is how diamond sensors image currents in chips and neurons.',
        papers: [
          { cite: 'Quantum sensing by Degen, Reinhard & Cappellaro (2017)', arxiv: '1611.02427' },
          { cite: 'Sensitivity optimization for NV-diamond magnetometry by Barry et al. (2020)', arxiv: '1903.08176' },
        ],
      },
    ],
  },
  {
    key: 'advanced',
    label: 'Advanced',
    level: 3,
    scope:
      'What it takes to get a number you can trust out of imperfect hardware: surface-code decoding, two mitigation pipelines measured against ideal baselines, and the trainability limits that decide whether a variational model scales at all.',
    assumes: 'A VQE or QAOA you built yourself, and comfort reading papers.',
    projects: [
      {
        tag: 'Error Correction',
        slug: 'surface-code-logical-qubit',
        title: 'Build a Logical Qubit with a Surface Code and Measure Its Logical Error Rate',
        description:
          'Implement a small surface code (distance-3, scaling to distance-5) with stabilizer-measurement circuits, decode the syndromes with minimum-weight perfect matching, and empirically measure how the logical error rate scales with code distance and physical error rate. You will internalize the stabilizer formalism, syndrome extraction, the threshold theorem, and why fault tolerance requires physical error rates below threshold. This is the central architecture behind every roadmap to a useful, fault-tolerant quantum computer.',
        papers: [
          { cite: 'Surface codes: Towards practical large-scale quantum computation by Fowler et al. (2012)', arxiv: '1208.0928' },
          { cite: 'Suppressing quantum errors by scaling a surface code logical qubit by Google Quantum AI / Acharya et al. (2022)', arxiv: '2207.06431' },
        ],
      },
      {
        tag: 'Error Mitigation',
        slug: 'error-mitigation-zne-pec',
        title: 'Zero-Noise Extrapolation and Probabilistic Error Cancellation on NISQ Hardware',
        description:
          "Implement two error-mitigation pipelines, zero-noise extrapolation via gate folding / pulse stretching with Richardson extrapolation, and probabilistic error cancellation using an inverse quasi-probability noise model, then benchmark recovered expectation values against noisy and ideal baselines on a real chemistry or magnetism observable. You will deeply understand noise channels, quasi-probability decompositions, and the sampling-overhead cost of mitigation. This is how practitioners extract usable answers from today's pre-fault-tolerant devices.",
        papers: [
          { cite: 'Error mitigation for short-depth quantum circuits by Temme, Bravyi & Gambetta (2017)', arxiv: '1612.02058' },
          { cite: 'Error mitigation extends the computational reach of a noisy quantum processor by Kandala et al. (2019)', arxiv: '1805.04492' },
        ],
      },
      {
        tag: 'Generative QML',
        slug: 'quantum-gan-financial-distributions',
        title: 'Quantum GAN for Loading and Generating Financial Distributions',
        description:
          "Build a quantum generative adversarial network with a parameterized-circuit generator and a (quantum or classical) discriminator, train it adversarially with quantum-computed gradients, and use it to load a target probability distribution into a quantum state, the costly state-preparation step that gates quantum Monte Carlo pricing and risk analysis. You will deeply understand adversarial training dynamics, the quantum generator's expressivity, and amplitude encoding of distributions. The payoff is generative modelling and efficient data loading for quantitative finance and ML.",
        papers: [
          { cite: 'Quantum generative adversarial networks by Dallaire-Demers & Killoran (2018)', arxiv: '1804.08641' },
          { cite: 'Quantum generative adversarial learning by Lloyd & Weedbrook (2018)', arxiv: '1804.09139' },
        ],
      },
      {
        tag: 'Linear Systems',
        slug: 'hhl-linear-systems',
        title: 'HHL Algorithm for Solving Small Linear Systems',
        description:
          'Implement the Harrow-Hassidim-Lloyd algorithm end-to-end, quantum phase estimation of the system matrix, ancilla-rotation eigenvalue inversion, and uncomputation, to solve a small Ax = b system and read out an expectation value of the solution. You will deeply understand the exponential-speedup conditions and their fine print (state preparation, condition number, sparsity, readout), which is essential for honestly evaluating quantum linear-algebra claims. Linear solvers underpin regression, PDE discretizations, and engineering simulation.',
        papers: [
          { cite: 'Quantum algorithm for solving linear systems of equations by Harrow, Hassidim & Lloyd (2009)', arxiv: '0811.3171' },
        ],
      },
      {
        tag: 'Trainability',
        slug: 'barren-plateaus-trainability',
        title: 'Investigating Barren Plateaus in Variational Circuit Training',
        description:
          'Numerically reproduce the barren-plateau phenomenon by sampling gradients of random parameterized circuits across increasing qubit counts and depths, showing the gradient variance vanishing exponentially, then test mitigation strategies (local cost functions, shallow or structured ansätze, identity-block initialization). You will deeply understand cost-landscape concentration, the role of expressibility and 2-designs, and why naive deep variational algorithms are untrainable. This directly determines the scalability of every variational quantum-ML and optimization model.',
        papers: [
          { cite: 'Barren plateaus in quantum neural network training landscapes by McClean et al. (2018)', arxiv: '1803.11173' },
        ],
      },
      {
        tag: 'Optimization',
        slug: 'qaoa-logistics-scheduling',
        title: 'QAOA for a Real Logistics Problem (Vehicle Routing / Job-Shop Scheduling)',
        description:
          'Assign jobs to two machines with QAOA, where most bitstrings are illegal schedules. Encode the rule "each job on one machine" as a penalty, compute how large the penalty must be, and see that it buys legality but not optimality. Then use an XY mixer that never leaves the legal schedules, count the CNOTs on a line of qubits, and compare everything with random guessing and a greedy rule.',
        papers: [
          { cite: 'From the Quantum Approximate Optimization Algorithm to a Quantum Alternating Operator Ansatz by Hadfield et al. (2019)', arxiv: '1709.03489' },
        ],
      },
      {
        tag: 'Hardware',
        slug: 'transpile-and-run-on-ibm',
        title: 'Transpile a Circuit and Run It on IBM Quantum Hardware',
        description:
          'Take a small algorithm from the page to a real chip. Decompose it into the native gates, place and route it on a heavy hex coupling map and count what the SWAPs cost, predict its histogram from the device calibration, correct readout errors with the confusion matrix, and compare the prediction with a simulated run, then send it to a real chip from the Sandbox. This is the path every result on today\u2019s hardware travels.',
        papers: [
          { cite: 'Tackling the Qubit Mapping Problem for NISQ-Era Quantum Devices by Li, Ding & Xie (2019)', arxiv: '1809.02573' },
          { cite: 'Mitigating measurement errors in multiqubit experiments by Bravyi, Sheldon, Kandala, Mckay & Gambetta (2021)', arxiv: '2006.14044' },
        ],
      },
      {
        tag: 'Computing Models',
        slug: 'cluster-state-mbqc',
        title: 'Compute by Measurement on a Cluster State',
        description:
          'Run a computation with no gates after the start. Build a linear cluster state with CZ gates and check its stabilizers, teleport a qubit along the wire by measuring its neighbour, apply a chosen rotation through the measurement angle, track the Pauli byproducts and correct later angles for them, and finish with a two-qubit gate on a small two-dimensional cluster. This is how photonic and fusion-based machines are designed to compute.',
        papers: [
          { cite: 'A One-Way Quantum Computer by Raussendorf & Briegel (2001)', arxiv: 'quant-ph/0010033' },
          { cite: 'Measurement-based quantum computation on cluster states by Raussendorf, Browne & Briegel (2003)', arxiv: 'quant-ph/0301052' },
        ],
      },
    ],
  },
  {
    key: 'researcher',
    label: 'Researcher',
    level: 4,
    scope:
      'Reproductions at the edge of the literature. Each pairs a recent result with a studio you can run, and each has at least one place where the published answer is still open.',
    assumes: 'Graduate-level, and the ability to work from a methods section.',
    projects: [
      {
        tag: 'Fault Tolerance',
        slug: 'fault-tolerant-surface-code-lattice-surgery',
        title: 'Fault-Tolerant Logical Qubit via Surface Code + Lattice Surgery',
        description:
          'Measure the surface code threshold yourself. Sweep the toric code under bit-flip, independent and depolarizing noise with MWPM, union-find and greedy decoders, with error bars and a seed, and check the result against the published 10.3%. Measure how fast the logical error falls below threshold. Then run a logical CNOT by lattice surgery, check it on every measurement branch, and estimate what it costs on a device with the suppression factor Google measured in 2024.',
        papers: [
          { cite: 'Surface code quantum computing by lattice surgery by Horsman et al. (2012)', arxiv: '1111.4022' },
          { cite: 'Confinement-Higgs transition in a disordered gauge theory and the accuracy threshold for quantum memory by Wang, Harrington, Preskill (2003)', arxiv: 'quant-ph/0207088' },
          { cite: 'Quantum error correction below the surface code threshold by Google Quantum AI / Acharya et al. (2024)', arxiv: '2408.13687' },
        ],
      },
      {
        tag: 'Quantum Advantage',
        slug: 'random-circuit-sampling-xeb',
        title: 'Random Circuit Sampling and Cross-Entropy Benchmarking for Quantum-Advantage Verification',
        description:
          'Test the two halves of a quantum-advantage claim on circuits you can simulate exactly. Run random circuits with real Pauli errors inside them and check whether linear XEB measures their true fidelity, at Sycamore\'s error rates and beyond. Score a cheap classical spoofer on the same circuits. Then measure how deep a circuit must be before its output is spread out like Porter-Thomas, and why a line of qubits stays easy to simulate.',
        papers: [
          { cite: 'Characterizing Quantum Supremacy in Near-Term Devices by Boixo et al. (2018)', arxiv: '1608.00263' },
          { cite: 'Phase transition in Random Circuit Sampling by Morvan et al. (2024)', arxiv: '2304.11119' },
          { cite: 'Limitations of Linear Cross-Entropy as a Measure for Quantum Advantage by Gao et al. (2024)', arxiv: '2112.01657' },
        ],
      },
      {
        tag: 'qLDPC Codes',
        slug: 'qldpc-low-overhead-decoding',
        title: 'Decoding Quantum LDPC Codes for Low-Overhead Fault Tolerance',
        description:
          "Build toric and bivariate-bicycle codes (up to the [[144,12,12]] gross code) from one construction, decode them with belief propagation, BP+OSD-0, BP+OSD-CS and matching, and measure under code-capacity noise where a larger code starts to help. Reproduce the 9.2% toric threshold of Roffe et al., recover the paper's code distances from the lightest logical errors the noise finds, and count physical qubits like for like: about 12 times fewer than surface-code patches at matched distance, not the 24 a data-only count suggests.",
        papers: [
          { cite: 'High-threshold and low-overhead fault-tolerant quantum memory by Bravyi et al. (2024)', arxiv: '2308.07915' },
          { cite: 'Decoding across the quantum low-density parity-check code landscape by Roffe et al. (2020)', arxiv: '2005.07016' },
          { cite: 'Improved belief propagation is sufficient for real-time decoding of quantum memory by Müller et al. (2025)', arxiv: '2506.01779' },
        ],
      },
      {
        tag: 'Error Mitigation',
        slug: 'utility-scale-trotter-pec',
        title: 'Utility-Scale Trotterized Ising Dynamics with Probabilistic Error Cancellation',
        description:
          "Run the kicked Ising circuit of IBM's 127-qubit utility experiment on a ring of up to 12 qubits, with sparse Pauli-Lindblad noise simulated inside the circuit. Mitigate it two ways on the same shot budget: zero-noise extrapolation by error amplification (gains 1, 1.2, 1.6, as in the experiment) and probabilistic error cancellation by real quasi-probability sampling. Measure how close each gets to the exact value, what γ² costs as the circuit deepens, and what a wrongly learned model or a coherent error does, knowing that circuits this size, and the original, are classically simulable.",
        papers: [
          { cite: 'Probabilistic error cancellation with sparse Pauli-Lindblad models on noisy quantum processors by van den Berg et al. (2023)', arxiv: '2201.09866' },
          { cite: "Efficient tensor network simulation of IBM's Eagle kicked Ising experiment by Tindall et al. (2024)", arxiv: '2306.14887' },
        ],
      },
      {
        tag: 'Provable QML',
        slug: 'provable-quantum-kernel-speedup',
        title: 'Quantum Kernel Methods with a Provable Speed-up and Generalization Study',
        description:
          'Build the discrete-log learning problem of Liu, Arunachalam and Temme and run three learners on it: the quantum feature-map kernel with real shot noise (inversion or SWAP test), a generic classical kernel, and the same kernel computed classically from a table of discrete logs. Measure, with error bars over many concepts, how few samples and shots the quantum learner needs and whether that grows with p, and see why the proven separation only appears at cryptographic sizes: here a log table matches the quantum learner exactly.',
        papers: [
          { cite: 'A rigorous and robust quantum speed-up in supervised machine learning by Liu, Arunachalam & Temme (2021)', arxiv: '2010.02174' },
        ],
      },
      {
        tag: 'Pulse Control',
        slug: 'pulse-level-drag-control',
        title: 'Pulse-Level Optimal Control: DRAG and Leakage-Suppressed High-Fidelity Gates',
        description:
          'Simulate a transmon as a qutrit and shape its pulses: a Gaussian drive, the DRAG quadrature of Motzoi et al., and a numerically calibrated version. Find the best DRAG coefficient against the first-order value of minus one half, map total error against gate time with T1 and T2, and measure the result with randomized benchmarking built from the simulated pulses, including the case where leakage makes the benchmark report the wrong error.',
        papers: [
          { cite: 'Simple pulses for elimination of leakage in weakly nonlinear qubits by Motzoi et al. (2009)', arxiv: '0901.0534' },
          { cite: 'Quantification and characterization of leakage errors by Wood and Gambetta (2018)', arxiv: '1704.03081' },
        ],
      },
    ],
  },
]

const TOTAL_PROJECTS = LEVELS.reduce((sum, level) => sum + level.projects.length, 0)

/** Project slug to the course that ends in it, so a card can say so. */
const CAPSTONE_OF = Object.fromEntries(COURSES.filter((c) => c.capstone).map((c) => [c.capstone, c]))

/**
 * The brief for each project is written as "what you build. what you will
 * understand. where it is used." Only the first of those helps someone
 * choosing from a list — the rest belongs in the workspace, where they have
 * already chosen. Take the opening sentence and leave it at that.
 */
function opener(text) {
  const match = /^(.*?[.?!])\s/.exec(text)
  return match ? match[1] : text
}

/**
 * "A fast quantum mechanical algorithm ... by Grover (1996)" to
 * { who: 'Grover', year: '1996' }. The page's promise is "from real papers",
 * so each card names the paper's authors and year; the full title is one
 * click away in the workspace.
 */
function paperOf(project) {
  const paper = project.papers?.[0]
  if (!paper) return null
  // The last "by", since a paper's own title can contain the word.
  const match = /^.*\bby\s+(.+?)\s*\(([^)]+)\)\s*$/.exec(paper.cite)
  return {
    who: match ? match[1].replace(/\s*&\s*/g, ' and ') : paper.cite,
    year: match ? match[2] : '',
    arxiv: paper.arxiv,
    more: project.papers.length - 1,
  }
}

/**
 * The reader's project rows, keyed by slug. Signed out, or on any failure,
 * this is an empty map and the cards draw no state: getProjectProgress
 * already warns and returns [], the same "never blank the page" policy as
 * lesson progress.
 */
function useProjectState(signedIn) {
  const [state, setState] = useState({ rows: {}, order: [], loaded: false })
  useEffect(() => {
    if (!signedIn) return undefined
    let alive = true
    getProjectProgress().then((list) => {
      // The API orders rows by updated_at, newest first; `order` keeps that,
      // so "continue" means the project touched last.
      if (alive) {
        setState({
          rows: Object.fromEntries(list.map((r) => [r.project_slug, r])),
          order: list.map((r) => r.project_slug),
          loaded: true,
        })
      }
    })
    return () => { alive = false }
  }, [signedIn])
  return signedIn ? state : { rows: {}, order: [], loaded: !signedIn }
}

const ALL_PROJECTS = LEVELS.flatMap((level) => level.projects.map((p) => ({ ...p, level })))

/**
 * The one project to bill at the top: the one in progress that was touched
 * last, else the first one in the schedule that is neither finished nor
 * locked. Null while the reader's rows are loading (so the band does not
 * flash "Start" and then change its mind) and when everything open is done.
 */
function nextProject({ rows, order, loaded }, ent) {
  if (!loaded) return null
  const inProgress = order.find((slug) => rows[slug] && rows[slug].status !== 'completed')
  if (inProgress) {
    const project = ALL_PROJECTS.find((p) => p.slug === inProgress)
    if (project) return { project, verb: 'Continue' }
  }
  const fresh = ALL_PROJECTS.find(
    (p) => rows[p.slug]?.status !== 'completed' && opensProject(ent, p.slug) !== false,
  )
  return fresh ? { project: fresh, verb: 'Start' } : null
}

function NextProject({ next }) {
  if (!next) return null
  const { project, verb } = next
  return (
    <section className="practicals-next" aria-labelledby="practicals-next-title">
      <p className="practicals-next-cap" id="practicals-next-title">
        {verb === 'Continue' ? 'Pick up where you left off' : 'Start here'}
      </p>
      <p className="practicals-next-name">{project.title}</p>
      <p className="practicals-next-meta">
        Level {project.level.level}, {project.level.label}. {opener(project.description)}
      </p>
      <Link to={`/projects/${project.slug}`} className="practicals-next-go">
        {verb} the project <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  )
}

function Practical({ project, level, index, row, locked, price }) {
  const paper = paperOf(project)
  const capstone = CAPSTONE_OF[project.slug]
  const done = row?.status === 'completed'
  const started = !done && Boolean(row)
  const steps = row?.completed_steps?.length ?? 0
  const number = `${level}.${String(index + 1).padStart(2, '0')}`

  return (
    <li>
      <Link
        to={`/projects/${project.slug}`}
        className={`practical-card${done ? ' is-done' : started ? ' is-started' : locked ? ' is-locked' : ''}`}
      >
        <span className="practical-card-top">
          <span className="practical-num">{number}</span>
          <span className="practical-topic">{project.tag}</span>
          {done ? (
            <span className="practical-state is-done"><Check size={12} aria-hidden="true" /> Complete</span>
          ) : locked ? (
            // Honest about both ways in: Pro, or this one bought with credits.
            <span className="practical-state is-locked">
              <Lock size={12} aria-hidden="true" /> {price ? `Pro or ${price.toLocaleString('en-IN')} credits` : 'Pro'}
            </span>
          ) : started ? (
            <span className="practical-state">In progress{steps ? ` · ${steps} ${steps === 1 ? 'step' : 'steps'}` : ''}</span>
          ) : null}
        </span>

        <h3 className="practical-title">
          {project.title}
          {done && <span className="sr-only"> (complete)</span>}
          {locked && !done && <span className="sr-only"> (locked)</span>}
        </h3>
        <p className="practical-summary">{opener(project.description)}</p>

        {paper && (
          <span className="practical-paper">
            <span className="practical-paper-cap">Reproduces</span>
            <span className="practical-paper-who">
              {paper.who}{paper.year && <>, {paper.year}</>}
            </span>
            {paper.more > 0 && <span className="practical-paper-more"> and {paper.more} more</span>}
          </span>
        )}

        <span className="practical-bar">
          <span>
            {capstone ? `Capstone of ${capstone.short}` : paper ? `arXiv ${paper.arxiv}` : ' '}
          </span>
          <span className="practical-open">
            {done ? 'Revisit' : started ? 'Continue' : locked ? 'Unlock' : 'Open'} <ArrowRight size={13} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </li>
  )
}

function Part({ level, rows, ent, visible }) {
  // `visible` is the filtered subset when a search is running, and the whole
  // level otherwise. The counts in the header follow what is on screen, so a
  // filtered level never claims projects it is not showing.
  const projects = visible ?? level.projects
  const done = projects.filter((p) => rows[p.slug]?.status === 'completed').length
  const signedIn = Object.keys(rows).length > 0
  if (!projects.length) return null

  return (
    <section
      id={`level-${level.key}`}
      className="practicals-part"
      aria-labelledby={`level-${level.key}-title`}
    >
      {/* Level is a word, not a hue or an icon tile. */}
      <header className="practicals-part-head">
        <div className="practicals-part-name">
          <p className="practicals-part-number">
            Level {level.level} · {projects.length} projects
            {signedIn && ` · ${done} complete`}
          </p>
          <h2 id={`level-${level.key}-title`} className="practicals-part-title">{level.label}</h2>
        </div>
        <div className="practicals-part-intro">
          <p className="practicals-scope">{level.scope}</p>
          <p className="practicals-assumes">
            <span>Assumes</span> {level.assumes}
          </p>
        </div>
      </header>

      <ol className="practicals-grid">
        {projects.map((project) => (
          <Practical
            key={project.slug}
            project={project}
            level={level.level}
            // Numbering stays the project's place in its level, not its place
            // in the filtered list, so 2.07 is 2.07 whatever is searched.
            index={level.projects.indexOf(project)}
            row={rows[project.slug]}
            locked={opensProject(ent, project.slug) === false}
            price={ent?.prices?.project}
          />
        ))}
      </ol>
    </section>
  )
}

/**
 * A persistent left rail of the whole schedule: each level, the projects under
 * it and the tools. A level title reveals the page and scrolls to it; a project
 * links straight to its workspace.
 */
function ProjectsSidebar({ onReveal }) {
  const go = (id) => {
    onReveal()
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
  return (
    <aside className="practicals-sidebar" aria-label="On this page">
      <p className="practicals-sidebar-cap">On this page</p>
      <nav className="practicals-sidebar-nav">
        {LEVELS.map((level) => (
          <div key={level.key} className="practicals-sidebar-group">
            <button type="button" className="practicals-sidebar-section" onClick={() => go(`level-${level.key}`)} aria-label={`Jump to ${level.label}`}>
              <span className="practicals-sidebar-level">Level {level.level}</span>
              {level.label}
            </button>
            <ul className="practicals-sidebar-list">
              {level.projects.map((project, i) => (
                <li key={project.slug}>
                  <Link className="practicals-sidebar-item" to={`/projects/${project.slug}`}>
                    <span className="practicals-sidebar-num">{level.level}.{String(i + 1).padStart(2, '0')}</span>
                    <span className="practicals-sidebar-name">{project.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="practicals-sidebar-group">
          <button type="button" className="practicals-sidebar-section" onClick={() => go('projects-tools')} aria-label="Jump to tools">
            Tools
          </button>
          <ul className="practicals-sidebar-list">
            {TOOLS.map((tool) => (
              <li key={tool.key}>
                <Link className="practicals-sidebar-item" to={tool.path}>
                  <span className="practicals-sidebar-name">{tool.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </aside>
  )
}

export default function Projects() {
  const user = useSessionUser()
  const progress = useProjectState(Boolean(user?.id))
  const { rows } = progress
  const { ent } = useEntitlements(user)
  const next = nextProject(progress, ent)
  const [query, setQuery] = useState('')
  // 'all', a level key, or 'tools'.
  const [show, setShow] = useState('all')
  const levelOn = (key) => show === 'all' || show === key

  // One pass over the roster per keystroke: each level keeps its own filtered
  // list so the page can still show the schedule's shape, and a level with no
  // match drops out entirely rather than sitting there as an empty header.
  const filtered = useMemo(() => {
    const tokens = tokenize(query)
    if (!tokens.length) return null
    const byLevel = new Map()
    let total = 0
    for (const level of LEVELS) {
      const hits = level.projects.filter((p) =>
        matches(tokens, p.title, p.description, p.tag, level.label),
      )
      byLevel.set(level.key, hits)
      total += hits.length
    }
    return { byLevel, total }
  }, [query])

  return (
    <div className="practicals-page">
      {/* ── Masthead ── */}
      <header className="practicals-masthead">
        <div className="practicals-masthead-top">
          <h1 className="practicals-title">Build quantum projects from real papers</h1>
          <p className="practicals-standfirst">
            {TOTAL_PROJECTS} guided quantum projects in four levels, in step with the
            lessons. Each one opens a workspace with the circuit, step-by-step code,
            your measurements and the paper it comes from. Build it, measure it, and
            compare your result with the one that was published.
          </p>
        </div>

        <FilterChips
          className="practicals-filter"
          label="Show part of the page"
          value={show}
          onChange={setShow}
          options={[
            { key: 'all', label: 'All' },
            ...LEVELS.map((level) => ({ key: level.key, label: level.label, count: level.projects.length })),
            { key: 'tools', label: 'Tools', count: TOOLS.length },
          ]}
        />

        <ContentSearch
          className="practicals-search"
          value={query}
          onChange={setQuery}
          placeholder="Search projects"
          label="Search projects by name, subject or topic"
          resultText={resultLabel(filtered?.total ?? 0, 'project')}
        />
      </header>

      <div className="practicals-shell">
        <ProjectsSidebar onReveal={() => setShow('all')} />

        <div className="practicals-main">
      {/* ── What next: the one primary action on the page ── */}
      <NextProject next={next} />

      {/* ── The schedule ── */}
      <div className="practicals-parts">
        {LEVELS.filter((level) => levelOn(level.key)).map((level) => (
          <Part
            key={level.key}
            level={level}
            rows={rows}
            ent={ent}
            visible={filtered ? filtered.byLevel.get(level.key) : null}
          />
        ))}
      </div>

      {filtered && show !== 'tools' && LEVELS.every((l) => !levelOn(l.key) || !filtered.byLevel.get(l.key).length) ? (
        <div className="practicals-empty">
          <p className="practicals-empty-line">No project matches that.</p>
          <button type="button" className="practicals-empty-clear" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      ) : null}

      {/* ── Tools (their own tab until 2026-11-06) ── */}
      {(show === 'all' || show === 'tools') && (
        <Shelf
          id="projects-tools"
          title="Tools"
          blurb="Build circuits, write up what you find and run real Python and Qiskit, inside a project or on their own."
          items={TOOLS.map((tool) => ({
            key: tool.key,
            to: tool.path,
            name: tool.name,
            tag: tool.tag,
            summary: tool.summary,
            icon: tool.icon,
          }))}
          more={{ to: '/tools', label: 'More about the tools' }}
        />
      )}

      {/* ── How to work through them ── */}
      <section className="practicals-colophon" aria-labelledby="practicals-colophon-title">
        <h2 id="practicals-colophon-title" className="practicals-colophon-title">
          How to get the most from them
        </h2>
        <ol className="practicals-advice">
          <li>
            <span className="practicals-advice-num" aria-hidden="true">1</span>
            <strong>Finish three before you move up.</strong>{' '}
            A level is a set of related ideas, and the third project is usually where
            they connect.
          </li>
          <li>
            <span className="practicals-advice-num" aria-hidden="true">2</span>
            <strong>Write down the gap.</strong>{' '}
            For each one, note what you built, what you measured, and how close your
            number came to the paper's. The gap is often where you learn the most.
          </li>
          <li>
            <span className="practicals-advice-num" aria-hidden="true">3</span>
            <strong>Make it yours.</strong>{' '}
            If a project fits your own field, swap the toy example for your own data,
            molecules or network.
          </li>
        </ol>
      </section>
        </div>
      </div>
    </div>
  )
}
