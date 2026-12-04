import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ClipboardCheck, Target, CircuitBoard, Code2, Cpu, ArrowRight, ShieldCheck, Lock, Trophy, FolderUp,
} from 'lucide-react'
import { TESTS } from '../lib/assessment/tests.js'
import { CHALLENGE_KINDS } from '../lib/assessment/challenges.js'
import { MODES, SECTIONS } from '../lib/assessment/sections.js'
import {
  fetchAssessmentAttempts, fetchChallengeAttempts, summariseChallengeAttempts, summariseTestAttempts,
} from '../lib/assessment/attempts.js'
import { fetchMyContests, participantState } from '../lib/contests.js'
import { passCount } from '../components/assessment/grading.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import ContentSearch from '../components/ContentSearch.jsx'
import { tokenize, matches, resultLabel } from '../lib/contentSearch.js'
import './Assessment.css'

/**
 * Assessment — the fourth destination, beside the syllabus, the practicals and
 * the bench. Three kinds of evidence, one per mode: practice tests (several
 * questions on one topic), challenges (one problem each, scored as you work)
 * and contests (timed, graded by the server).
 *
 * User: a learner who has read some lessons. Task: pick the right practice
 * for where they are. Outcome: they start it, knowing what passing means and
 * what they have already passed.
 *
 * The mode lives in `?mode=` so it survives a reload or Back, and a link can
 * open the challenges list directly. Each card says where the reader stands
 * on it (passed and struck, best so far, or not attempted), read from the
 * attempts the server already keeps. A failure to read them is shown, not
 * hidden: "not attempted" and "we could not ask" must not look the same.
 */

const CHALLENGE_KIND_META = {
  circuit: { icon: CircuitBoard, label: 'Circuit' },
  code: { icon: Code2, label: 'Code' },
  hardware: { icon: Cpu, label: 'Hardware' },
}

// Nirisha's half of the ticket owns this file; it is lazy so the upload code
// stays out of the practice lists' chunk.
const ProjectSubmissions = lazy(() => import('../components/assessment/ProjectSubmissions.jsx'))

const ALL_CHALLENGES = [
  ...CHALLENGE_KINDS.circuit,
  ...CHALLENGE_KINDS.code,
  ...CHALLENGE_KINDS.hardware,
]

/** Where the reader stands on one item, as a word and whether it is done. */
function TestStanding({ record, total, loaded }) {
  if (!loaded) return null
  if (!record) return <span className="asmt-standing">Not attempted</span>
  if (record.passed) return <span className="asmt-standing is-passed">Passed</span>
  return (
    <span className="asmt-standing">
      Best {record.best} of {record.total ?? total}. Pass is {passCount(record.total ?? total)}.
    </span>
  )
}

function ChallengeStanding({ record, loaded }) {
  if (!loaded) return null
  if (!record) return <span className="asmt-standing">Not attempted</span>
  if (record.passed) return <span className="asmt-standing is-passed">Passed</span>
  return <span className="asmt-standing">Best {Math.round(record.best * 100)}%</span>
}

function CardTitle({ to, done, children }) {
  return (
    <h3 className={`asmt-card-title${done ? ' is-done' : ''}`}>
      <Link to={to} className="asmt-card-link">
        {children}
        {done && <span className="sr-only"> (passed)</span>}
      </Link>
    </h3>
  )
}

function TestCard({ test, index, record, loaded }) {
  return (
    <li className="asmt-card">
      <span className="asmt-card-top">
        <span className="asmt-tag">{test.level}</span>
        <span className="asmt-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      </span>

      <CardTitle to={`/assessment/test/${test.id}`} done={record?.passed}>{test.title}</CardTitle>
      <p className="asmt-card-summary">{test.summary}</p>

      <span className="asmt-card-foot">
        <span className="asmt-card-meta">
          <span>{test.questions.length} question{test.questions.length === 1 ? '' : 's'}</span>
          <TestStanding record={record} total={test.questions.length} loaded={loaded} />
        </span>
        <span className="redirect-chip redirect-chip--sm asmt-card-open" aria-hidden="true">
          {record ? 'Retake' : 'Start'} <ArrowRight size={14} />
        </span>
      </span>
    </li>
  )
}

