import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { TRACKS } from '../lib/lessons.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import './Learn.css'

/**
 * Learn — the lesson index, set as a syllabus.
 *
 * This page used to be four stock photographs in rounded cards above a
 * marketing footer, which is the layout of a course marketplace. The material
 * underneath is a curriculum, so it is now presented as one: a numbered table
 * of contents, each level carrying its scope, its prerequisite and its full
 * lesson list, so a reader can see the whole shape of the subject on one
 * screen and start anywhere in it. The register matches the overview page —
 * serif for reading, mono for anything measured or labelled.
 */

// Three.js is a heavy dependency and the figure is illustrative rather than
// load-bearing. Split it out so the syllabus paints first and the apparatus
// arrives when it arrives.
const HeroPhotonic3D = lazy(() => import('../components/HeroPhotonic3D'))

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

// Editorial matter per track. The lesson lists themselves come from
// lib/lessons.js — the one source of truth — so this only carries what a
// syllabus adds on top: what the level covers, and what it assumes.
const PARTS = {
  beginner: {
    part: '1',
    name: 'Beginner',
    cta: 'Begin Level 1',
    scope: 'Build a strong foundation in quantum computing by learning qubits, quantum states, superposition, measurement, quantum gates, and entanglement. This level introduces the core concepts that form the basis of every quantum algorithm.',
    prereq: 'Basic knowledge of complex numbers and matrix multiplication.',
    outcomes: [
      'Represent quantum states using Dirac notation.',
      'Understand single-qubit gates and measurements.',
      'Build and analyze simple quantum circuits.',
      'Explain the principles of superposition and entanglement.',
    ],
  },
  intermediate: {
    part: '2',
    name: 'Intermediate',
    cta: 'Begin Level 2',
    scope: 'Expand from individual qubits to multi-qubit systems and quantum algorithms. Explore quantum interference, the Quantum Fourier Transform, Phase Estimation, and understand why quantum error correction is essential for practical quantum computing.',
    prereq: 'Completion of Level 1 or an equivalent understanding of Dirac notation and tensor products.',
    outcomes: [
      'Work with multi-qubit quantum systems.',
      'Explain the operation of major quantum algorithms.',
      'Analyze quantum interference.',
      'Understand the fundamentals of quantum error correction.',
    ],
  },
  advance: {
    part: '3',
    name: 'Advanced',
    cta: 'Begin Level 3',
    // Named to match the actual lesson list: Shor, Hamiltonian simulation,
    // QAOA, quantum walks, surface codes. The variational lessons live in
    // Level 2 (VQE) and Level 4 (VQA), so they are not claimed here.
    scope: 'Study advanced quantum algorithms — Shor’s factoring, Hamiltonian simulation, QAOA for optimization, and quantum walks — then fault-tolerant computing through the surface code. Learn how quantum algorithms are designed, analyzed, and evaluated for real-world quantum hardware.',
    prereq: 'Completion of Level 2 and familiarity with unitary operators and computational complexity.',
    outcomes: [
      'Analyze advanced quantum algorithms.',
      'Estimate qubit requirements and circuit depth.',
      'Evaluate computational complexity.',
      'Understand modern approaches to fault-tolerant quantum computing.',
    ],
  },
  research: {
    part: '4',
    name: 'Research',
    cta: 'Begin Research',
    scope: 'Explore the latest developments in quantum computing through research-oriented lessons, each paired with a simulator built for that topic. Investigate current challenges while experimenting with ideas inspired by real scientific research.',
    prereq: 'Completion of Level 3 and a strong understanding of the mathematical foundations of quantum computing.',
    outcomes: [
      'Read and understand quantum computing research papers.',
      'Explore active research areas.',
      'Reproduce and analyze published techniques.',
      'Develop and evaluate your own research ideas.',
    ],
  },
}

