import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ClipboardCheck, Target, CircuitBoard, Code2, Cpu, ArrowRight, ShieldCheck, Lock } from 'lucide-react'
import { Segmented } from '../components/ui'
import { TESTS } from '../lib/assessment/tests.js'
import { CHALLENGE_KINDS } from '../lib/assessment/challenges.js'
import { fetchMyContests, participantState } from '../lib/contests.js'
import { getUser, onAuthChange } from '../lib/auth.js'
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

// What a contest card says about where the reader stands, and what its link
// reads. One table so the label and the call to action cannot disagree.
const CONTEST_STATE = {
  open: { label: 'Open now', action: 'Start' },
  running: { label: 'In progress', action: 'Resume' },
  upcoming: { label: 'Not started yet', action: 'Details' },
  submitted: { label: 'Submitted', action: 'View' },
  expired: { label: 'Time ran out', action: 'View' },
  missed: { label: 'Closed', action: 'Details' },
}

function ContestCard({ contest, index }) {
  const state = participantState(contest)
  const meta = CONTEST_STATE[state] || CONTEST_STATE.upcoming
  return (
    <li>
      <Link to={`/assessment/contest/${contest.slug}`} className="asmt-card" aria-label={`${meta.action} ${contest.title}`}>
        <span className="asmt-card-top">
          <span className="asmt-num">{String(index + 1).padStart(2, '0')}</span>
          <span className="asmt-tag asmt-tag--kind"><ShieldCheck size={11} aria-hidden="true" /> {contest.visibility === 'public' ? 'Weekly, open to all' : 'Invited'}</span>
        </span>

        <h3 className="asmt-card-title">{contest.title}</h3>
        <p className="asmt-card-summary">
          {contest.description || `${contest.duration_minutes} minutes, one attempt, graded by the server. 100 points a correct answer, up to 50 more for speed.`}
        </p>

        <span className="asmt-card-foot">
          <span className={`asmt-contest-state is-${state}`}>
            {(state === 'missed' || state === 'expired') && <Lock size={11} aria-hidden="true" />}
            {meta.label}
          </span>
          <span className="asmt-card-open">
            {meta.action} <ArrowRight size={13} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </li>
  )
}

/**
 * The reader's invited contests. Fetched only when signed in, because an
 * invite is matched against the account's address and a signed-out reader has
 * none. A failure is shown, not hidden: "you have no contests" and "we could
 * not ask" must not look the same to someone who was told to expect one.
 */
function useSignedInUser() {
  // Assessment is a public route, outside RequireAuth, so the verified-user
  // context is empty here. The same arrangement Layout uses: the cached user
  // for the first paint, then whatever the auth subscription says.
  const [user, setUser] = useState(getUser)
  useEffect(() => {
    const subscription = onAuthChange(setUser)
    return () => subscription?.unsubscribe?.()
  }, [])
  return user
}

function useMyContests(user) {
  const [state, setState] = useState({ contests: [], loading: false, error: null })
  // Keyed by uid, not by the user object: a token refresh hands back a new
  // object for the same person, and refetching the list on every refresh
  // would be a request an hour for nothing.
  const uid = user?.id
  useEffect(() => {
    if (!uid) return undefined
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the loading flag belongs to this fetch
    setState(s => ({ ...s, loading: true, error: null }))
    fetchMyContests()
      .then(data => { if (alive) setState({ contests: data.contests || [], loading: false, error: null }) })
      .catch(err => { if (alive) setState({ contests: [], loading: false, error: err.message }) })
    return () => { alive = false }
  }, [uid])
  return uid ? state : { contests: [], loading: false, error: null }
}

export default function Assessment() {
  const [mode, setMode] = useState('tests')
  const user = useSignedInUser()
  const mine = useMyContests(user)
  const liveCount = mine.contests.filter(c => ['open', 'running'].includes(participantState(c))).length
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
              {mode === 'tests' ? 'Test your quantum knowledge for real'
                : mode === 'challenges' ? 'Quantum challenges, no partial credit'
                : 'Your quantum contests'}
            </h1>
          </div>
          <p className="asmt-standfirst">
            {mode === 'contests'
              ? 'A contest is a timed test with a leaderboard. The weekly contest is open to everyone signed in; others are by invitation. One attempt, the clock does not stop, the server marks every answer, and faster correct answers earn more points.'
              : mode === 'tests'
              ? 'Reading a lesson is one thing. Using it is another. Each test is a few questions on one topic: multiple choice, a circuit to build or a program to finish. When you answer, the panel beside it shows what your answer actually does.'
              : 'A challenge is a single problem. Build a circuit that hits a fidelity target, finish a program so it prints the right output, or assemble the hardware stack of a quantum computer. Your score updates live as you work.'}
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
          {user && (
            <button
              type="button"
              className={`asmt-toggle-btn${mode === 'contests' ? ' is-active' : ''}`}
              onClick={() => setMode('contests')}
            >
              <ShieldCheck size={14} /> Contests{liveCount > 0 ? ` (${liveCount})` : ''}
            </button>
          )}
        </Segmented>
      </header>

      {mode === 'contests' ? (
        mine.loading ? (
          <p className="asmt-standfirst">Loading your contests…</p>
        ) : mine.error ? (
          <p className="asmt-standfirst" role="alert">{mine.error}</p>
        ) : mine.contests.length === 0 ? (
          <p className="asmt-standfirst">
            No contest is open right now. The weekly contest appears here when it is scheduled, and any contest an organiser invites you to shows up as well.
          </p>
        ) : (
          <Motion.ol className="asmt-grid" {...reveal} key="contests">
            {mine.contests.map((contest, i) => (
              <ContestCard key={contest.id} contest={contest} index={i} />
            ))}
          </Motion.ol>
        )
      ) : mode === 'tests' ? (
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
