// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { KetIcon, CnotIcon, PlaquetteIcon, FrontierIcon } from '../components/LevelIcons.jsx'
import './Papers.css'

/**
 * Papers — the reading list, set as a bibliography.
 *
 * Third sheet in the set with /learn (syllabus) and /projects (practicals),
 * and built from the same four levels.
 *
 * The page previously opened on a particle-field hero, then showed a row of
 * four "picks" that were just the first paper of each level repeated
 * immediately below, then listed every paper on a card fronted by a
 * white-background thumbnail — a PNG for some, one of eleven hand-drawn
 * inline SVGs for others, and a topic-guessed fallback image for the rest.
 * In a dark-only theme those white panels were the loudest thing on the
 * page, and they pushed the citation underneath them. An entry is now what a
 * bibliography entry is: key, authors, year, title, and why to read it.
 */

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

const LEVELS = [
  {
    key: 'beginner',
    label: 'Beginner',
    level: 1,
    icon: KetIcon,
    color: 'var(--track-beginner)',
    description: 'Foundational papers that introduce quantum computing from the ground up. Start here if you are new to qubits, gates, and quantum mechanics.',
    papers: [
      {
        title: 'A Minimal Introduction to Quantum Computing',
        authors: 'Mahmud & Goldsmith',
        year: '2025',
        url: 'https://arxiv.org/abs/2504.00995',
        description: 'Your starting point — written for CS people, not physicists. Frames quantum computing as a model of computation, covering quantum states, qubits, basis states, gates, and tensor products from a purely logical perspective.',
      },
      {
        title: 'Diagrams of States in Quantum Information — An Illustrative Tutorial',
        authors: 'Felloni, Leporati, Strini',
        year: '2009',
        url: 'https://arxiv.org/abs/0904.2656',
        description: 'Great for visual learners — turns state vectors into pictures. Covers graphical representation of quantum circuits, single-qubit, two-qubit and three-qubit operations, gate immersions, and procedures to synthesize unitary and controlled matrices.',
      },
      {
        title: 'Quantum Computing: Lecture Notes',
        authors: 'Ronald de Wolf',
        year: '2019',
        url: 'https://arxiv.org/abs/1907.09415',
        description: 'The gold-standard free reference. Chapter 1 builds up Pauli X/Y/Z, Hadamard, phase gates, T gate, and controlled gates with full algebra. Used in most university CS quantum courses.',
      },
      {
        title: 'Lecture Notes on Quantum Computing',
        authors: 'Sanders et al.',
        year: '2023',
        url: 'https://arxiv.org/abs/2311.08445',
        description: 'More practical and visual than de Wolf — uses Bloch-sphere representation and actual circuit diagrams. Covers the circuit model, quantum bits, quantum gates, Shor\'s algorithm, and QAOA.',
      },
      {
        title: 'An Introduction to Quantum Measurements with a Historical Motivation',
        authors: 'De Bièvre et al.',
        year: '2019',
        url: 'https://arxiv.org/abs/1908.03949',
        description: 'The right starting point for measurement — historical intuition first, then the real machinery (POVMs, Kraus operators) and how von Neumann\'s model leads to generalized measurements and master equations.',
      },
      {
        title: 'A Straightforward Introduction to Continuous Quantum Measurement',
        authors: 'Jacobs & Steck',
        year: '2006',
        url: 'https://arxiv.org/abs/quant-ph/0611067',
        description: 'For when you want to go past projective measurement into the real-hardware story. Derives stochastic master equations, covers multiple observers, inefficient detection, and imaging resonance fluorescence.',
      },
      {
        title: 'Quantum Interference Needs Convention — Overlap-Determinability and Unified No-Superposition Principle',
        authors: 'Bang, Cho, Yee',
        year: '2026',
        url: 'https://arxiv.org/abs/2601.14638',
        description: 'Drives home the key insight beginners miss: superposition alone isn\'t the speedup — interference is. Shows how controlled interference between branches turns a large state space into an observable bias.',
      },
      {
        title: 'Foundational Patterns for Efficient Quantum Computing',
        authors: 'Gilliam et al.',
        year: '2019',
        url: 'https://arxiv.org/abs/1907.11513',
        description: 'Excellent for building geometric intuition about how superpositions get manipulated. Visual approach covering Fourier Transforms, Phase Estimation, Grover, Quantum Counting, and Amplitude Estimation.',
      },
      {
        title: 'Quantum Entanglement',
        authors: 'Horodecki, Horodecki, Horodecki, Horodecki',
        year: '2009',
        url: 'https://arxiv.org/abs/quant-ph/0702225',
        description: 'The canonical entanglement review everyone cites. Covers characterization, detection, distillation and quantifying of entanglement, Bell inequalities, entropic inequalities, and applications to cryptography and teleportation.',
      },
      {
        title: 'Entanglement and Its Verification — A Tutorial on Classical and Quantum Correlations',
        authors: 'Various',
        year: '2025',
        url: 'https://arxiv.org/abs/2511.09507',
        description: 'Much gentler than the Horodecki review — read this first. Operational perspective on what entanglement is, how it differs from classical correlations, with formal definitions, Schrödinger\'s cat examples, and entanglement witnesses.',
      },
    ]
  },
  {
    key: 'intermediate',
    label: 'Intermediate',
    level: 2,
    icon: CnotIcon,
    color: 'var(--track-intermediate)',
    description: 'Core algorithm papers and error correction foundations. These papers give you the mathematical depth behind Grover\'s, QFT, VQE, and quantum noise.',
    papers: [
      {
        title: 'A Brief Introduction to Multipartite Entanglement',
        authors: 'Bengtsson & Życzkowski',
        year: '2016',
        url: 'https://arxiv.org/abs/1612.07747',
        description: 'A short, readable tour of entanglement once you have more than two qubits. Covers GHZ and W states, why three-qubit entanglement splits into inequivalent classes, and the measures used to tell genuinely multipartite entanglement apart from the bipartite kind.',
      },
      {
        title: 'A Presentation of the Quantum Fourier Transform from a Recursive Viewpoint',
        authors: 'Paradisi & Randriam',
        year: '2004',
        url: 'https://arxiv.org/abs/quant-ph/0411069',
        description: 'A purely pedagogical take on why the QFT circuit looks the way it does. Builds the transform recursively from the classical FFT\'s divide-and-conquer structure instead of just stating the formula — the missing intuition behind the cascade of Hadamards and controlled rotations.',
      },
      {
        title: 'Quantum Algorithms Revisited',
        authors: 'Cleve, Ekert, Macchiavello, Mosca',
        year: '1997',
        url: 'https://arxiv.org/abs/quant-ph/9708016',
        description: 'The classic that unified Deutsch–Jozsa, Shor, and Grover under a single phase-estimation lens. Short and foundational — read it right after QFT, since phase estimation is what turns the Fourier transform into a tool for reading off eigenvalues.',
      },
      {
        title: 'Grover\'s Algorithm: Quantum Database Search',
        authors: 'Lavor, Manssur, Portugal',
        year: '2003',
        url: 'https://arxiv.org/abs/quant-ph/0301079',
        description: 'Written for non-specialists — the clearest way to actually understand the speedup. Explains Grover\'s search through a geometric rotation picture and a fully worked example, showing how the oracle and diffusion operator amplify the marked state in O(√N) steps.',
      },
      {
        title: 'The Variational Quantum Eigensolver: A Review of Methods and Best Practices',
        authors: 'Tilly et al.',
        year: '2021',
        url: 'https://arxiv.org/abs/2111.05176',
        description: 'The definitive VQE review — 128 pages in Physics Reports. Covers the full pipeline end to end: ansatz design, Hamiltonian measurement, classical optimizers, error mitigation, and the best practices that decide whether VQE actually reaches the ground-state energy.',
      },
      {
        title: 'Introduction to Dissipation and Decoherence in Quantum Systems',
        authors: 'Marquardt & Püttmann',
        year: '2008',
        url: 'https://arxiv.org/abs/0809.4403',
        description: 'Lecture notes on where decoherence and dissipation physically come from. Goes beneath the bit-flip/phase-flip abstraction to the system-plus-environment picture, master equations, and how coupling to a bath turns a clean qubit into a noisy one.',
      },
      {
        title: 'Quantum Error Correction: An Introductory Guide',
        authors: 'Joschka Roffe',
        year: '2019',
        url: 'https://arxiv.org/abs/1907.11157',
        description: 'The go-to modern introduction, with examples simple enough to check by hand. Builds from the three-qubit codes up through the stabilizer formalism to the surface code — making it the natural bridge into the Advanced surface-code papers.',
      },
    ],
  },
  {
    key: 'advanced',
    label: 'Advanced',
    level: 3,
    icon: PlaquetteIcon,
    color: 'var(--track-advanced)',
    description: 'Specialized algorithms and architectures. These papers cover Shor\'s algorithm, Hamiltonian simulation, QAOA, quantum walks, and surface codes in full depth.',
    papers: [
      {
        title: 'A Review on Quantum Approximate Optimization Algorithm and its Variants',
        authors: 'Blekos et al.',
        year: '2023',
        url: 'https://arxiv.org/abs/2306.09198',
        description: 'The definitive QAOA survey — read this once you have the basic circuit down. Walks through QAOA\'s performance on combinatorial optimization problems, its many variants, the effect of hardware noise, and concrete guidance on when the quantum approach is worth choosing over classical solvers.',
      },
      {
        title: 'Decoding Algorithms for Surface Codes',
        authors: 'deMarti iOlius et al.',
        year: '2023',
        url: 'https://arxiv.org/abs/2307.14989',
        description: 'The modern map of surface-code decoders. Surveys how decoders locate and correct errors in real time — minimum-weight perfect matching, union-find, and newer machine-learning decoders — and the accuracy-versus-speed trade-offs that decide whether a code is practical on real hardware.',
      },
      {
        title: 'Surface Codes: Towards Practical Large-Scale Quantum Computation',
        authors: 'Fowler, Mariantoni, Martinis, Cleland',
        year: '2012',
        url: 'https://arxiv.org/abs/1208.0928',
        description: 'The canonical surface-code paper — start here before the decoder literature. Builds the architecture from the ground up: a 2D grid of physical qubits forming error-protected logical qubits, the stabilizer measurements, braiding and lattice surgery for logical gates, and realistic hardware requirements.',
      },
    ],
  },
  {
    key: 'research',
    label: 'Research',
    level: 4,
    icon: FrontierIcon,
    color: 'var(--track-research)',
    description: 'Cutting-edge research across active quantum computing frontiers — variational algorithms, quantum machine learning, topological computing, chemistry, fault tolerance, and quantum networking.',
    papers: [
      {
        title: 'Variational Quantum Algorithms',
        authors: 'Cerezo et al.',
        year: '2020',
        url: 'https://arxiv.org/abs/2012.09265',
        description: 'The most-cited VQA review and the natural entry point to the field. Lays out the parametrized-circuit-plus-classical-optimizer template, the major applications — chemistry, linear algebra, optimization, machine learning — and the central obstacles of barren plateaus, noise, and trainability that drive current research.',
      },
      {
        title: 'A Review of Variational Quantum Algorithms: Insights into Fault-Tolerant Quantum Computing',
        authors: 'Wang et al.',
        year: '2026',
        url: 'https://arxiv.org/abs/2604.07909',
        description: 'A 2026 update to the VQA story — read it after Cerezo et al. Tracks how variational methods carry over as hardware moves from noisy NISQ devices toward early fault-tolerant machines, revisiting ansatz design, barren plateaus, and how to keep these algorithms useful across hardware generations.',
      },
      {
        title: 'Variational Quantum Algorithms for Machine Learning: Theory and Applications',
        authors: 'Stefano Mangini',
        year: '2023',
        url: 'https://arxiv.org/abs/2306.09984',
        description: 'A PhD thesis that doubles as a self-contained QML tutorial. Develops concrete variational models — a quantum perceptron for classification and a variational autoencoder — and digs into the entanglement structure of quantum neural networks along with practical noise-mitigation techniques.',
      },
    ],
  },
]


