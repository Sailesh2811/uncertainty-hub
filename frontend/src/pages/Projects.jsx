import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Wrench, Atom, Zap, Layers, Telescope, Compass, Beaker, ArrowRight } from 'lucide-react'
import Section from '../components/Section'
import RichMathText from '../components/RichMathText.jsx'

const LEVELS = [
  {
    key: 'beginner',
    label: 'Beginner',
    rank: 1,
    icon: Atom,
    color: 'var(--track-beginner)',
    description:
      'New to quantum computing and comfortable with basic Python. These projects build rock-solid intuition for superposition, entanglement, measurement, and the first famous quantum algorithms, each tied to a concrete real-world application.',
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
          "Implement Grover's algorithm on a 2–3 qubit search space, building an oracle that marks a target item and an amplitude-amplification (diffusion) operator that boosts its probability. You will deeply understand quantum oracles, amplitude amplification, and the quadratic (square-root) speedup over classical brute-force search. Real-world use: unstructured search, satisfiability (SAT) solving, and accelerating brute-force subroutines inside larger optimization tasks.",
        papers: [
          { cite: 'A fast quantum mechanical algorithm for database search by Grover (1996)', arxiv: 'quant-ph/9605043' },
        ],
      },
      {
        tag: 'Oracles',
        slug: 'deutsch-jozsa-bernstein-vazirani',
        title: 'Deutsch–Jozsa and Bernstein–Vazirani Oracle Algorithms',
        description:
          "Build oracles for the Deutsch–Jozsa problem (decide whether a function is constant or balanced in a single query) and the Bernstein–Vazirani problem (recover a hidden bit-string in one query), then compare against the many classical queries required. You will deeply understand quantum parallelism, phase kickback, and how interference extracts a global property of a function at once. Real-world use: the conceptual blueprint for the oracle-based speedups underlying Shor's and Grover's algorithms.",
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
    ],
  },
  {
    key: 'intermediate',
    label: 'Intermediate',
    rank: 2,
    icon: Zap,
    color: 'var(--track-intermediate)',
    description:
      'Comfortable with gates, circuits, and a framework like Qiskit or PennyLane. Step up to variational algorithms and real applications across chemistry, optimization, finance, and machine learning.',
    projects: [
      {
        tag: 'Optimization',
        slug: 'qaoa-maxcut-network-partitioning',
        title: 'QAOA for Max-Cut: Network Partitioning and Logistics',
        description:
          'Implement the Quantum Approximate Optimization Algorithm from scratch for Max-Cut on small graphs (4–8 nodes), encoding the edges as a cost Hamiltonian and tuning the cost/mixer angles with a classical optimizer. You will deeply understand the cost-versus-mixer Hamiltonian structure, the p-layer depth-versus-quality trade-off, and the hybrid quantum-classical optimization loop. Max-Cut maps directly to network design, clustering, VLSI circuit layout, and partitioning workloads across servers.',
        papers: [
          { cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone & Gutmann (2014)', arxiv: '1411.4028' },
        ],
      },
      {
        tag: 'Chemistry',
        slug: 'vqe-ground-state-chemistry',
        title: 'VQE for Ground-State Energy of H2 and LiH (Quantum Chemistry)',
        description:
          'Build a Variational Quantum Eigensolver that prepares a parameterized ansatz, measures the expectation value of a molecular Hamiltonian (mapped to qubits via Jordan–Wigner or Bravyi–Kitaev), and minimizes the energy classically to find the ground state of H2 and LiH. You will master ansatz design, Pauli-term measurement and grouping, and the variational principle on NISQ hardware. This is the workhorse of quantum chemistry, with direct relevance to drug discovery and novel-materials design.',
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
    ],
  },
  {
    key: 'advanced',
    label: 'Advanced',
    rank: 3,
    icon: Layers,
    color: 'var(--track-advanced)',
    description:
      'You have built VQE / QAOA, understand noise, and can read research papers. Tackle quantum error correction, error mitigation, and advanced QML on real NISQ hardware.',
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
          'Implement the Harrow–Hassidim–Lloyd algorithm end-to-end, quantum phase estimation of the system matrix, ancilla-rotation eigenvalue inversion, and uncomputation, to solve a small Ax = b system and read out an expectation value of the solution. You will deeply understand the exponential-speedup conditions and their fine print (state preparation, condition number, sparsity, readout), which is essential for honestly evaluating quantum linear-algebra claims. Linear solvers underpin regression, PDE discretizations, and engineering simulation.',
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
          'Formulate an operations-research problem (capacitated vehicle routing or job-shop scheduling) as a constrained QUBO/Ising model with penalty terms, run multi-layer QAOA with a classical outer optimizer, and study how solution quality scales with circuit depth and the parameter-initialization strategy. You will deeply understand problem encoding, the adiabatic-to-QAOA connection, and depth-versus-quality trade-offs under realistic constraints. This maps directly to high-value industrial scheduling and routing optimization.',
        papers: [
          { cite: 'A Quantum Approximate Optimization Algorithm by Farhi, Goldstone & Gutmann (2014)', arxiv: '1411.4028' },
        ],
      },
    ],
  },
  {
    key: 'researcher',
    label: 'Researcher',
    rank: 4,
    icon: Telescope,
    color: 'var(--track-research)',
    description:
      'Graduate-level and able to reproduce papers. Frontier, publishable-flavoured directions in fault tolerance, useful quantum advantage, scalable error correction, and rigorous quantum machine learning.',
    projects: [
      {
        tag: 'Fault Tolerance',
        slug: 'fault-tolerant-surface-code-lattice-surgery',
        title: 'Fault-Tolerant Logical Qubit via Surface Code + Lattice Surgery',
        description:
          'Implement a distance-d rotated surface code with a full stabilizer-measurement cycle and a matching / MWPM (or correlated) decoder, then add lattice surgery (split/merge operations) to perform a logical CNOT between two patches. Benchmark the logical error rate per cycle as you scale d and demonstrate error suppression in the sub-threshold regime. You gain deep mastery of the stabilizer formalism, decoding, and 2D-local fault-tolerant architectures, the leading route to scalable fault-tolerant quantum computing.',
        papers: [
          { cite: 'Surface code quantum computing by lattice surgery by Horsman et al. (2012)', arxiv: '1111.4022' },
          { cite: 'Suppressing quantum errors by scaling a surface code logical qubit by Google Quantum AI / Acharya et al. (2022)', arxiv: '2207.06431' },
        ],
      },
      {
        tag: 'Quantum Advantage',
        slug: 'random-circuit-sampling-xeb',
        title: 'Random Circuit Sampling and Cross-Entropy Benchmarking for Quantum-Advantage Verification',
        description:
          'Reproduce the random-circuit-sampling protocol: generate Haar-random two-qubit-gate circuits, simulate the output distributions classically up to the tractable limit, and implement the linear cross-entropy benchmarking (XEB) fidelity estimator. Study how XEB tracks circuit fidelity, the convergence to Porter–Thomas statistics, and the evidentiary basis for claims of quantum computational advantage.',
        papers: [
          { cite: 'Characterizing Quantum Supremacy in Near-Term Devices by Boixo et al. (2018)', arxiv: '1608.00263' },
        ],
      },
      {
        tag: 'qLDPC Codes',
        slug: 'qldpc-low-overhead-decoding',
        title: 'Decoding Quantum LDPC Codes for Low-Overhead Fault Tolerance',
        description:
          "Implement a high-rate qLDPC code family (for example the bivariate-bicycle 'gross' codes), construct its depth-7 nearest-neighbour syndrome-extraction circuit, and build a decoder (BP+OSD or relay / ordered-statistics) to benchmark the circuit-level threshold (about 0.8%) and the dramatic qubit-overhead reduction versus the surface code. You master code construction, Tanner-graph decoding, and the overhead arguments now driving practical error correction at scale.",
        papers: [
          { cite: 'High-threshold and low-overhead fault-tolerant quantum memory by Bravyi et al. (2024)', arxiv: '2308.07915' },
        ],
      },
      {
        tag: 'Error Mitigation',
        slug: 'utility-scale-trotter-pec',
        title: 'Utility-Scale Trotterized Ising Dynamics with Probabilistic Error Cancellation',
        description:
          "Reproduce the 'utility before fault tolerance' workflow: Trotterize a 2D transverse-field Ising evolution on a heavy-hex lattice, learn a sparse Pauli–Lindblad noise model, and apply probabilistic error cancellation (PEC) and zero-noise extrapolation to recover unbiased observables at large circuit volume, validating against tensor-network and other classical baselines. You gain deep command of error-mitigation theory, noise learning, and the sampling-overhead trade-offs that define near-term useful computation.",
        papers: [
          { cite: 'Probabilistic error cancellation with sparse Pauli–Lindblad models on noisy quantum processors by van den Berg et al. (2023)', arxiv: '2201.09866' },
        ],
      },
      {
        tag: 'Provable QML',
        slug: 'provable-quantum-kernel-speedup',
        title: 'Quantum Kernel Methods with a Provable Speed-up and Generalization Study',
        description:
          'Implement the discrete-log-based quantum feature map and quantum-kernel SVM that admits a rigorous, robust separation from classical learners, reproduce the hardness construction, and empirically study kernel estimation under finite-shot noise and generalization on the engineered dataset. You build rigorous foundations in learning theory, kernel methods, and what provable (versus heuristic) quantum advantage in machine learning actually requires.',
        papers: [
          { cite: 'A rigorous and robust quantum speed-up in supervised machine learning by Liu, Arunachalam & Temme (2021)', arxiv: '2010.02174' },
        ],
      },
      {
        tag: 'Pulse Control',
        slug: 'pulse-level-drag-control',
        title: 'Pulse-Level Optimal Control: DRAG and Leakage-Suppressed High-Fidelity Gates',
        description:
          'Model a weakly anharmonic transmon as a qutrit, derive and implement DRAG (Derivative Removal by Adiabatic Gate) pulse shaping, and optimize the in-phase / quadrature envelopes to suppress leakage; benchmark the gate error via randomized benchmarking and compare against GRAPE-style numerical optimal control. You gain hands-on mastery of open-system dynamics, control-theoretic pulse design, and the leakage / coherence trade-offs that set hardware gate fidelity.',
        papers: [
          { cite: 'Simple pulses for elimination of leakage in weakly nonlinear qubits by Motzoi et al. (2009)', arxiv: '0901.0534' },
        ],
      },
    ],
  },
]

