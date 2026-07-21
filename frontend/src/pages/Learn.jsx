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

// Three.js is a heavy dependency and the atom is decorative. Split it out so
// the syllabus paints first and the figure arrives when it arrives.
const HeroAtom3D = lazy(() => import('../components/HeroAtom3D'))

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
    scope: 'The state vector and what can be done to it. Qubits as unit vectors in a two-dimensional complex space, the single-qubit gates as rotations, and the two phenomena with no classical analogue — superposition and entanglement — introduced through measurement rather than metaphor.',
    prereq: 'Complex numbers, and matrix multiplication.',
    outcome: 'Read and write a single-qubit state in Dirac notation, and predict the measurement statistics of a short circuit.',
  },
  intermediate: {
    part: '2',
    scope: 'Registers of several qubits, and the first algorithms that beat their classical counterparts. The Fourier transform and phase estimation are developed as the shared machinery behind most of what follows, and the track closes on why noise makes error correction unavoidable.',
    prereq: 'Level 1, or equivalent fluency with Dirac notation and the tensor product.',
    outcome: 'Trace an algorithm through its interference argument, and explain what a code distance buys you.',
  },
  advance: {
    part: '3',
    scope: 'Full algorithms carried through to their complexity claims: factoring, Hamiltonian simulation, optimisation by variational methods, and the surface code as the leading route to a fault-tolerant machine.',
    prereq: 'Level 2, plus comfort with unitary operators and asymptotic complexity.',
    outcome: 'Reason about the resource cost of a quantum algorithm, in qubits and in gate depth.',
  },
  research: {
    part: '4',
    scope: 'Open problems, presented as they actually stand. Each topic pairs a survey of the current position with a research-grade studio you can run — no claim here is settled, and the simulators are built to let you find the places where the theory bends.',
    prereq: 'Level 3 and its mathematics.',
    outcome: 'Locate the live disagreements in a subfield, and test one of them yourself.',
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
        <h2 className="syllabus-part-title">{track.label}</h2>
        <span className="syllabus-part-count">
          {track.lessons.length} {track.key === 'research' ? 'studios' : 'lessons'}
        </span>
      </header>

      <div className="syllabus-part-body">
        <div className="syllabus-part-prose">
          <p className="syllabus-scope">{meta.scope}</p>

          <dl className="syllabus-meta">
            <div>
              <dt>Assumes</dt>
              <dd>{meta.prereq}</dd>
            </div>
            <div>
              <dt>By the end</dt>
              <dd>{meta.outcome}</dd>
            </div>
          </dl>

          <Link to={`${track.linkPrefix}${first.id}${track.suffix || ''}`} className="syllabus-begin">
            Begin Level {meta.part} <ArrowRight size={14} />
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
            Quantum computing,
            <br />
            from the state vector up
          </h1>
          <p className="learn-standfirst">
            Four levels and {total} lessons, ordered so that nothing depends on
            something you have not met. Each lesson moves through intuition, the
            mathematics that makes it precise, a simulator you can manipulate,
            and a check on whether it landed.
          </p>

          <div className="learn-masthead-actions">
            <Link to="/lesson/qubits_states" className="learn-start">
              Start at the beginning <ArrowRight size={15} />
            </Link>
            <Link to="/sandbox" className="learn-secondary">
              Or open the sandbox
            </Link>
          </div>
        </div>

        <figure className="learn-figure">
          <Suspense fallback={<div className="learn-figure-placeholder" />}>
            <HeroAtom3D />
          </Suspense>
          <figcaption>
            Fig. 1 — Electron shells as probability density rather than orbit.
            Hue marks phase, from cyan through to magenta.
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
        <h2>Beyond the syllabus</h2>
        <p>
          The lessons are the argument; the tools are where you test it. The
          sandbox builds circuits gate by gate against a live state vector, the
          compiler runs real Qiskit server-side, and the project workspaces pair
          each build with a stepwise code track.
        </p>
        <nav className="learn-colophon-links">
          <Link to="/sandbox">Circuit sandbox</Link>
          <Link to="/compiler">Python compiler</Link>
          <Link to="/projects">Project workspaces</Link>
          <Link to="/papers">Research papers</Link>
        </nav>
      </Motion.section>
    </div>
  )
}
