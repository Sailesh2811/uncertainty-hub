import { BookOpen, ExternalLink, Atom, Zap, Layers, Telescope } from 'lucide-react'
import Section from '../components/Section'
import RichMathText from '../components/RichMathText.jsx'

const LEVELS = [
  {
    key: 'beginner',
    label: 'Beginner',
    icon: Atom,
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
    icon: Zap,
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
    icon: Layers,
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
    icon: Telescope,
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

function getPaperVisualKey(title) {
  const value = title.toLowerCase()
  if (value.includes('measurement')) return 'measurement'
  if (value.includes('entanglement')) return 'entanglement'
  if (value.includes('fourier') || value.includes('phase')) return 'fourier'
  if (value.includes('grover') || value.includes('database')) return 'search'
  if (value.includes('variational') || value.includes('eigensolver')) return 'variational'
  if (value.includes('error') || value.includes('surface') || value.includes('decoherence') || value.includes('decoding')) return 'correction'
  if (value.includes('machine learning') || value.includes('learning')) return 'learning'
  if (value.includes('algorithm')) return 'algorithm'
  if (value.includes('state') || value.includes('qubit')) return 'states'
  return 'foundations'
}

function PaperVisual({ title, className = 'paper-card-visual' }) {
  return (
    <div
      className={className}
      data-visual={getPaperVisualKey(title)}
      role="img"
      aria-label={`${title} soft topic illustration`}
    >
      <span className="paper-card-visual-mark" />
    </div>
  )
}

function PaperCard({ paper, level }) {
  return (
    <a
      href={paper.url}
      target="_blank"
      rel="noopener noreferrer"
      className="paper-card"
      style={{ '--_level-color': level.color }}
    >
      <PaperVisual title={paper.title} />
      <div className="paper-card-body">
        <div className="paper-card-meta-row">
          <p className="paper-card-authors">{paper.authors} ({paper.year})</p>
          <ExternalLink size={14} className="paper-card-link-icon" />
        </div>
        <h4 className="paper-card-title">{paper.title}</h4>
        <RichMathText as="p" value={paper.description} className="paper-card-description" />
      </div>
    </a>
  )
}

function LevelSection({ level }) {
  const Icon = level.icon

  return (
    <Section.Shell className="paper-level-card" style={{ '--_level-color': level.color }}>
      <div className="paper-level-header">
        <div className="paper-level-header-left">
          <div className="paper-level-icon" style={{ color: level.color, background: `color-mix(in srgb, ${level.color} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${level.color} 25%, transparent)` }}>
            <Icon size={20} />
          </div>
          <div>
            <h3 className="paper-level-title">{level.label}</h3>
            <p className="paper-level-subtitle">{level.papers.length} papers</p>
          </div>
        </div>
      </div>

      <RichMathText as="p" value={level.description} className="paper-level-description" />

      <div className="paper-level-list">
        {level.papers.length === 0 ? (
          <p className="paper-topic-empty">Papers coming soon - check back later.</p>
        ) : (
          level.papers.map((paper) => <PaperCard key={paper.title} paper={paper} level={level} />)
        )}
      </div>
    </Section.Shell>
  )
}

function FeaturedPaper({ paper, level }) {
  return (
    <a
      href={paper.url}
      target="_blank"
      rel="noopener noreferrer"
      className="papers-feature-card"
      style={{ '--_level-color': level.color }}
    >
      <PaperVisual title={paper.title} className="papers-feature-visual" />
      <div className="papers-feature-copy">
        <p className="papers-feature-kicker">{level.label} pick</p>
        <h3 className="papers-feature-title">{paper.title}</h3>
        <p className="papers-feature-meta">{paper.authors} ({paper.year})</p>
      </div>
      <ExternalLink size={15} className="paper-card-link-icon" />
    </a>
  )
}

function FeaturedPapers() {
  const picks = LEVELS.map(level => ({ level, paper: level.papers[0] })).filter(item => item.paper)

  return (
    <div className="papers-feature-grid">
      {picks.map(({ level, paper }) => (
        <FeaturedPaper key={paper.title} level={level} paper={paper} />
      ))}
    </div>
  )
}

export default function Papers() {
  return (
    <div className="page-container">
      <div className="papers-hero">
        <div className="papers-hero-icon">
          <BookOpen size={28} />
        </div>
        <h1 className="papers-hero-title">Research Papers</h1>
        <p className="papers-hero-description">
          A curated collection of foundational and cutting-edge quantum computing research papers, organized by your learning level. Whether you are just starting with qubits or exploring active research frontiers, these papers will deepen your understanding and give you the mathematical and theoretical foundations behind every concept taught on this platform.
        </p>
        <p className="papers-hero-description">
          Each section is carefully selected to match the topics you learn in the corresponding track. Read the lesson first, then explore the papers for deeper clarity.
        </p>
      </div>

      <FeaturedPapers />

      <div className="papers-levels">
        {LEVELS.map(level => (
          <LevelSection key={level.key} level={level} />
        ))}
      </div>
    </div>
  )
}