const TOTAL_PROJECTS = LEVELS.reduce((sum, level) => sum + level.projects.length, 0)

function ProjectCard({ project, index }) {
  const number = String(index + 1).padStart(2, '0')
  const launchable = Boolean(project.slug)

  const inner = (
    <>
      <div className="project-card-head">
        <span className="project-card-number" aria-hidden="true">{number}</span>
        <div className="project-card-head-copy">
          <p className="project-card-kicker">{project.tag}</p>
          <h3 className="project-card-title">{project.title}</h3>
        </div>
        {launchable && (
          <span className="project-card-live" title="Interactive environment available">
            <Beaker size={13} /> Live
          </span>
        )}
      </div>

      <RichMathText as="p" value={project.description} className="project-card-desc" />

      {launchable && (
        <span className="project-card-cta">
          Open project environment <ArrowRight size={15} aria-hidden="true" />
        </span>
      )}
    </>
  )

  if (launchable) {
    return (
      <Link
        to={`/projects/${project.slug}`}
        className="project-card is-launchable"
        aria-label={`Open ${project.title} project environment`}
      >
        {inner}
      </Link>
    )
  }

  return <article className="project-card">{inner}</article>
}

function DifficultyMeter({ rank, color }) {
  return (
    <span
      className="project-level-difficulty"
      role="img"
      aria-label={`Difficulty ${rank} of 4`}
      title={`Difficulty ${rank} of 4`}
    >
      {[1, 2, 3, 4].map((dot) => (
        <span
          key={dot}
          className={`project-level-difficulty-dot${dot <= rank ? ' is-on' : ''}`}
          style={dot <= rank ? { background: color } : undefined}
        />
      ))}
    </span>
  )
}

