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
      <div className="minimal-page-header">
        <span className="minimal-page-eyebrow">ABOUT THE ECOSYSTEM</span>
        <h1 className="minimal-page-title">
          Building the Next Generation of Quantum Education
        </h1>
        <p className="minimal-page-lead">
          Uncertainty Hub by Qaulium AI is an open-source learning and research platform designed to bridge the gap between quantum theory and practical engineering.
        </p>
      </div>

      <div className="about-section">
        <Section.Shell style={{ borderTop: '3px solid var(--accent)' }}>
          <div className="hardware-split">
            <div className="hardware-info">
              <Section.Intro
                icon={Cpu}
                label="Hardware Stack"
                title="Dilution Refrigerator Model"
                accentColor="var(--accent)"
              />
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', marginTop: '1.5rem', lineHeight: 1.75 }}>
                Quantum processors require extreme environmental controls to maintain coherence. Our interactive 3D model illustrates a dilution refrigerator, which cools the QPU down to temperatures near absolute zero (15 mK).
              </p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', marginTop: '1rem', lineHeight: 1.75 }}>
                Drag the model or use arrow keys to rotate and explore the different cooling stages, from the room-temperature top stage down to the mixing chamber at the bottom.
              </p>
            </div>
            <div className="hardware-graphic-wrap">
              <QuantumComputer3D />
            </div>
          </div>
        </Section.Shell>
      </div>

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

      <div className="about-section">
        <h2 className="about-pillars-heading" style={{ textAlign: 'left' }}>Core Pillars</h2>
        <div className="pillars-grid">
          {PILLARS.map(pillar => (
            <PillarCard key={pillar.title} {...pillar} />
          ))}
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
