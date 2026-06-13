import { Link } from 'react-router-dom'
import { ArrowRight, Cpu, Layers, BookOpen, Globe } from 'lucide-react'
import Section from '../components/Section'
import QuantumComputer3D from '../components/QuantumComputer3D'
import { pillarStyle, SECTION_COLORS, TRACK_COLORS } from '../lib/theme.js'

const PILLARS = [
  {
    icon: Cpu,
    title: 'Interactive Quantum Labs',
    description: 'Run quantum circuits, visualize qubit states, and experiment directly in the browser using Qiskit-powered infrastructure.',
    ...SECTION_COLORS.simulation,
  },
  {
    icon: Layers,
    title: 'Structured Learning Paths',
    description: 'Progress through Beginner, Intermediate, Advanced, and Research tracks designed for long-term mastery.',
    ...TRACK_COLORS.beginner,
  },
  {
    icon: BookOpen,
    title: 'Research-Driven Exploration',
    description: 'Explore Quantum Machine Learning, Variational Algorithms, Quantum Chemistry, and Topological Quantum Computing through practical experimentation.',
    ...TRACK_COLORS.advanced,
  },
  {
    icon: Globe,
    title: 'Open & Collaborative',
    description: 'Uncertainty Hub is being built as an open-source ecosystem for learners, contributors, researchers, and future quantum engineers.',
    ...TRACK_COLORS.research,
  },
]

function PillarCard({ icon: Icon, title, description, color, rgb }) {
  return (
    <Section.Shell className="pillar-card" style={pillarStyle(color, rgb)}>
      <div className="pillar-header">
        <div className="pillar-icon">
          <Icon size={24} />
        </div>
        <h3 className="pillar-title">{title}</h3>
      </div>
      <p className="pillar-description">{description}</p>
    </Section.Shell>
  )
}

export default function About() {
  return (
    <div className="page-container">
      <div className="page-hero">
        <div className="page-hero-content">
          <h1 className="page-hero-title" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'flex-end', marginLeft: 'auto', marginRight: 'auto' }}>
            Building the Next Generation <br /> of Quantum Education
          </h1>
          <p className="page-hero-description">
            Uncertainty Hub by Qaulium AI is an open-source learning and research platform designed to bridge the gap between quantum theory and practical engineering.
          </p>
          <p className="page-hero-description">
            From foundational concepts to advanced research domains, we provide structured, interactive pathways for students, engineers, and researchers entering the quantum ecosystem.
          </p>
        </div>
        <div className="about-hero-graphic">
          <QuantumComputer3D />
        </div>
      </div>

      <div className="about-main-split">
        <div className="about-left-col">
          <div className="about-section">
            <Section.Shell>
              <Section.Intro
                icon={Globe}
                label="Our Mission"
                title="Bridging the Theory-Practice Gap"
                accentColor="var(--section-theory)"
              />
              <div className="about-mission-body">
                <p>
                  Quantum computing education is often fragmented — either deeply theoretical or disconnected from real implementation.
                </p>
                <p>
                  We built Uncertainty Hub to create a more practical and research-oriented learning experience:
                </p>
                <ul>
                  <li>Interactive simulations</li>
                  <li>Real-time circuit experimentation</li>
                  <li>Research-grade tooling</li>
                  <li>Structured progression from fundamentals to frontier topics</li>
                </ul>
                <div className="soft-panel about-mission-callout">
                  <p>
                    Our goal is simple: Make advanced quantum learning accessible, interactive, and engineering-focused.
                  </p>
                </div>
              </div>
            </Section.Shell>
          </div>
        </div>

        <div className="about-right-col">
          <div className="about-section">
            <h2 className="about-pillars-heading">Core Pillars</h2>
            <div className="pillars-grid">
              {PILLARS.map(pillar => (
                <PillarCard key={pillar.title} {...pillar} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="cta-section">
        <h2 className="cta-title">Start Building With Quantum Systems</h2>
        <p className="cta-description">
          Explore interactive lessons, experiment with real quantum circuits, and contribute to the future of open quantum education.
        </p>
        <button className="btn-cta" disabled style={{ cursor: 'not-allowed' }}>
          Start Learning <ArrowRight size={18} />
        </button>
      </div>
    </div>
  )
}