function LevelSection({ level }) {
  const Icon = level.icon

  return (
    <Section.Shell
      id={`level-${level.key}`}
      className="project-level-section"
      style={{ '--_level-color': level.color }}
      aria-label={`${level.label} projects`}
    >
      <header className="project-level-header">
        <div
          className="project-level-icon"
          style={{
            color: level.color,
            background: `color-mix(in srgb, ${level.color} 10%, transparent)`,
            border: `1px solid color-mix(in srgb, ${level.color} 25%, transparent)`,
          }}
        >
          <Icon size={22} />
        </div>
        <div className="project-level-heading">
          <div className="project-level-title-row">
            <h2 className="project-level-title">{level.label}</h2>
            <span className="project-level-count">{level.projects.length} projects</span>
            <DifficultyMeter rank={level.rank} color={level.color} />
          </div>
          <RichMathText as="p" value={level.description} className="project-level-description" />
        </div>
      </header>

      <div className="project-grid">
        {level.projects.map((project, index) => (
          <ProjectCard key={project.title} project={project} index={index} />
        ))}
      </div>
    </Section.Shell>
  )
}

function LevelNav({ activeLevel, onJump }) {
  return (
    <nav className="projects-levelnav" aria-label="Jump to skill level">
      {LEVELS.map((level) => {
        const Icon = level.icon
        return (
          <button
            key={level.key}
            type="button"
            className={`projects-levelnav-btn${activeLevel === level.key ? ' is-active' : ''}`}
            style={{ '--_lc': level.color }}
            aria-current={activeLevel === level.key ? 'true' : undefined}
            onClick={() => onJump(level.key)}
          >
            <Icon size={15} aria-hidden="true" />
            <span className="projects-levelnav-label">{level.label}</span>
            <span className="projects-levelnav-count">{level.projects.length}</span>
          </button>
        )
      })}
    </nav>
  )
}

