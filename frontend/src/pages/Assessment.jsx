import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardCheck, Target, CircuitBoard, Code2, Cpu, ArrowRight, ShieldCheck, Lock } from 'lucide-react'
import { TESTS } from '../lib/assessment/tests.js'
import { CHALLENGE_KINDS } from '../lib/assessment/challenges.js'
import { fetchMyContests, participantState } from '../lib/contests.js'
import { getUser, onAuthChange } from '../lib/auth.js'
import ContentSearch from '../components/ContentSearch.jsx'
import { tokenize, matches, resultLabel } from '../lib/contentSearch.js'
import './Assessment.css'

/**
 * Assessment — the fourth destination, beside the syllabus, the practicals and
 * the bench. A grid of curated tests, one topic each, plus a "Challenge" grid
 * of single-question runs (circuit, code, or a hardware-stack build). Same
 * furniture as Tools.css (billed rank numbers, an outlined action that
 * inverts on hover) so the destinations read as one publication. Nothing
 * fades in on scroll: the grid is static, the Lineup rule for reading
 * surfaces, and a reveal that never fired used to leave this page empty.
 */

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
          <span className="asmt-tag">{test.level}</span>
          <span className="asmt-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        </span>

        <h3 className="asmt-card-title">{test.title}</h3>
        <p className="asmt-card-summary">{test.summary}</p>

        <span className="asmt-card-foot">
          <span>{test.questions.length} question{test.questions.length === 1 ? '' : 's'}</span>
          <span className="asmt-card-open">
            Start <ArrowRight size={14} aria-hidden="true" />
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
          <span className="asmt-tag asmt-tag--kind">
            <Icon size={13} aria-hidden="true" /> {meta.label}
          </span>
          <span className="asmt-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        </span>

        <h3 className="asmt-card-title">{challenge.name}</h3>
        <p className="asmt-card-summary">{challenge.brief}</p>

        <span className="asmt-card-foot">
          <span>{challenge.level}</span>
          <span className="asmt-card-open">
            Try it <ArrowRight size={14} aria-hidden="true" />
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
          <span className="asmt-tag asmt-tag--kind"><ShieldCheck size={13} aria-hidden="true" /> {contest.visibility === 'public' ? 'Weekly, open to all' : 'Invited'}</span>
          <span className="asmt-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        </span>

        <h3 className="asmt-card-title">{contest.title}</h3>
        <p className="asmt-card-summary">
          {contest.description || `${contest.duration_minutes} minutes, one attempt, graded by the server. 100 points a correct answer, up to 50 more for speed.`}
        </p>

        <span className="asmt-card-foot">
          <span className={`asmt-contest-state is-${state}`}>
            {(state === 'missed' || state === 'expired') && <Lock size={12} aria-hidden="true" />}
            {meta.label}
          </span>
          <span className="asmt-card-open">
            {meta.action} <ArrowRight size={14} aria-hidden="true" />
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
  const [query, setQuery] = useState('')
  const user = useSignedInUser()
  const mine = useMyContests(user)
  const liveCount = mine.contests.filter(c => ['open', 'running'].includes(participantState(c))).length
  const allChallenges = useMemo(() => [
    ...CHALLENGE_KINDS.circuit,
    ...CHALLENGE_KINDS.code,
    ...CHALLENGE_KINDS.hardware,
  ], [])

  // Only the two static rosters are searchable. Contests are whatever the
  // server says is open for this reader, usually one or none, so a filter
  // there would be a box that never has anything to do.
  const searchable = mode === 'tests' || mode === 'challenges'
  const tokens = useMemo(() => tokenize(query), [query])

  const shownTests = useMemo(
    () => TESTS.filter(t => matches(tokens, t.title, t.summary, t.level)),
    [tokens],
  )
  // A challenge calls its title `name` and its blurb `brief`, where a test
  // uses `title` and `summary`.
  const shownChallenges = useMemo(
    () => allChallenges.filter(c => matches(tokens, c.name, c.brief, c.level, c.kind)),
    [tokens, allChallenges],
  )

  const shownCount = mode === 'tests' ? shownTests.length : shownChallenges.length
  const noun = mode === 'tests' ? 'test' : 'challenge'
  // The contest tab is for signed-in readers only: an invite is matched
  // against the account's address, and a signed-out reader has none.
  const modes = [
    { key: 'tests', icon: ClipboardCheck, label: 'Tests', count: TESTS.length },
    { key: 'challenges', icon: Target, label: 'Challenges', count: allChallenges.length },
    ...(user ? [{ key: 'contests', icon: ShieldCheck, label: 'Contests', count: liveCount > 0 ? liveCount : null }] : []),
  ]

  return (
    <div className="asmt-page">
      <header className="asmt-masthead">
        <div className="asmt-masthead-top">
          <div>
            <p className="asmt-eyebrow">
              Assessment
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

        <nav className="asmt-modes" aria-label="Kind of assessment">
          {modes.map(({ key, icon: Icon, label, count }) => (
            <button
              key={key}
              type="button"
              className={`asmt-mode${mode === key ? ' is-active' : ''}`}
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
              {count != null && <span className="asmt-mode-count">{count}</span>}
            </button>
          ))}
        </nav>

        {searchable ? (
          <ContentSearch
            className="asmt-search"
            value={query}
            onChange={setQuery}
            placeholder={mode === 'tests' ? 'Search tests' : 'Search challenges'}
            label={`Search ${mode} by name or subject`}
            resultText={resultLabel(shownCount, noun)}
          />
        ) : null}
      </header>

      {mode === 'contests' ? (
        mine.loading ? (
          <p className="asmt-note" aria-busy="true">Loading your contests…</p>
        ) : mine.error ? (
          <p className="asmt-note is-error" role="alert">{mine.error}</p>
        ) : mine.contests.length === 0 ? (
          <p className="asmt-note">
            No contest is open right now. The weekly contest appears here when it is scheduled, and any contest an organiser invites you to shows up as well.
          </p>
        ) : (
          <ol className="asmt-grid" key="contests">
            {mine.contests.map((contest, i) => (
              <ContestCard key={contest.id} contest={contest} index={i} />
            ))}
          </ol>
        )
      ) : shownCount === 0 ? (
        <div className="asmt-empty">
          <p className="asmt-note">No {noun} matches that.</p>
          <button type="button" className="asmt-empty-clear" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      ) : mode === 'tests' ? (
        <ol className="asmt-grid" key="tests">
          {shownTests.map((test) => (
            // Index is the test's place in the roster, not in the filtered
            // list, so a card keeps its billed number while searching.
            <TestCard key={test.id} test={test} index={TESTS.indexOf(test)} />
          ))}
        </ol>
      ) : (
        <ol className="asmt-grid" key="challenges">
          {shownChallenges.map((challenge) => (
            <ChallengeCard
              key={`${challenge.kind}-${challenge.id}`}
              challenge={challenge}
              index={allChallenges.indexOf(challenge)}
            />
          ))}
        </ol>
      )}
    </div>
  )
}
