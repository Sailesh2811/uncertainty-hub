import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import {
  ArrowRight, Cpu, Layers, BookOpen, Globe, CircuitBoard, Terminal,
  FlaskConical, NotebookPen, Atom, Sparkles, MousePointer2, Boxes,
} from 'lucide-react'
import Section from '../components/Section'
import QuantumComputer3D from '../components/QuantumComputer3D'
import QubitPlayground from '../components/QubitPlayground'
import ParticleField from '../components/ParticleField'
import QuantumMotifs, { MotifIcon } from '../components/QuantumMotifs'
import LearningPathVisual from '../components/LearningPathVisual'
import MissionVisual from '../components/MissionVisual'
import { pillarStyle, SECTION_COLORS, TRACK_COLORS } from '../lib/theme.js'
import { BRAND_NAME, PRODUCT_NAME, TAGLINE } from '../lib/branding.js'

// ── Scroll-reveal preset (respected by framer-motion's whileInView) ──
const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
}

// ── Accurate platform numbers (see backend/content + pages/Projects) ──
const STATS = [
  { value: 4, suffix: '', label: 'Learning tracks' },
  { value: 26, suffix: '', label: 'Guided lessons' },
  { value: 24, suffix: '', label: 'Hands-on projects' },
  { value: 5, suffix: '', label: 'Quantum engines' },
]

const FEATURES = [
  {
    icon: Cpu,
    motif: 'Circuit',
    title: 'Interactive Quantum Labs',
    desc: 'Every lesson ships a purpose-built simulator. A pure-JavaScript state-vector engine runs in your browser for instant feedback, with a Stim + Qiskit backend for heavier circuits.',
    ...SECTION_COLORS.simulation,
  },
  {
    icon: CircuitBoard,
    motif: 'Chip',
    title: 'Drag-and-Drop Circuit Sandbox',
    desc: 'Build circuits gate by gate and watch the statevector, probabilities, and per-qubit Bloch vectors update live — then export the equivalent Qiskit code in one click.',
    ...TRACK_COLORS.beginner,
  },
  {
    icon: Terminal,
    motif: 'Meter',
    title: 'Real Python / Qiskit Compiler',
    desc: 'A Monaco editor that runs real Qiskit, PennyLane, and Cirq server-side in a sandboxed worker, returning stdout and Matplotlib plots — not a fake simulation.',
    ...TRACK_COLORS.intermediate,
  },
  {
    icon: FlaskConical,
    motif: 'Bloch',
    title: 'Hands-On Project Environments',
    desc: '24 guided projects from your first random-number generator to surface-code error correction, each pairing an interactive lab with a step-by-step code track.',
    ...TRACK_COLORS.advanced,
  },
  {
    icon: NotebookPen,
    motif: 'Wave',
    title: 'Block-Based Research Notebook',
    desc: 'Mix text, math, runnable code, and circuit blocks in one workspace to capture experiments and reasoning as you learn.',
    ...SECTION_COLORS.research,
  },
  {
    icon: Layers,
    motif: 'Interferometer',
    title: 'Structured Learning Paths',
    desc: 'Progress through Beginner, Intermediate, Advanced, and Research tracks — theory, mathematical foundations, live simulation, and quizzes in every lesson.',
    ...TRACK_COLORS.research,
  },
]

const PILLARS = [
  {
    icon: Atom,
    motif: 'Atom',
    title: 'Built on Real Engines',
    description: 'Stim, Qiskit, Qiskit-Aer, PennyLane, and Cirq power the simulations — the same tools used in quantum research and industry.',
    ...SECTION_COLORS.simulation,
  },
  {
    icon: Layers,
    motif: 'Circuit',
    title: 'Theory Meets Practice',
    description: 'Each topic moves from intuition to mathematical foundations to a simulation you can manipulate, then checks understanding with a quiz.',
    ...TRACK_COLORS.beginner,
  },
  {
    icon: BookOpen,
    motif: 'Bloch',
    title: 'Frontier-Ready',
    description: 'Go beyond the basics into Quantum Machine Learning, variational algorithms, quantum chemistry, and fault-tolerant computing.',
    ...TRACK_COLORS.advanced,
  },
  {
    icon: Globe,
    motif: 'Chip',
    title: 'For Every Learner',
    description: 'Designed for students, engineers, and researchers — accounts, progress tracking, and saved code keep your journey in one place.',
    ...TRACK_COLORS.research,
  },
]