export default function Projects() {
  const [activeLevel, setActiveLevel] = useState(LEVELS[0].key)
  const prefersReducedMotion = useRef(false)

  useEffect(() => {
    prefersReducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  useEffect(() => {
    const scroller = document.querySelector('.app-shell-content-scroll')
    const sections = LEVELS
      .map((level) => document.getElementById(`level-${level.key}`))
      .filter(Boolean)
    if (!sections.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible.length) {
          setActiveLevel(visible[0].target.id.replace('level-', ''))
        }
      },
      {
        root: scroller || null,
        rootMargin: '-20% 0px -65% 0px',
        threshold: [0, 0.2, 0.5, 1],
      }
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  function handleJump(key) {
    const el = document.getElementById(`level-${key}`)
    if (!el) return
    el.scrollIntoView({
      behavior: prefersReducedMotion.current ? 'auto' : 'smooth',
      block: 'start',
    })
    setActiveLevel(key)
  }

  return (
    <div className="page-container">
      <header className="projects-hero">
        <div className="projects-hero-main">
          <span className="projects-hero-eyebrow">
            <Wrench size={13} aria-hidden="true" /> Applied Quantum · Build-first curriculum
          </span>
          <h1 className="projects-hero-title">Hands-On Projects</h1>
          <p className="projects-hero-lead">
            A roadmap of {TOTAL_PROJECTS} buildable quantum-computing projects that take you from your
            first circuit to publishable research — each one chosen to build deep conceptual
            understanding, map onto a real-world problem worth solving, and pair with the foundational
            paper behind it.
          </p>
          <div className="projects-hero-stats">
            <span className="projects-hero-stat"><strong>{TOTAL_PROJECTS}</strong> projects</span>
            <span className="projects-hero-stat"><strong>{LEVELS.length}</strong> skill levels</span>
            <span className="projects-hero-stat"><strong>Build</strong> first, then read</span>
          </div>
        </div>

        <aside className="projects-hero-glance" aria-label="Curriculum at a glance">
          <p className="projects-hero-glance-title">Curriculum at a glance</p>
          <ul className="projects-hero-glance-list">
            {LEVELS.map((level) => {
              const Icon = level.icon
              return (
                <li key={level.key}>
                  <button
                    type="button"
                    className="projects-glance-row"
                    style={{ '--_lc': level.color }}
                    onClick={() => handleJump(level.key)}
                  >
                    <span className="projects-glance-icon"><Icon size={16} aria-hidden="true" /></span>
                    <span className="projects-glance-label">{level.label}</span>
                    <span className="projects-glance-count">{level.projects.length}</span>
                    <ArrowRight size={14} className="projects-glance-arrow" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>
      </header>

      <LevelNav activeLevel={activeLevel} onJump={handleJump} />

      <div className="projects-levels">
        {LEVELS.map((level) => (
          <LevelSection key={level.key} level={level} />
        ))}
      </div>

      <Section.Shell className="projects-progression soft-panel">
        <h2 className="projects-progression-title">
          <Compass size={18} aria-hidden="true" /> Suggested progression
        </h2>
        <p className="projects-progression-text">
          Aim to complete at least three projects per level before advancing, and keep a short write-up
          of each: what you built, what you measured, and how it compared to the cited paper. Move up
          only when the lower-level concepts feel automatic. The real-world framing matters, whenever
          possible, run a project on a problem from your own domain (your data, your molecules, your
          network), which is exactly the kind of work this platform is designed to build toward.
        </p>
      </Section.Shell>
    </div>
  )
}