function ChallengeCard({ challenge, index, record, loaded }) {
  const meta = CHALLENGE_KIND_META[challenge.kind]
  const Icon = meta.icon
  return (
    <li className="asmt-card">
      <span className="asmt-card-top">
        <span className="asmt-tag asmt-tag--kind">
          <Icon size={14} aria-hidden="true" /> {meta.label}
        </span>
        <span className="asmt-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      </span>

      <CardTitle to={`/assessment/challenge/${challenge.kind}/${challenge.id}`} done={record?.passed}>
        {challenge.name}
      </CardTitle>
      <p className="asmt-card-summary">{challenge.brief}</p>

      <span className="asmt-card-foot">
        <span className="asmt-card-meta">
          <span>{challenge.level}</span>
          <ChallengeStanding record={record} loaded={loaded} />
        </span>
        <span className="redirect-chip redirect-chip--sm asmt-card-open" aria-hidden="true">
          {record ? 'Try again' : 'Try it'} <ArrowRight size={14} />
        </span>
      </span>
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
  const Icon = contest.proctored ? ShieldCheck : Trophy
  return (
    <li className="asmt-card">
      <span className="asmt-card-top">
        <span className="asmt-tag asmt-tag--kind">
          <Icon size={14} aria-hidden="true" /> {contest.visibility === 'public' ? 'Weekly, open to all' : 'Invited'}
          {contest.proctored && ', proctored'}
        </span>
        <span className="asmt-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      </span>

      <CardTitle to={`/assessment/contest/${contest.slug}`}>{contest.title}</CardTitle>
      <p className="asmt-card-summary">
        {contest.description || `${contest.duration_minutes} minutes, one attempt, graded by the server. 100 points a correct answer, up to 50 more for speed.`}
      </p>

      <span className="asmt-card-foot">
        <span className={`asmt-contest-state is-${state}`}>
          {(state === 'missed' || state === 'expired') && <Lock size={13} aria-hidden="true" />}
          {meta.label}
        </span>
        <span className="redirect-chip redirect-chip--sm asmt-card-open" aria-hidden="true">
          {meta.action} <ArrowRight size={14} />
        </span>
      </span>
    </li>
  )
}

/**
 * The reader's contests (invited ones and the public weekly one). A failure
 * is shown, not hidden: "you have no contests" and "we could not ask" must
 * not look the same to someone who was told to expect one.
 */
function useMyContests(uid) {
  const [state, setState] = useState({ contests: [], loading: true, error: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!uid) return undefined
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the loading flag belongs to this fetch
    setState(s => ({ ...s, loading: true, error: null }))
    fetchMyContests()
      .then(data => { if (alive) setState({ contests: data.contests || [], loading: false, error: null }) })
      .catch(err => { if (alive) setState({ contests: [], loading: false, error: err.message }) })
    return () => { alive = false }
  }, [uid, attempt])
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  return uid ? { ...state, retry } : { contests: [], loading: false, error: null, retry }
}

/** The reader's own results, reduced to one record per test and challenge. */
function useMyResults(uid) {
  const [state, setState] = useState({ tests: {}, challenges: {}, loaded: false, error: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!uid) return undefined
    let alive = true
    Promise.all([fetchAssessmentAttempts(), fetchChallengeAttempts()])
      .then(([tests, challenges]) => {
        if (!alive) return
        setState({
          tests: summariseTestAttempts(tests),
          challenges: summariseChallengeAttempts(challenges),
          loaded: true,
          error: null,
        })
      })
      .catch(err => { if (alive) setState({ tests: {}, challenges: {}, loaded: false, error: err.message }) })
    return () => { alive = false }
  }, [uid, attempt])
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  return { ...state, retry }
}

