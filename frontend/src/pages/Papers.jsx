import { BookOpen, ExternalLink, Atom, Zap, Layers, Telescope } from 'lucide-react'
import Section from '../components/Section'
import RichMathText from '../components/RichMathText.jsx'
import ParticleField from '../components/ParticleField.jsx'

// Import research paper images
import qaoaImg from '../assets/papers/advanced/A Review on Quantum Approximate Optimization Algorithm and its Variants.png'
import decodingImg from '../assets/papers/advanced/Decoding algorithms for surface codes.png'
import surfaceImg from '../assets/papers/advanced/Surface codes Towards practical large-scale quantum computation.png'

// Research section images
import vqaImg from '../assets/papers/research/Variational Quantum Algorithms.png'
import ftVqaImg from '../assets/papers/research/A Review of Variational Quantum Algorithms Insights into Fault-Tolerant Quantum Computing.png'
import mlVqaImg from '../assets/papers/research/Variational Quantum Algorithms for Machine Learning Theory and Applications.png'

// Intermediate custom unique images
import intermediateEntanglementImg from '../assets/papers/intermediate/entanglement.png'
import intermediateFourierImg from '../assets/papers/intermediate/fourier.png'
import intermediateAlgorithmImg from '../assets/papers/intermediate/algorithm.png'
import intermediateSearchImg from '../assets/papers/intermediate/search.png'
import intermediateVariationalImg from '../assets/papers/intermediate/variational.png'
import intermediateDecoherenceImg from '../assets/papers/intermediate/decoherence.png'

// General topic fallback images
import measurementImg from '../assets/papers/beginner/measurement.png'
import entanglementImg from '../assets/papers/beginner/entanglement.png'
import fourierImg from '../assets/papers/intermediate/fourier.png'
import searchImg from '../assets/papers/intermediate/search.png'
import correctionImg from '../assets/papers/intermediate/correction.png'
import algorithmImg from '../assets/papers/intermediate/algorithm.png'
import statesImg from '../assets/papers/beginner/states.png'
import foundationsImg from '../assets/papers/beginner/foundations.png'

const PAPER_IMAGES = {
  'A Review on Quantum Approximate Optimization Algorithm and its Variants': qaoaImg,
  'Decoding Algorithms for Surface Codes': decodingImg,
  'Surface Codes: Towards Practical Large-Scale Quantum Computation': surfaceImg,
  'Variational Quantum Algorithms': vqaImg,
  'A Review of Variational Quantum Algorithms: Insights into Fault-Tolerant Quantum Computing': ftVqaImg,
  'Variational Quantum Algorithms for Machine Learning: Theory and Applications': mlVqaImg,
  'A Brief Introduction to Multipartite Entanglement': intermediateEntanglementImg,
  'A Presentation of the Quantum Fourier Transform from a Recursive Viewpoint': intermediateFourierImg,
  'Quantum Algorithms Revisited': intermediateAlgorithmImg,
  "Grover's Algorithm: Quantum Database Search": intermediateSearchImg,
  'The Variational Quantum Eigensolver: A Review of Methods and Best Practices': intermediateVariationalImg,
  'Introduction to Dissipation and Decoherence in Quantum Systems': intermediateDecoherenceImg,
}

const TOPIC_IMAGES = {
  measurement: measurementImg,
  entanglement: entanglementImg,
  fourier: fourierImg,
  search: searchImg,
  variational: vqaImg,
  correction: correctionImg,
  learning: mlVqaImg,
  algorithm: algorithmImg,
  states: statesImg,
  foundations: foundationsImg,
}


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

