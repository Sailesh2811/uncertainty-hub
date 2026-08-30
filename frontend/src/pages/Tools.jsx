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
            <h1 className="bench-title-main">The bench you work at, not the reading</h1>
          </div>
          <p className="bench-standfirst">
            Three instruments that belong to no particular lesson. Build a circuit
            and watch the state answer, write the result up with the circuit still
            live inside the page, or drop to real Python when the diagram has done
            all it can. Nothing here is graded and nothing has to be finished.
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
          <h2>Using them together</h2>
          <p>
            The three are meant to be used in that order, and the handoffs are
            real rather than decorative. A circuit built in the sandbox exports as
            OpenQASM, Qiskit or Cirq, and the same QASM imports back — so a
            circuit can leave for the compiler and return. A notebook page embeds
            a circuit as a live block rather than a screenshot, which means the
            write-up stays runnable long after you have forgotten what you set the
            shot count to. Keep one note per practical: what you built, what you
            measured, and where the number sat relative to the paper's.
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