const COPY = {
  tests: {
    lead: 'Test what you know.',
    body: 'Each test is a few questions on one topic: multiple choice, a circuit to build or a program to finish. The panel beside each question shows what your answer actually does. Practice tests are graded in your browser and give instant feedback. Retake them any time; your best result is kept.',
  },
  challenges: {
    lead: 'One problem each, scored as you work.',
    body: 'Build a circuit that hits a fidelity target, finish a program so it prints the right output, or assemble the hardware of a quantum computer. Each challenge passes at a target. ',
  },
  contests: {
    lead: 'Timed tests with a leaderboard.',
    body: 'The weekly contest is open to everyone signed in; others are by invitation. One attempt, the clock does not stop, the server marks every answer, and faster correct answers earn more points.',
  },
  exams: {
    lead: 'Exams taken in fullscreen, with a record.',
    body: 'A proctored exam is a contest the server marks, taken in fullscreen. Switching away, leaving fullscreen, copying and pasting are recorded with the time for the organiser, and you see the same count. Nothing else is recorded: no camera, no microphone, and the record never changes your score.',
  },
  projects: {
    lead: 'Hand in your project work.',
    body: 'Upload the files for a project so your organiser can review them. Each submission keeps its files and the time you sent it.',
  },
}

const MODE_META = {
  tests: { icon: ClipboardCheck, label: 'Tests' },
  challenges: { icon: Target, label: 'Challenges' },
  contests: { icon: Trophy, label: 'Contests' },
  exams: { icon: ShieldCheck, label: 'Proctored exams' },
  projects: { icon: FolderUp, label: 'Project submissions' },
}

/** Contests, or proctored exams: the same server list, split by the flag. */
function ContestList({ mine, proctored }) {
  const shown = mine.contests.filter(c => Boolean(c.proctored) === proctored)
  const noun = proctored ? 'proctored exam' : 'contest'
  if (mine.loading) {
    return <StatusMessage kind="loading" className="asmt-status">Loading your {noun}s.</StatusMessage>
  }
  if (mine.error) {
    return <StatusMessage kind="error" onRetry={mine.retry} className="asmt-status">{mine.error}</StatusMessage>
  }
  if (shown.length === 0) {
    return (
      <StatusMessage kind="empty" title={`No ${noun} is open right now.`} className="asmt-status">
        {proctored
          ? ' A proctored exam your organiser invites you to appears here, with its date and length.'
          : ' The weekly contest appears here when it is scheduled, and any contest an organiser invites you to shows up as well.'}
      </StatusMessage>
    )
  }
  return (
    <section aria-labelledby="asmt-list-title">
      <h2 id="asmt-list-title" className="sr-only">{proctored ? 'Proctored exams' : 'Contests'}</h2>
      <ol className="asmt-grid">
        {shown.map((contest, i) => <ContestCard key={contest.id} contest={contest} index={i} />)}
      </ol>
    </section>
  )
}