// Beautiful, unique, inline vector diagrams for papers that don't have image assets.
const INLINE_PAPER_SVGS = {
  'Quantum Error Correction: An Introductory Guide': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <text x="10" y="25" fontSize="10" fontFamily="monospace" fill="#4b5563">q[0]</text>
      <text x="10" y="55" fontSize="10" fontFamily="monospace" fill="#4b5563">q[1]</text>
      <text x="10" y="85" fontSize="10" fontFamily="monospace" fill="#4b5563">q[2]</text>
      <line x1="40" y1="20" x2="180" y2="20" />
      <line x1="40" y1="50" x2="180" y2="50" />
      <line x1="40" y1="80" x2="180" y2="80" />
      {/* CNOT 1 */}
      <circle cx="80" cy="20" r="3" fill="#1f2937" />
      <line x1="80" y1="20" x2="80" y2="50" />
      <circle cx="80" cy="50" r="6" />
      {/* CNOT 2 */}
      <circle cx="120" cy="20" r="3" fill="#1f2937" />
      <line x1="120" y1="20" x2="120" y2="80" />
      <circle cx="120" cy="80" r="6" />
      {/* Error block */}
      <rect x="145" y="10" width="20" height="20" fill="#fee2e2" stroke="#EC4899" rx="3" />
      <text x="151" y="24" fontSize="11" fill="#9D174D" fontWeight="bold">X</text>
    </svg>
  ),
  'A Minimal Introduction to Quantum Computing': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <circle cx="100" cy="55" r="40" strokeDasharray="3 3" stroke="#9ca3af" />
      <line x1="100" y1="10" x2="100" y2="100" stroke="#9ca3af" />
      <line x1="55" y1="55" x2="145" y2="55" stroke="#9ca3af" />
      {/* Qubit vector */}
      <line x1="100" y1="55" x2="128" y2="27" stroke="#2DD4BF" strokeWidth="2.5" />
      <polygon points="128,27 122,33 125,36" fill="#2DD4BF" />
      <text x="96" y="22" fontSize="12" fill="#1f2937" fontWeight="bold">|0⟩</text>
      <text x="96" y="102" fontSize="12" fill="#1f2937" fontWeight="bold">|1⟩</text>
      <text x="134" y="32" fontSize="10" fill="#2DD4BF" fontWeight="bold">|ψ⟩</text>
    </svg>
  ),
  'Diagrams of States in Quantum Information — An Illustrative Tutorial': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <circle cx="60" cy="55" r="30" />
      <circle cx="140" cy="55" r="30" />
      <line x1="60" y1="55" x2="80" y2="35" stroke="#f97316" strokeWidth="2" />
      <line x1="140" y1="55" x2="120" y2="75" stroke="#06B6D4" strokeWidth="2" />
      <circle cx="80" cy="35" r="3" fill="#f97316" stroke="none" />
      <circle cx="120" cy="75" r="3" fill="#06B6D4" stroke="none" />
    </svg>
  ),
  'Quantum Computing: Lecture Notes': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      {/* Logic Gates Grid */}
      <rect x="25" y="40" width="30" height="30" rx="4" />
      <text x="35" y="60" fontSize="14" fontWeight="bold" stroke="none" fill="#1f2937">H</text>
      <rect x="85" y="40" width="30" height="30" rx="4" />
      <text x="95" y="60" fontSize="14" fontWeight="bold" stroke="none" fill="#1f2937">X</text>
      <rect x="145" y="40" width="30" height="30" rx="4" />
      <text x="155" y="60" fontSize="14" fontWeight="bold" stroke="none" fill="#1f2937">Z</text>
    </svg>
  ),
  'Lecture Notes on Quantum Computing': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <circle cx="100" cy="55" r="38" />
      <ellipse cx="100" cy="55" rx="38" ry="12" stroke="#9ca3af" />
      <line x1="100" y1="17" x2="100" y2="93" strokeDasharray="2 2" />
      <line x1="100" y1="55" x2="128" y2="35" stroke="#f43f5e" strokeWidth="2" />
      <circle cx="128" cy="35" r="3" fill="#f43f5e" stroke="none" />
    </svg>
  ),
  'An Introduction to Quantum Measurements with a Historical Motivation': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <path d="M 40 85 A 60 60 0 0 1 160 85" stroke="#9ca3af" strokeWidth="2" />
      <line x1="100" y1="85" x2="135" y2="40" stroke="#1f2937" strokeWidth="2.5" />
      <circle cx="100" cy="85" r="4" fill="#1f2937" />
      <path d="M 60 85 L 70 65 L 80 85 L 90 40 L 100 85" stroke="#EC4899" strokeWidth="1.5" />
    </svg>
  ),
  'A Straightforward Introduction to Continuous Quantum Measurement': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.6" fill="none" style={{ width: '100%', height: '100%', padding: '12px' }}>
      {/* Bloch sphere outline */}
      <circle cx="100" cy="55" r="40" stroke="#9ca3af" strokeWidth="1.2" strokeDasharray="3 3" />
      <ellipse cx="100" cy="55" rx="40" ry="12" stroke="#9ca3af" strokeWidth="1" strokeDasharray="2 2" />
      <line x1="100" y1="15" x2="100" y2="95" stroke="#9ca3af" strokeWidth="1" />
      
      {/* Stochastic measurement trajectory */}
      <path d="M 100 55 L 104 52 L 102 48 L 108 49 L 105 43 L 112 40 L 109 35 L 115 32 L 110 26 L 105 24 L 108 19 L 101 16 L 100 15" stroke="#06B6D4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      
      {/* Starting point node */}
      <circle cx="100" cy="55" r="2.5" fill="#f97316" stroke="none" />
      
      {/* Final collapsed state node */}
      <circle cx="100" cy="15" r="3" fill="#2DD4BF" stroke="none" />
      
      {/* Labels */}
      <text x="105" y="58" fontSize="8" fill="#f97316" fontWeight="bold" stroke="none">start</text>
      <text x="106" y="18" fontSize="8" fill="#2DD4BF" fontWeight="bold" stroke="none">collapse</text>
      <text x="82" y="58" fontSize="9" fill="#1f2937" stroke="none">|ψ(t)⟩</text>
    </svg>
  ),
  'Quantum Interference Needs Convention — Overlap-Determinability and Unified No-Superposition Principle': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <path d="M 20 55 C 50 15, 50 95, 80 55 C 110 15, 110 95, 140 55 C 170 15, 170 95, 180 55" stroke="#8b5cf6" strokeWidth="2" />
      <path d="M 20 55 C 50 95, 50 15, 80 55 C 110 95, 110 15, 140 55 C 170 95, 170 15, 180 55" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
    </svg>
  ),
  'Foundational Patterns for Efficient Quantum Computing': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <rect x="20" y="35" width="45" height="40" rx="3" fill="#ecfdf5" />
      <text x="32" y="58" fontSize="10" stroke="none" fill="#065f46" fontWeight="bold">State</text>
      <line x1="65" y1="55" x2="85" y2="55" />
      <polygon points="85,55 79,51 79,59" fill="#1f2937" />
      <rect x="85" y="35" width="45" height="40" rx="3" fill="#fefff3" stroke="#eab308" />
      <text x="96" y="58" fontSize="11" stroke="none" fill="#854d0e" fontWeight="bold">QFT</text>
      <line x1="130" y1="55" x2="150" y2="55" />
      <polygon points="150,55 144,51 144,59" fill="#1f2937" />
      <rect x="150" y="35" width="35" height="40" rx="3" />
      <text x="163" y="58" fontSize="12" stroke="none" fill="#1f2937" fontWeight="bold">M</text>
    </svg>
  ),
  'Quantum Entanglement': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <circle cx="50" cy="55" r="8" fill="#2DD4BF" stroke="none" />
      <circle cx="150" cy="55" r="8" fill="#2DD4BF" stroke="none" />
      <path d="M 58 55 Q 100 25, 142 55" stroke="#2DD4BF" strokeDasharray="3 3" />
      <path d="M 58 55 Q 100 85, 142 55" stroke="#2DD4BF" strokeDasharray="3 3" />
    </svg>
  ),
  'Entanglement and Its Verification — A Tutorial on Classical and Quantum Correlations': () => (
    <svg viewBox="0 0 200 110" stroke="#1f2937" strokeWidth="1.8" fill="none" style={{ width: '100%', height: '100%', padding: '16px' }}>
      <line x1="30" y1="55" x2="100" y2="55" />
      <line x1="100" y1="55" x2="100" y2="15" />
      <line x1="100" y1="55" x2="170" y2="55" />
      <line x1="88" y1="43" x2="112" y2="67" strokeWidth="3" />
      <rect x="90" y="10" width="20" height="8" rx="1" fill="#1f2937" />
      <rect x="165" y="45" width="8" height="20" rx="1" fill="#1f2937" />
      <text x="35" y="48" fontSize="8" stroke="none" fill="#4b5563">source</text>
    </svg>
  ),
}

function PaperVisual({ title, className = 'paper-card-visual' }) {
  // Check exact title match first
  const customImg = PAPER_IMAGES[title]
  
  // Check if we have an inline SVG for this title
  const InlineSvg = INLINE_PAPER_SVGS[title]

  if (customImg) {
    return (
      <div className={className} style={{ position: 'relative', overflow: 'hidden', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img 
          src={customImg} 
          alt={title} 
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', borderRadius: 'inherit', padding: '6px' }} 
        />
      </div>
    )
  }

  if (InlineSvg) {
    return (
      <div className={className} style={{ position: 'relative', overflow: 'hidden', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <InlineSvg />
      </div>
    )
  }

  // If not found, fall back to topic-based image
  const visualKey = getPaperVisualKey(title)
  const imageToUse = TOPIC_IMAGES[visualKey]

  if (imageToUse) {
    return (
      <div className={className} style={{ position: 'relative', overflow: 'hidden', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img 
          src={imageToUse} 
          alt={title} 
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', borderRadius: 'inherit', padding: '6px' }} 
        />
      </div>
    )
  }

  return (
    <div
      className={className}
      data-visual={visualKey}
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
        <ParticleField density={14000} maxLinkDist={140} />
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
