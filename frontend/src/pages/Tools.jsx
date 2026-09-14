import { Link, useNavigate } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight, Lock } from 'lucide-react'
import { TOOLS } from '../lib/tools.js'
import { canAccessCompiler } from '../lib/access.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import './Tools.css'

/**
 * Tools — the workbench.
 *
 * The third destination, beside the syllabus and the practicals. These three
 * used to live at the bottom of the lesson sidebar, which put them one scroll
 * below the research track and made them read as an appendix to it. They are
 * not: you reach for the sandbox in the middle of a lesson, the notebook after
 * a practical, and the compiler when neither of those is enough. Giving them a
 * page of their own is what lets them say what they are for.
 *
 * Same furniture as Learn.css and Projects.css — ruled bars, mono numbering,
 * serif prose — so the three destinations read as one publication.
 */

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

function Bench({ tool, index, locked, onLocked }) {
  const Icon = tool.icon

  const body = (
    <>
      <span className="bench-card-top">
        <span className="bench-num">{String(index + 1).padStart(2, '0')}</span>
        <span className="bench-topic">{tool.tag}</span>
        {locked && (
          <span className="bench-lock">
            <Lock size={11} aria-hidden="true" /> Sign in
          </span>
        )}
      </span>

      <span className="bench-icon" aria-hidden="true">
        <Icon size={20} />
      </span>

      <h3 className="bench-title">{tool.name}</h3>
      <p className="bench-summary">{tool.summary}</p>
      <p className="bench-detail">{tool.detail}</p>

      <ul className="bench-does">
        {tool.does.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <span className="bench-open">
        {locked ? 'Sign in to open' : `Open ${tool.name}`}
        <ArrowRight size={14} aria-hidden="true" />
      </span>
    </>
  )

  return (
    <li id={`tool-${tool.key}`}>
      {locked ? (
        <button
          type="button"
          className="bench-card is-locked"
          onClick={onLocked}
          aria-label={`${tool.name} — sign in required`}
        >
          {body}
        </button>
      ) : (
        <Link to={tool.path} className="bench-card" aria-label={`Open ${tool.name}`}>
          {body}
        </Link>
      )}
    </li>
  )
}

export default function Tools() {
  const user = useSessionUser()
  const navigate = useNavigate()

  return (
    <div className="bench-page">
      {/* ── Masthead ── */}
      <header className="bench-masthead">
        <div className="bench-masthead-top">
          <div>
            <p className="bench-eyebrow">Tools</p>
            <h1 className="bench-title-main">Simulate, write and run quantum code</h1>
          </div>
          <p className="bench-standfirst">
            Lessons explain an idea. These three tools let you test it yourself.
            Build a circuit and watch the quantum state respond, write up what you
            found with the circuit still live on the page, or switch to real Python
            when a diagram is not enough. Nothing here is graded, so experiment
            freely.
          </p>
        </div>

        <nav className="bench-contents" aria-label="Jump to a tool">
          <span className="bench-contents-cap">On this bench</span>
          {TOOLS.map((tool, i) => (
            <a key={tool.key} href={`#tool-${tool.key}`}>
              {String(i + 1).padStart(2, '0')} · {tool.name}
            </a>
          ))}
        </nav>
      </header>

      {/* ── The bench ── */}
      <Motion.ol className="bench-grid" {...reveal}>
        {TOOLS.map((tool, i) => (
          <Bench
            key={tool.key}
            tool={tool}
            index={i}
            locked={tool.requiresAuth && !canAccessCompiler(user)}
            onLocked={() => navigate('/login')}
          />
        ))}
      </Motion.ol>

      {/* ── How they fit together ── */}
      <Motion.section className="bench-colophon" {...reveal}>
        <div className="bench-colophon-main">
          <h2>Better together</h2>
          <p>
            Use them in this order, and let your work move between them. A
            circuit from the sandbox exports as OpenQASM, Qiskit or Cirq, and QASM
            imports back in, so a circuit can go to the compiler and come back. A
            notebook page holds a circuit as a live block, not a screenshot, so
            your write-up still runs months later. A good habit: one note per
            project, with what you built, what you measured and how it compared
            with the paper.
          </p>
        </div>
        <aside className="bench-colophon-aside" aria-label="The workbench">
          <p className="bench-index-cap">The order</p>
          <ol className="bench-ladder">
            {TOOLS.map((tool, i) => (
              <li key={tool.key}>
                <span className="bench-ladder-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="bench-ladder-label">{tool.name}</span>
                <span className="bench-ladder-tag">{tool.tag}</span>
              </li>
            ))}
          </ol>
        </aside>
      </Motion.section>
    </div>
  )
}