export default function Assessment() {
  const [params] = useSearchParams()
  const requested = params.get('mode')
  const mode = MODES.includes(requested) ? requested : 'tests'
  const [query, setQuery] = useState('')
  const user = useSessionUser()
  const uid = user?.id
  const mine = useMyContests(uid)
  const results = useMyResults(uid)
  const live = mine.contests.filter(c => ['open', 'running'].includes(participantState(c)))
  const liveContests = live.filter(c => !c.proctored).length
  const liveExams = live.filter(c => c.proctored).length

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
    () => ALL_CHALLENGES.filter(c => matches(tokens, c.name, c.brief, c.level, c.kind)),
    [tokens],
  )

  const shownCount = mode === 'tests' ? shownTests.length : shownChallenges.length
  const noun = mode === 'tests' ? 'test' : 'challenge'

  const counts = {
    tests: `${TESTS.length}`,
    challenges: `${ALL_CHALLENGES.length}`,
    contests: liveContests > 0 ? `${liveContests} live` : null,
    exams: liveExams > 0 ? `${liveExams} live` : null,
    projects: null,
  }
  const copy = COPY[mode]

  return (
    <div className="asmt-page">
      <header className="asmt-masthead">
        <div className="asmt-masthead-top">
          <h1 className="asmt-title-main">Assessment</h1>
          <p className="asmt-standfirst">
            <strong className="asmt-standfirst-lead">{copy.lead}</strong>{' '}
            {copy.body}
            {mode === 'challenges' && (
              <>
                Passing all {ALL_CHALLENGES.length} is one of the three requirements for your{' '}
                <Link to="/certificate">programme certificate</Link>.
              </>
            )}
          </p>
        </div>
      </header>

      <div className="asmt-layout">
        <nav className="asmt-dirs" aria-label="Assessment sections">
          {SECTIONS.map(section => (
            <div key={section.title} className="asmt-dir">
              <h2 className="asmt-dir-title" id={`asmt-dir-${section.title.toLowerCase()}`}>{section.title}</h2>
              <ul aria-labelledby={`asmt-dir-${section.title.toLowerCase()}`}>
                {section.modes.map(key => {
                  const { icon: Icon, label } = MODE_META[key]
                  return (
                    <li key={key}>
                      <Link
                        to={key === 'tests' ? '/assessment' : `/assessment?mode=${key}`}
                        className={`asmt-mode${mode === key ? ' is-active' : ''}`}
                        aria-current={mode === key ? 'page' : undefined}
                        replace
                      >
                        <Icon size={16} aria-hidden="true" />
                        <span className="asmt-mode-label">{label}</span>
                        {counts[key] != null && <span className="asmt-mode-count">{counts[key]}</span>}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="asmt-main">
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

          {searchable && results.error && (
            <StatusMessage kind="error" onRetry={results.retry} className="asmt-status">
              Your results could not be loaded, so passed and best scores are not shown. {results.error}
            </StatusMessage>
          )}

          {mode === 'contests' || mode === 'exams' ? (
            <ContestList mine={mine} proctored={mode === 'exams'} />
          ) : mode === 'projects' ? (
            <Suspense fallback={<StatusMessage kind="loading" className="asmt-status">Loading project submissions.</StatusMessage>}>
              <ProjectSubmissions />
            </Suspense>
          ) : shownCount === 0 ? (
            <div className="asmt-empty">
              <p className="asmt-note">No {noun} matches that.</p>
              <button type="button" className="asmt-empty-clear" onClick={() => setQuery('')}>
                Clear search
              </button>
            </div>
          ) : mode === 'tests' ? (
            <section aria-labelledby="asmt-list-title">
              <h2 id="asmt-list-title" className="sr-only">Tests</h2>
              <ol className="asmt-grid" key="tests">
                {shownTests.map((test) => (
                  // Index is the test's place in the roster, not in the filtered
                  // list, so a card keeps its billed number while searching.
                  <TestCard
                    key={test.id}
                    test={test}
                    index={TESTS.indexOf(test)}
                    record={results.tests[test.id]}
                    loaded={results.loaded}
                  />
                ))}
              </ol>
            </section>
          ) : (
            <section aria-labelledby="asmt-list-title">
              <h2 id="asmt-list-title" className="sr-only">Challenges</h2>
              <ol className="asmt-grid" key="challenges">
                {shownChallenges.map((challenge) => (
                  <ChallengeCard
                    key={`${challenge.kind}-${challenge.id}`}
                    challenge={challenge}
                    index={ALL_CHALLENGES.indexOf(challenge)}
                    record={results.challenges[`${challenge.kind}:${challenge.id}`]}
                    loaded={results.loaded}
                  />
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}