const TRACKS = [
  { key: 'beginner', label: 'Beginner', lessons: 5, blurb: 'Qubits, gates, superposition, entanglement, measurement.' },
  { key: 'intermediate', label: 'Intermediate', lessons: 10, blurb: 'Multi-qubit systems, QFT, Grover’s, and error correction.' },
  { key: 'advanced', label: 'Advanced', lessons: 5, blurb: 'QAOA, Shor’s algorithm, and surface codes.' },
  { key: 'research', label: 'Research', lessons: 6, blurb: 'QML, variational algorithms, chemistry, fault tolerance.' },
]

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Count up to a target number once it scrolls into view.
function CountUp({ to, suffix = '', duration = 1400 }) {
  // Start at the final value when motion is reduced, so the effect never needs a
  // synchronous setState.
  const [val, setVal] = useState(() => (prefersReducedMotion() ? to : 0))
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return undefined
    let raf
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      const t0 = performance.now()
      const step = (now) => {
        const p = Math.min((now - t0) / duration, 1)
        const eased = 1 - Math.pow(1 - p, 3)
        setVal(Math.round(eased * to))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
      io.disconnect()
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [to, duration])

  return <span ref={ref}>{val}{suffix}</span>
}

// Pointer-tracking 3D tilt wrapper.
function TiltCard({ children, className = '', style }) {
  const ref = useRef(null)
  const [t, setT] = useState({ rx: 0, ry: 0, active: false })

  function onMove(e) {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    setT({ rx: -py * 9, ry: px * 11, active: true })
  }

  return (
    <div
      ref={ref}
      className={className}
      onMouseMove={onMove}
      onMouseLeave={() => setT({ rx: 0, ry: 0, active: false })}
      style={{
        ...style,
        transform: `perspective(900px) rotateX(${t.rx}deg) rotateY(${t.ry}deg) translateZ(0)`,
        transition: t.active ? 'transform 0.05s linear' : 'transform 0.4s ease',
      }}
    >
      {children}
    </div>
  )
}

function FeatureCard({ icon: Icon, motif, title, desc, color, rgb, index = 0 }) {
  return (
    <Motion.div
      className="about-feature-wrap"
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.09, ease: [0.22, 1, 0.36, 1] }}
    >
      <TiltCard className="about-feature" style={pillarStyle(color, rgb)}>
        {motif && <span className="card-motif" aria-hidden="true"><MotifIcon name={motif} /></span>}
        <div className="about-feature-glow" />
        <div className="about-feature-icon"><Icon size={22} /></div>
        <h3 className="about-feature-title">{title}</h3>
        <p className="about-feature-desc">{desc}</p>
      </TiltCard>
    </Motion.div>
  )
}

function PillarCard({ icon: Icon, motif, title, description, color, rgb }) {
  return (
    <Section.Shell className="pillar-card" style={pillarStyle(color, rgb)}>
      {motif && <span className="card-motif" aria-hidden="true"><MotifIcon name={motif} /></span>}
      <div className="pillar-header">
        <div className="pillar-icon"><Icon size={24} /></div>
        <h3 className="pillar-title">{title}</h3>
      </div>
      <p className="pillar-description">{description}</p>
    </Section.Shell>
  )
}