const TOTAL_PAPERS = LEVELS.reduce((sum, level) => sum + level.papers.length, 0)

function Entry({ paper, level, index }) {
  return (
    <li>
      <a
        href={paper.url}
        target="_blank"
        rel="noopener noreferrer"
        className="paper-entry"
        aria-label={`${paper.title} — opens on arXiv`}
      >
        <span className="paper-entry-cite">
          <span className="paper-entry-key">
            {level}.{String(index + 1).padStart(2, '0')}
          </span>
          <span className="paper-entry-authors">
            {paper.authors} · {paper.year}
          </span>
        </span>

        <h3 className="paper-entry-title">{paper.title}</h3>
        <p className="paper-entry-note">{paper.description}</p>

        <span className="paper-entry-read">
          Read on arXiv <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </a>
    </li>
  )
}

function Part({ level, index }) {
  const Icon = level.icon

  return (
    <Motion.section
      id={`level-${level.key}`}
      className="papers-part"
      style={{ '--_part-color': level.color }}
      aria-label={`${level.label} papers`}
      {...reveal}
      transition={{ ...reveal.transition, delay: index * 0.06 }}
    >
      <header className="papers-part-head">
        <span className="papers-part-icon" aria-hidden="true">
          <Icon size={17} />
        </span>
        <span className="papers-part-number">Level {level.level}</span>
        <h2 className="papers-part-title">{level.label}</h2>
        <span className="papers-part-count">{level.papers.length} papers</span>
      </header>

      <div className="papers-part-intro">
        <p className="papers-scope">{level.description}</p>
      </div>

      <ol className="papers-grid">
        {level.papers.map((paper, i) => (
          <Entry key={paper.title} paper={paper} level={level.level} index={i} />
        ))}
      </ol>
    </Motion.section>
  )
}

export default function Papers() {
  return (
    <div className="papers-page">
      {/* ── Masthead ── */}
      <header className="papers-masthead">
        <div className="papers-masthead-top">
          <div>
            <p className="papers-eyebrow">Bibliography</p>
            <h1 className="papers-title">The reading behind the lessons</h1>
          </div>
          <p className="papers-standfirst">
            {TOTAL_PAPERS} papers across the same four levels as the syllabus, so a
            lesson and its sources sit at the same level. Read the lesson first;
            come here when you want the argument in full, with its proofs and its
            caveats intact.
          </p>
        </div>

        <nav className="papers-contents" aria-label="Jump to a level">
          <span className="papers-contents-cap">Contents</span>
          {LEVELS.map((level) => (
            <a key={level.key} href={`#level-${level.key}`}>
              {level.level} · {level.label}
            </a>
          ))}
        </nav>
      </header>

      {/* ── The bibliography ── */}
      <div className="papers-parts">
        {LEVELS.map((level, i) => (
          <Part key={level.key} level={level} index={i} />
        ))}
      </div>
    </div>
  )
}
