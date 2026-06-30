import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Cpu, Layers, BookOpen, Globe, Terminal, Play, CheckCircle } from 'lucide-react'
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

export default function About() {
  const navigate = useNavigate()
  const [activeQpuTab, setActiveQpuTab] = useState('3d')

  return (
    <div className="page-container" style={{ width: '100%' }}>
      {/* Immersive Hero Section */}
      <div className="quantum-hero-grid">
        <div className="quantum-hero-content">
          <div className="status-badge-glow">
            <span className="status-dot-pulse"></span>
            <span>QPU ECOSYSTEM · ONLINE</span>
          </div>
          
          <h1 className="quantum-hero-title-glowing">
            Building the Next Generation of Quantum Education
          </h1>
          
          <p className="quantum-hero-lead">
            Uncertainty Hub by Qaulium AI is an open-source learning and research platform designed to bridge the gap between quantum theory and practical engineering.
          </p>

          {/* Telemetry Panel */}
          <div className="telemetry-dashboard">
            <div className="telemetry-card">
              <div className="telemetry-label">Quantum Fidelity</div>
              <div className="telemetry-value">99.98%</div>
              <div className="telemetry-indicator-bar">
                <div className="telemetry-indicator-fill" style={{ width: '99.98%' }}></div>
              </div>
            </div>
            <div className="telemetry-card">
              <div className="telemetry-label">Coherence T2</div>
              <div className="telemetry-value">120 µs</div>
              <div className="telemetry-indicator-bar">
                <div className="telemetry-indicator-fill" style={{ width: '85%' }}></div>
              </div>
            </div>
            <div className="telemetry-card">
              <div className="telemetry-label">QPU Temp</div>
              <div className="telemetry-value">15 mK</div>
              <div className="telemetry-indicator-bar">
                <div className="telemetry-indicator-fill" style={{ width: '95%' }}></div>
              </div>
            </div>
          </div>

          <div className="hero-actions-container">
            <button className="btn-premium-cta" onClick={() => navigate('/lesson/qubits_states')}>
              Start Learning <ArrowRight size={18} />
            </button>
            <button className="btn-premium-secondary" onClick={() => navigate('/lesson/qubits_states')}>
              Access Sandbox
            </button>
          </div>
        </div>

        {/* Futuristic Interactive QPU Widget */}
        <div className="qpu-terminal-widget">
          <div className="qpu-terminal-header">
            <div className="qpu-terminal-dots">
              <div className="qpu-terminal-dot active"></div>
              <div className="qpu-terminal-dot"></div>
              <div className="qpu-terminal-dot"></div>
            </div>
            <div className="qpu-terminal-title">qaulium-qpu-model-3d</div>
            <div style={{ width: 32 }}></div>
          </div>

          <div className="qpu-terminal-body">
            {activeQpuTab === '3d' && (
              <div className="hardware-graphic-wrap" style={{ width: '100%', maxWidth: '380px' }}>
                <QuantumComputer3D />
              </div>
            )}
            
            <div className="qpu-interactive-hint">
              <Cpu size={14} className="animate-pulse" />
              <span>DRAG MODEL TO ROTATE CRYOSYSTEM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Labs / Circuit Sandbox Section */}
      <div className="lab-preview-section">
        <div className="visualizer-pane">
          <Section.Intro
            icon={Cpu}
            label="Interactive Sandbox"
            title="Visualize Circuits in Real-Time"
            accentColor="var(--accent)"
          />
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.6 }}>
            Design quantum gates, compose circuits, and run statevector simulations instantly in the browser. See complex Bloch Sphere transformations and probability distributions side-by-side.
          </p>

          <div className="visualizer-output-grid">
            <div className="visualizer-indicator-box">
              <div className="visualizer-indicator-label">Simulation Engine</div>
              <div className="visualizer-indicator-val" style={{ color: 'var(--success)' }}>Active (QASM)</div>
            </div>
            <div className="visualizer-indicator-box">
              <div className="visualizer-indicator-label">Active Qubits</div>
              <div className="visualizer-indicator-val">Up to 8</div>
            </div>
          </div>
        </div>

        <div className="code-editor-mockup">
          <div className="code-editor-header">
            <div className="code-editor-tabs">
              <div className="code-editor-tab active">qiskit_job.py</div>
              <div className="code-editor-tab">state_prep.py</div>
            </div>
            <Terminal size={14} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="code-editor-body">
            <div><span className="code-keyword">import</span> qiskit</div>
            <div><span className="code-keyword">from</span> qiskit <span className="code-keyword">import</span> QuantumCircuit, Aer</div>
            <br />
            <div><span className="code-comment"># Create a 2-qubit Bell State circuit</span></div>
            <div>qc = <span className="code-class">QuantumCircuit</span>(<span className="code-string">2</span>)</div>
            <div>qc.<span className="code-method">h</span>(<span className="code-string">0</span>) <span className="code-comment"># Hadamard gate</span></div>
            <div>qc.<span className="code-method">cx</span>(<span className="code-string">0</span>, <span className="code-string">1</span>) <span className="code-comment"># CNOT gate</span></div>
            <br />
            <div><span className="code-comment"># Simulate and fetch statevector</span></div>
            <div>backend = Aer.<span className="code-method">get_backend</span>(<span className="code-string">'statevector_simulator'</span>)</div>
            <div>job = backend.<span className="code-method">run</span>(qc)</div>
            <div>result = job.<span className="code-method">result</span>()</div>
            <div>output = result.<span className="code-method">get_statevector</span>(qc)</div>
          </div>
        </div>
      </div>

      {/* Core Pillars Grid */}
      <div className="pillars-glowing-wrapper">
        <h2 className="about-pillars-heading" style={{ textAlign: 'left', marginBottom: '2.5rem' }}>Ecosystem Pillars</h2>
        
        <div className="pillars-grid">
          {PILLARS.map(pillar => {
            const IconComponent = pillar.icon
            return (
              <div key={pillar.title} className="pillar-card-premium" style={{ '--_pillar-color': pillar.color, '--_pillar-rgb': pillar.rgb }}>
                <div>
                  <div className="pillar-icon-box" style={{ background: `rgba(${pillar.rgb}, 0.1)`, border: `1px solid rgba(${pillar.rgb}, 0.25)` }}>
                    <IconComponent size={24} style={{ color: pillar.color }} />
                  </div>
                  <h3 className="pillar-card-title">{pillar.title}</h3>
                  <p className="pillar-card-desc">{pillar.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Glowing Premium CTA Section */}
      <div className="cta-section" style={{ padding: 0, border: 'none', background: 'none' }}>
        <div className="cta-banner-premium">
          <div className="cta-banner-text-group">
            <h2 className="cta-banner-title">Start Building With Quantum Systems</h2>
            <p className="cta-banner-desc">
              Explore interactive lessons, experiment with real quantum circuits, and contribute to the future of open quantum education.
            </p>
          </div>
          <button className="btn-premium-cta" onClick={() => navigate('/lesson/qubits_states')}>
            Start Learning &rarr;
          </button>
        </div>
      </div>
    </div>
  )
}