export default function About() {
  return (
    <div className="page-container about-page">
      {/* ── Quantum-optics backdrop: gradient light, photonics motifs, particles ── */}
      <div className="about-backdrop" aria-hidden="true">
        <div className="about-orb about-orb--teal" />
        <div className="about-orb about-orb--orange" />
        <div className="about-orb about-orb--violet" />
        <div className="about-beams" />
        <div className="about-fringes" />
        <QuantumMotifs />
        <ParticleField />
      </div>

      {/* ── Hero ── */}
      <div className="page-hero about-hero">
        <Motion.div
          className="page-hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="about-hero-eyebrow">
            <Sparkles size={14} /> {BRAND_NAME} · {PRODUCT_NAME}
          </span>
          <h1 className="page-hero-title">
            Where Quantum Theory <br /> Becomes Something You Build
          </h1>
          <p className="page-hero-description">
            {PRODUCT_NAME} by {BRAND_NAME} is an interactive learning and research platform that closes the gap
            between quantum theory and real implementation — “{TAGLINE}.”
          </p>
          <p className="page-hero-description">
            From your first qubit to surface-code error correction, every concept comes with theory,
            the mathematics behind it, and a live simulation you can take apart.
          </p>
          <div className="about-hero-actions">
            <Link to="/lesson/qubits_states" className="btn-cta">
              Start Learning <ArrowRight size={18} />
            </Link>
            <Link to="/projects" className="about-hero-secondary">
              Explore projects <ArrowRight size={15} />
            </Link>
          </div>
        </Motion.div>

        <Motion.div
          className="about-hero-graphic"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        >
          <div className="about-hero-glow" aria-hidden="true" />
          <QuantumComputer3D />
          <span className="about-hero-caption">
            <MousePointer2 size={12} /> Drag the dilution refrigerator to orbit
          </span>
        </Motion.div>
      </div>

      {/* ── Animated stats band ── */}
      <Motion.div className="about-stats" {...reveal}>
        {STATS.map((s) => (
          <div key={s.label} className="about-stat">
            <span className="about-stat-value"><CountUp to={s.value} suffix={s.suffix} /></span>
            <span className="about-stat-label">{s.label}</span>
          </div>
        ))}
      </Motion.div>

      {/* ── Mission ── */}
      <Motion.div className="about-section" {...reveal}>
        <Section.Shell className="about-mission-card">
          <span className="card-motif card-motif--tr" aria-hidden="true"><MotifIcon name="EnergyLevels" /></span>
          <span className="card-motif card-motif--bl" aria-hidden="true"><MotifIcon name="Entangle" /></span>
          <Section.Intro
            icon={Globe}
            label="Our Mission"
            title="Bridging the Theory–Practice Gap"
            accentColor="var(--section-theory)"
          />
          <div className="about-mission-layout">
            <div className="about-mission-body">
              <p>
                Quantum computing education is often fragmented — either deeply theoretical or
                disconnected from how the algorithms actually run.
              </p>
              <p>We built {PRODUCT_NAME} to make learning practical and engineering-focused:</p>
              <ul>
                <li>Interactive, browser-native simulations in every lesson</li>
                <li>Real circuit experimentation with exportable Qiskit code</li>
                <li>Research-grade tooling powered by industry engines</li>
                <li>A structured path from fundamentals to frontier topics</li>
              </ul>
              <div className="soft-panel about-mission-callout">
                <p>Make advanced quantum learning accessible, interactive, and engineering-focused.</p>
              </div>
            </div>
            <div className="about-mission-visual">
              <MissionVisual />
            </div>
          </div>
        </Section.Shell>
      </Motion.div>

      {/* ── What's inside (3D tilt feature cards) ── */}
      <Motion.div className="about-section" {...reveal}>
        <h2 className="about-pillars-heading">
          <Boxes size={22} className="about-heading-icon" /> What’s Inside
        </h2>
        <div className="about-features-grid">
          {FEATURES.map((f, i) => <FeatureCard key={f.title} index={i} {...f} />)}
        </div>
      </Motion.div>

      {/* ── Interactive qubit ── */}
      <Motion.div className="about-section" {...reveal}>
        <div className="about-qubit soft-panel">
          <span className="card-motif card-motif--tl" aria-hidden="true"><MotifIcon name="Spin" /></span>
          <span className="card-motif card-motif--br" aria-hidden="true"><MotifIcon name="Photon" /></span>
          <div className="about-qubit-copy">
            <span className="about-hero-eyebrow">
              <Atom size={14} /> Try it yourself
            </span>
            <h2 className="about-qubit-title">A qubit is more than 0 or 1</h2>
            <p className="about-qubit-text">
              Drag the sphere to steer the state vector. A qubit lives on the surface of the Bloch
              sphere as
              {' '}<code>|ψ⟩ = cos(θ/2)|0⟩ + e^{'{iφ}'} sin(θ/2)|1⟩</code> — the same mathematics every
              simulation on this platform is built on. Watch the measurement probabilities shift as you
              move between the poles.
            </p>
            <Link to="/sandbox" className="about-hero-secondary">
              Build a full circuit <ArrowRight size={15} />
            </Link>
          </div>
          <div className="about-qubit-stage">
            <QubitPlayground />
          </div>
        </div>
      </Motion.div>

      {/* ── See real code run (lab preview) ── */}
      <Motion.div className="about-section" {...reveal}>
        <div className="lab-preview-section">
          <div className="visualizer-pane">
            <Section.Intro
              icon={Terminal}
              label="Real Compiler"
              title="Write Qiskit, Run It For Real"
              accentColor="var(--accent)"
            />
            <p className="about-labpreview-text">
              The compiler isn’t a mockup — your Python runs server-side on real Qiskit, PennyLane,
              and Cirq in a sandboxed worker, and returns stdout plus Matplotlib plots. The drag-and-drop
              sandbox mirrors it with an instant in-browser statevector engine.
            </p>
            <div className="visualizer-output-grid">
              <div className="visualizer-indicator-box">
                <div className="visualizer-indicator-label">Simulation engine</div>
                <div className="visualizer-indicator-val" style={{ color: 'var(--success)' }}>Qiskit · Stim</div>
              </div>
              <div className="visualizer-indicator-box">
                <div className="visualizer-indicator-label">Sandbox qubits</div>
                <div className="visualizer-indicator-val">Up to 6</div>
              </div>
            </div>
            <Link to="/compiler" className="about-hero-secondary">
              Open the compiler <ArrowRight size={15} />
            </Link>
          </div>

          <div className="code-editor-mockup" aria-hidden="true">
            <div className="code-editor-header">
              <div className="code-editor-tabs">
                <div className="code-editor-tab active">bell_state.py</div>
                <div className="code-editor-tab">grover.py</div>
              </div>
              <Terminal size={14} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="code-editor-body">
              <div><span className="code-keyword">from</span> qiskit <span className="code-keyword">import</span> QuantumCircuit</div>
              <div><span className="code-keyword">from</span> qiskit_aer <span className="code-keyword">import</span> AerSimulator</div>
              <br />
              <div><span className="code-comment"># A 2-qubit Bell state</span></div>
              <div>qc = <span className="code-class">QuantumCircuit</span>(<span className="code-string">2</span>, <span className="code-string">2</span>)</div>
              <div>qc.<span className="code-method">h</span>(<span className="code-string">0</span>)              <span className="code-comment"># superposition</span></div>
              <div>qc.<span className="code-method">cx</span>(<span className="code-string">0</span>, <span className="code-string">1</span>)           <span className="code-comment"># entangle</span></div>
              <div>qc.<span className="code-method">measure</span>([<span className="code-string">0</span>, <span className="code-string">1</span>], [<span className="code-string">0</span>, <span className="code-string">1</span>])</div>
              <br />
              <div>counts = <span className="code-class">AerSimulator</span>().<span className="code-method">run</span>(qc).<span className="code-method">result</span>().<span className="code-method">get_counts</span>()</div>
              <div><span className="code-method">print</span>(counts)   <span className="code-comment"># {'{'}'00': ~512, '11': ~512{'}'}</span></div>
            </div>
          </div>
        </div>
      </Motion.div>

      {/* ── Core pillars ── */}
      <Motion.div className="about-section" {...reveal}>
        <h2 className="about-pillars-heading">Why It Works</h2>
        <div className="pillars-grid">
          {PILLARS.map((p) => <PillarCard key={p.title} {...p} />)}
        </div>
      </Motion.div>

      {/* ── Learning tracks roadmap ── */}
      <Motion.div className="about-section" {...reveal}>
        <Section.Shell className="about-tracks-card">
          <span className="card-motif card-motif--corner" aria-hidden="true"><MotifIcon name="Interferometer" /></span>
          <span className="card-motif card-motif--bl" aria-hidden="true"><MotifIcon name="GradCap" /></span>
          <Section.Intro
            icon={Layers}
            label="Learning Path"
            title="A Path From Curious to Capable"
            accentColor="var(--section-quiz)"
          />
          <div className="about-tracks-layout about-tracks-layout--swapped">
            <div className="about-tracks">
              {TRACKS.map((tr, i) => {
                const c = TRACK_COLORS[tr.key]
                return (
                  <div
                    key={tr.key}
                    className="about-track"
                    style={{ '--_tk': c.color, '--_tk-rgb': c.rgb }}
                  >
                    <div className="about-track-rail">
                      <span className="about-track-dot" />
                      {i < TRACKS.length - 1 && <span className="about-track-line" />}
                    </div>
                    <div className="about-track-body">
                      <div className="about-track-head">
                        <span className="about-track-label">{tr.label}</span>
                        <span className="about-track-count">{tr.lessons} lessons</span>
                      </div>
                      <p className="about-track-blurb">{tr.blurb}</p>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="about-tracks-visual">
              <LearningPathVisual />
            </div>
          </div>
        </Section.Shell>
      </Motion.div>

      {/* ── CTA ── */}
      <Motion.div className="cta-section about-cta" {...reveal}>
        <div className="about-cta-shine" aria-hidden="true" />
        <h2 className="cta-title">Start Building With Quantum Systems</h2>
        <p className="cta-description">
          Explore interactive lessons, experiment with real quantum circuits, and work through
          hands-on projects from fundamentals to the research frontier.
        </p>
        <div className="about-hero-actions about-cta-actions">
          <Link to="/lesson/qubits_states" className="btn-cta">
            Start Learning <ArrowRight size={18} />
          </Link>
          <Link to="/compiler" className="about-hero-secondary">
            Open the compiler <ArrowRight size={15} />
          </Link>
        </div>
      </Motion.div>
    </div>
  )
}
