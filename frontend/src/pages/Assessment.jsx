import { useState } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ClipboardCheck, Target, CircuitBoard, Code2, Cpu, ArrowRight } from 'lucide-react'
import { Segmented } from '../components/ui'
import { TESTS } from '../lib/assessment/tests.js'
import { CHALLENGE_KINDS } from '../lib/assessment/challenges.js'
import './Assessment.css'

/**
 * Assessment — the fourth destination, beside the syllabus, the practicals and
 * the bench. A grid of curated tests, one topic each, plus a "Challenge" grid
 * of single-question runs (circuit, code, or a hardware-stack build). Same
 * furniture as Tools.css and Projects.css — ruled bars, mono numbering — so
 * this reads as the same publication as the other three.
 */

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

const CHALLENGE_KIND_META = {
  circuit: { icon: CircuitBoard, label: 'Circuit' },
  code: { icon: Code2, label: 'Code' },
  hardware: { icon: Cpu, label: 'Hardware' },
}

function TestCard({ test, index }) {
  return (
    <li>
      <Link to={`/assessment/test/${test.id}`} className="asmt-card" aria-label={`Take ${test.title}`}>
        <span className="asmt-card-top">
          <span className="asmt-num">{String(index + 1).padStart(2, '0')}</span>
          <span className="asmt-tag">{test.level}</span>
        </span>

        <h3 className="asmt-card-title">{test.title}</h3>
        <p className="asmt-card-summary">{test.summary}</p>

        <span className="asmt-card-foot">
          <span>{test.questions.length} question{test.questions.length === 1 ? '' : 's'}</span>
          <span className="asmt-card-open">
            Start <ArrowRight size={13} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </li>
  )
}

function ChallengeCard({ challenge, index }) {
  const meta = CHALLENGE_KIND_META[challenge.kind]
  const Icon = meta.icon
  return (
    <li>
      <Link
        to={`/assessment/challenge/${challenge.kind}/${challenge.id}`}
        className="asmt-card"
        aria-label={`Try ${challenge.name}`}
      >
        <span className="asmt-card-top">
          <span className="asmt-num">{String(index + 1).padStart(2, '0')}</span>
          <span className="asmt-tag asmt-tag--kind">
            <Icon size={11} aria-hidden="true" /> {meta.label}
          </span>
        </span>

        <h3 className="asmt-card-title">{challenge.name}</h3>
        <p className="asmt-card-summary">{challenge.brief}</p>

        <span className="asmt-card-foot">
          <span>{challenge.level}</span>
          <span className="asmt-card-open">
            Try it <ArrowRight size={13} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </li>
  )
}

export default function Assessment() {
  const [mode, setMode] = useState('tests')
  const allChallenges = [
    ...CHALLENGE_KINDS.circuit,
    ...CHALLENGE_KINDS.code,
    ...CHALLENGE_KINDS.hardware,
  ]

  return (
    <div className="asmt-page">
      <header className="asmt-masthead">
        <div className="asmt-masthead-top">
          <div>
            <p className="asmt-eyebrow">
              <ClipboardCheck size={13} /> Assessment
            </p>
            <h1 className="asmt-title-main">
              {mode === 'tests' ? 'Test what you actually understand' : 'One problem, no partial credit'}
            </h1>
          </div>
          <p className="asmt-standfirst">
            {mode === 'tests'
              ? 'A test is a handful of questions on one topic — multiple choice, a circuit to build, or a program to complete. Answer, and the panel on the right shows what your answer actually does.'
              : 'A challenge is a single problem: build a circuit against a fidelity target, complete a program against real output, or assemble an abstract quantum-computer stack. Scored live as you work, the same as the Sandbox\'s own challenges.'}
          </p>
        </div>

        <Segmented className="asmt-toggle">
          <button
            type="button"
            className={`asmt-toggle-btn${mode === 'tests' ? ' is-active' : ''}`}
            onClick={() => setMode('tests')}
          >
            <ClipboardCheck size={14} /> Tests
          </button>
          <button
            type="button"
            className={`asmt-toggle-btn${mode === 'challenges' ? ' is-active' : ''}`}
            onClick={() => setMode('challenges')}
          >
            <Target size={14} /> Challenge
          </button>
        </Segmented>
      </header>

      {mode === 'tests' ? (
        <Motion.ol className="asmt-grid" {...reveal} key="tests">
          {TESTS.map((test, i) => (
            <TestCard key={test.id} test={test} index={i} />
          ))}
        </Motion.ol>
      ) : (
        <Motion.ol className="asmt-grid" {...reveal} key="challenges">
          {allChallenges.map((challenge, i) => (
            <ChallengeCard key={`${challenge.kind}-${challenge.id}`} challenge={challenge} index={i} />
          ))}
        </Motion.ol>
      )}
    </div>
  )
}