function Part({ track, index }) {
  const meta = PARTS[track.key]
  const first = track.lessons[0]
  const TrackIcon = track.icon

  return (
    <Motion.section className="syllabus-part" {...reveal} transition={{ ...reveal.transition, delay: index * 0.06 }}>
      {/* Header bar: the level number and the count, both measured quantities */}
      <header className="syllabus-part-head">
        <span className="syllabus-part-icon" aria-hidden="true">
          <TrackIcon size={17} />
        </span>
        <span className="syllabus-part-number">Level {meta.part}</span>
        <h2 className="syllabus-part-title">
          {meta.name}
          <span className="syllabus-part-topic">{track.topic}</span>
        </h2>
        {/* "lessons" for every track: the research entries are lessons too
            (theory + a simulator, no quiz). "Studio" means the Research
            Workspace, which is a different feature and not linked from here. */}
        <span className="syllabus-part-count">
          {track.lessons.length} lessons
        </span>
      </header>

      <div className="syllabus-part-body">
        <div className="syllabus-part-prose">
          <p className="syllabus-scope">{meta.scope}</p>

          <dl className="syllabus-meta">
            <div>
              <dt>Prerequisites</dt>
              <dd>{meta.prereq}</dd>
            </div>
            <div>
              <dt>Learning outcomes</dt>
              <dd>
                By the end of this level, you will be able to:
                <ul className="syllabus-outcomes">
                  {meta.outcomes.map(o => <li key={o}>{o}</li>)}
                </ul>
              </dd>
            </div>
          </dl>

          <Link to={`${track.linkPrefix}${first.id}${track.suffix || ''}`} className="syllabus-begin">
            {meta.cta} <ArrowRight size={14} />
          </Link>
        </div>

        {/* The contents list. Numbered within the level, because position in a
            sequence is the single most useful thing to know about a lesson —
            then the lesson's own mark, so the column can be read by subject
            as well as by order. */}
        <ol className="syllabus-contents">
          {track.lessons.map((lesson, i) => {
            const LessonIcon = lessonIcon(lesson.id)
            return (
            <li key={lesson.id}>
              <Link to={`${track.linkPrefix}${lesson.id}${track.suffix || ''}`} className="syllabus-entry">
                <span className="syllabus-entry-num">
                  {meta.part}.{String(i + 1).padStart(2, '0')}
                </span>
                <span className="syllabus-entry-mark" aria-hidden="true">
                  <LessonIcon size={14} />
                </span>
                <span className="syllabus-entry-label">{lesson.label}</span>
                <span className="syllabus-entry-rule" aria-hidden="true" />
              </Link>
            </li>
            )
          })}
        </ol>
      </div>
    </Motion.section>
  )
}

export default function Learn() {
  const total = TRACKS.reduce((n, t) => n + t.lessons.length, 0)

  return (
    <div className="learn-page">
      {/* ── Masthead ── */}
      <header className="learn-masthead">
        <div className="learn-masthead-copy">
          <p className="learn-eyebrow">Curriculum</p>
          <h1 className="learn-title">
            Learn Quantum Computing from the
            <br />
            Fundamentals to Research
          </h1>
          {/* "coding exercises" is deliberately not claimed here: no lesson has
              a code section — code lives in the Compiler and the project
              workspaces, both linked below. Assessments run to Level 3; the
              research lessons carry open questions instead of a quiz. */}
          <p className="learn-standfirst">
            A structured curriculum with <strong>four levels and {total} lessons</strong>,
            carefully designed to build your knowledge step by step. Every lesson
            combines intuitive explanations, mathematical foundations, and
            interactive simulations to help you truly understand quantum
            computing—not just memorize it. Levels 1–3 close with an assessment;
            Level 4 closes with the open research questions.
          </p>

          <div className="learn-masthead-actions">
            <Link to="/lesson/qubits_states" className="learn-start">
              Start Learning <ArrowRight size={15} />
            </Link>
            <Link to="/sandbox" className="learn-secondary">
              Explore Sandbox
            </Link>
          </div>
        </div>

        <figure className="learn-figure">
          <Suspense fallback={<div className="learn-figure-placeholder" />}>
            <HeroPhotonic3D />
          </Suspense>
          {/* Caption verified against HeroPhotonic3D: the arms are balanced, the
              phase shifter sits in arm A only, and the detector percentages on
              screen are the cos²/sin² pair quoted here. */}
          <figcaption>
            <strong>Fig. 1</strong> — A photonic Mach–Zehnder interferometer. One
            photon takes both arms at once; the phase shifter advances arm A by φ,
            and the second beamsplitter turns that phase into detection
            probabilities cos²(φ/2) and sin²(φ/2). Colour tracks the phase.
          </figcaption>
        </figure>
      </header>

      {/* ── The syllabus ── */}
      <div className="learn-parts">
        {TRACKS.map((track, i) => (
          <Part key={track.key} track={track} index={i} />
        ))}
      </div>

      {/* ── Colophon: where to go once the reading runs out ── */}
      <Motion.section className="learn-colophon" {...reveal}>
        <h2>Beyond the Curriculum</h2>
        <p>
          Learning extends beyond the lessons. Use our interactive tools to
          design quantum circuits, execute code, and build real-world
          projects.
        </p>
        <p className="learn-colophon-label">Explore more</p>
        <nav className="learn-colophon-links">
          <Link to="/sandbox">Quantum Sandbox</Link>
          <Link to="/compiler">Quantum Compiler</Link>
          <Link to="/projects">Project Hub</Link>
        </nav>
      </Motion.section>
    </div>
  )
}
