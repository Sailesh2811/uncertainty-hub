import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { BRAND_NAME } from '../lib/branding.js'
import { cardAccentStyle } from '../lib/theme.js'
import HeroAtom from '../components/HeroAtom'
import brandLogo from '../assets/Qualium-AI-Logo.png'

const TRACKS = [
  {
    key: 'beginner',
    label: 'Start with the fundamentals',
    subtitle: 'Track: Beginner foundation',
    description: 'Learn qubits, gates, measurement, superposition, and entanglement.',
    firstLesson: 'qubits_states',
    cta: 'Start this track',
    imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=400&h=400',
  },
  {
    key: 'intermediate',
    label: 'Master core quantum skills',
    subtitle: 'Track: Intermediate systems',
    description: "Explore multi-qubit systems, algorithms like QFT and Grover's, and error correction.",
    firstLesson: 'multi_qubit_system',
    cta: 'Continue learning',
    imageUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&q=80&w=400&h=400',
  },
  {
    key: 'advance',
    label: 'Advanced Algorithms',
    subtitle: 'Track: Specialization',
    description: "Dive deep into state-of-the-art algorithms: QAOA, Shor's, and Surface Codes.",
    firstLesson: 'shors_algorithm',
    cta: 'Explore advanced',
    imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=400&h=400',
  },
  {
    key: 'research',
    label: 'Explore Research Frontiers',
    subtitle: 'Track: Innovation',
    description: 'Active research frontiers with interactive research-grade simulators for QML and VQA.',
    firstLesson: 'variational_quantum_algorithms',
    suffix: '?level=research',
    cta: 'Enter research lab',
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=400&h=400',
  },
]

function CourseCard({ track }) {
  return (
    <div className="course-card" style={cardAccentStyle(track.key)}>
      <div className="course-card-body">
        <div>
          <h3 className="course-card-title">{track.label}</h3>
          <div className="course-card-meta">
            <p className="course-card-track">{track.subtitle}</p>
            <p className="course-card-description">{track.description}</p>
          </div>
        </div>
        <Link to={`/lesson/${track.firstLesson}${track.suffix || ''}`} className="course-card-cta">
          {track.cta}
        </Link>
      </div>
      <div className="course-card-image">
        <img src={track.imageUrl} alt={track.label} />
        <div className="course-card-image-overlay" />
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <div className="page-container">
      <div className="page-hero">
        <div className="page-hero-content">
          <h1 className="page-hero-title">
            Learn quantum <br className="hidden md:inline" /> computing
          </h1>
          <p className="page-hero-description">
            Start learning and applying quantum computing with Qaulium through our library of specialized lessons and research-grade simulators.
          </p>
          <Link to="/lesson/qubits_states" className="btn-cta">
            View all lessons <ArrowRight size={16} />
          </Link>
        </div>
        <HeroAtom />
      </div>

      <div className="course-grid">
        {TRACKS.map(track => (
          <CourseCard key={track.key} track={track} />
        ))}
      </div>

      <div className="page-footer">
        <div>
          <h2 className="page-footer-title">Advance your research</h2>
          <p className="page-hero-description">
            Access state-of-the-art simulators for Variational Quantum Algorithms, Chemistry, and Machine Learning.
          </p>
          <Link to="/lesson/variational_quantum_algorithms?level=research" className="btn-primary">
            Explore Research Track <ArrowRight size={16} />
          </Link>
        </div>
        <img src={brandLogo} alt={BRAND_NAME} className="page-footer-logo" />
      </div>
    </div>
  )
}
