import { useState } from 'react'
import { BookOpen, ExternalLink, ChevronDown, ChevronRight, Atom, Zap, Layers, Telescope } from 'lucide-react'
import Section from '../components/Section'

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
    papers: [],
  },
  {
    key: 'advanced',
    label: 'Advanced',
    icon: Layers,
    color: 'var(--track-advanced)',
    description: 'Specialized algorithms and architectures. These papers cover Shor\'s algorithm, Hamiltonian simulation, QAOA, quantum walks, and surface codes in full depth.',
    papers: [],
  },
  {
    key: 'research',
    label: 'Research',
    icon: Telescope,
    color: 'var(--track-research)',
    description: 'Cutting-edge research across active quantum computing frontiers — variational algorithms, quantum machine learning, topological computing, chemistry, fault tolerance, and quantum networking.',
    papers: [],
  },
]

function PaperCard({ paper }) {
  return (
    <a href={paper.url} target="_blank" rel="noopener noreferrer" className="paper-card">
      <div className="paper-card-body">
        <h4 className="paper-card-title">{paper.title}</h4>
        <p className="paper-card-authors">{paper.authors} ({paper.year})</p>
        <p className="paper-card-description">{paper.description}</p>
      </div>
      <ExternalLink size={14} className="paper-card-link-icon" />
    </a>
  )
}

function LevelSection({ level }) {
  const [expanded, setExpanded] = useState(false)
  const Icon = level.icon

  return (
    <Section.Shell className="paper-level-card" style={{ '--_level-color': level.color }}>
      <button className="paper-level-header" onClick={() => setExpanded(!expanded)}>
        <div className="paper-level-header-left">
          <div className="paper-level-icon" style={{ color: level.color, background: `color-mix(in srgb, ${level.color} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${level.color} 25%, transparent)` }}>
            <Icon size={20} />
          </div>
          <div>
            <h3 className="paper-level-title">{level.label}</h3>
            <p className="paper-level-subtitle">{level.papers.length} papers</p>
          </div>
        </div>
        <span className="paper-level-toggle">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </span>
      </button>

      <p className="paper-level-description">{level.description}</p>

      {expanded && (
        <div className="paper-level-list">
          {level.papers.length === 0 ? (
            <p className="paper-topic-empty">Papers coming soon — check back later.</p>
          ) : (
            level.papers.map((paper) => <PaperCard key={paper.title} paper={paper} />)
          )}
        </div>
      )}

      {!expanded && level.papers.length > 0 && (
        <button className="paper-level-expand" onClick={() => setExpanded(true)} style={{ color: level.color }}>
          View papers <ChevronRight size={14} />
        </button>
      )}

      {!expanded && level.papers.length === 0 && (
        <p className="paper-topic-empty">Papers coming soon — check back later.</p>
      )}
    </Section.Shell>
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

      <div className="papers-levels">
        {LEVELS.map(level => (
          <LevelSection key={level.key} level={level} />
        ))}
      </div>
    </div>
  )
}
