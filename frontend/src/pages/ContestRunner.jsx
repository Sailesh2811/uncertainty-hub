import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, Check, ChevronLeft, ChevronRight, Circle, Clock, Flag,
  Loader2, Lock, Maximize, RotateCw, ShieldCheck, Trophy, WifiOff,
} from 'lucide-react'
import { simulate } from '../lib/quantum/simulator.js'
import { emptyCircuit } from '../lib/quantum/circuitModel.js'
import {
  clockAnnouncement, clockTone, fetchContest, fetchLeaderboard, formatClock, formatDuration, isAnswered,
  reportProctorEvent, resultsOut, participantState, resumeContest, saveContestAnswers, secondsLeft, startContest,
  submitContest,
} from '../lib/contests.js'
import { AWAY_KINDS, fullscreenSupported, isFullscreen, requestFullscreen, watchLeaves } from '../lib/proctoring.js'
import { useDialog } from '../lib/useDialog.js'
import McqQuestion from '../components/assessment/questions/McqQuestion.jsx'
import CircuitQuestion from '../components/assessment/questions/CircuitQuestion.jsx'
import CodeQuestion from '../components/assessment/questions/CodeQuestion.jsx'
import CodeTracePanel from '../components/assessment/panels/CodeTracePanel.jsx'
import AssessmentText from '../components/assessment/AssessmentText.jsx'
import { useLeaveGuard } from '../components/assessment/useLeaveGuard.js'
import VizDock from '../components/circuit/VizDock.jsx'
import '../components/assessment/Runner.css'
import '../components/circuit/circuit.css'
import './ContestRunner.css'

/**
 * /assessment/contest/:slug — one timed, server-graded contest, by invitation
 * or open to everyone signed in (the weekly one).
 *
 * It reuses the practice runner's question components (the mcq list, the
 * circuit composer, the code editor) and none of its grading. That split is the
 * whole design: practice grades in the browser against a key that ships with
 * the build, and a contest cannot, so this page never knows whether an answer
 * is right. It sends raw answers to the server and the server decides.
 *
 * Three screens, driven by `participantState`:
 *   briefing   the rules and a Start button (or why there is no Start button)
 *   running    the paper, the clock, the sidebar, autosave
 *   finished   submitted / expired / missed, and the result once released
 *
 * THE CLOCK IS THE SERVER'S. The countdown here is a drawing of `expires_at`,
 * anchored to the server's own `seconds_remaining` and advanced on the
 * monotonic `performance.now()`, so a wrong or changed system clock cannot give
 * anyone more time on screen. And on screen is all it can do: every answer and
 * every submit is re-checked against the stored expiry by the API.
 */

const TYPE_LABEL = { mcq: 'Multiple choice', circuit: 'Circuit', code: 'Code' }

// Autosave after this long without a change. Long enough not to post on every
// gate dropped, short enough that a closed tab loses at most a few seconds.
const AUTOSAVE_MS = 2000

// While a contest the organiser opens by hand is not open yet, look again on
// this interval rather than asking the participant to refresh.
const UPCOMING_POLL_MS = 30_000

// Where the participant is on the paper (question and flags), kept per
// contest in this tab so a reload mid-contest returns them to it. Answers are
// not here: they are the server's, by autosave.
function placeKey(slug) { return `qcb:contest-place:${slug}` }

function loadPlace(slug, questions) {
  try {
    const raw = JSON.parse(sessionStorage.getItem(placeKey(slug)) || 'null')
    if (!raw || typeof raw !== 'object') return { index: 0, flagged: new Set() }
    const ids = new Set(questions.map(q => q.id))
    const index = Number.isInteger(raw.index) ? Math.max(0, Math.min(raw.index, questions.length - 1)) : 0
    const flagged = new Set(Array.isArray(raw.flagged) ? raw.flagged.filter(id => ids.has(id)) : [])
    return { index, flagged }
  } catch {
    return { index: 0, flagged: new Set() }
  }
}

function savePlace(slug, index, flagged) {
  try { sessionStorage.setItem(placeKey(slug), JSON.stringify({ index, flagged: [...flagged] })) } catch { /* private mode: the paper still works */ }
}

function clearPlace(slug) {
  try { sessionStorage.removeItem(placeKey(slug)) } catch { /* see savePlace */ }
}

function monotonicNow() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

const when = d => new Date(d).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' })

export default function ContestRunner() {
  const { slug } = useParams()
  const [contest, setContest] = useState(null)
  const [paper, setPaper] = useState(null) // { questions, answers, anchor }
  const [error, setError] = useState(null) // { message, status }
  const [busy, setBusy] = useState(false)
  // Closing an attempt whose clock ran out while away can fail like any other
  // request. Said, not swallowed: "submitted for you" must be true.
  const [closeError, setCloseError] = useState(null)

  const load = useCallback(async () => {
    setError(null)
    setCloseError(null)
    try {
      const data = await fetchContest(slug)
      setContest(data)
      // An attempt already on the clock: go straight back into it. Reloading
      // the page mid-contest must land on the paper, not on a briefing whose
      // Start button would only resume anyway.
      const state = participantState(data)
      if (state === 'running') {
        const session = await resumeContest(slug)
        setPaper(toPaper(session))
      } else if (state === 'expired') {
        // They left with the clock running and it ran out. Asking to submit
        // is how the attempt gets closed: past the grace window the server
        // ignores what is sent, grades the last autosave, and answers 409.
        // The autosave is re-read and sent anyway, because inside the grace
        // window the server *does* take the body, and an empty one there would
        // grade a blank paper over the saved answers.
        const saved = await resumeContest(slug).catch(() => null)
        let failed = null
        await submitContest(slug, saved?.answers || {}).catch(err => {
          // 409 is the server saying it already closed the attempt.
          if (err?.status !== 409) failed = err?.message || 'The server did not answer.'
        })
        if (!failed) clearPlace(slug)
        setCloseError(failed)
        setContest(await fetchContest(slug))
      }
    } catch (err) {
      setError({ message: err.message, status: err.status })
    }
  }, [slug])

  useEffect(() => { load() }, [load])

  async function begin() {
    setBusy(true)
    setError(null)
    // Fullscreen must be asked for inside the click, before any await. A
    // refusal is not fatal: the paper's own gate asks again.
    if (contest?.proctored && fullscreenSupported()) await requestFullscreen().catch(() => {})
    try {
      const session = await startContest(slug)
      setContest(prev => ({ ...prev, ...session.contest, session: session.session }))
      setPaper(toPaper(session))
    } catch (err) {
      setError({ message: err.message, status: err.status })
    } finally {
      setBusy(false)
    }
  }

  function finished(outcome) {
    clearPlace(slug)
    setPaper(null)
    setContest(prev => ({
      ...prev,
      session: { ...(prev?.session || {}), status: 'submitted', ...outcome },
    }))
  }

  if (error && !contest) {
    // A refusal and a failure to ask are different things, and must not look
    // the same: an offline participant told "not open to you" will believe it.
    const refused = error.status === 403 || error.status === 404
    return (
      <div className="qr-shell">
        <div className="ct-card ct-card--center" role="alert">
          {refused ? <Lock size={22} aria-hidden="true" /> : <WifiOff size={22} aria-hidden="true" />}
          <h1 className="ct-card-title">
            {refused ? 'This contest is not open to you' : 'Could not load the contest'}
          </h1>
          <p className="ct-card-copy">
            {refused ? error.message : `${error.message} Check your connection and try again.`}
          </p>
          <div className="ct-card-actions">
            {!refused && (
              <button type="button" className="btn-primary" onClick={load}>
                <RotateCw size={15} aria-hidden="true" /> Try again
              </button>
            )}
            <Link to="/assessment?mode=contests" className={refused ? 'btn-primary' : 'btn-secondary'}>
              <ArrowLeft size={15} aria-hidden="true" /> Back to Assessment
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!contest) {
    return (
      <div className="qr-shell">
        <div className="ct-card ct-card--center" role="status" aria-busy="true">
          <Loader2 size={20} className="spin" aria-hidden="true" />
          <p className="ct-card-copy">Loading the contest.</p>
        </div>
      </div>
    )
  }

  if (paper) {
    return <ContestPaper slug={slug} contest={contest} paper={paper} onFinished={finished} />
  }

  return (
    <ContestBriefing
      contest={contest}
      onStart={begin}
      busy={busy}
      error={error?.message}
      slug={slug}
      onRefresh={load}
      closeError={closeError}
    />
  )
}

function toPaper(session) {
  return {
    questions: session.questions || [],
    answers: session.answers || {},
    anchor: { seconds: session.seconds_remaining ?? 0, at: monotonicNow() },
    proctorEvents: session.proctor_events ?? 0,
  }
}

// ── briefing and finished states ───────────────────────────────────────────

function ContestBriefing({ contest, onStart, busy, error, slug, onRefresh, closeError }) {
  const state = participantState(contest)
  const released = resultsOut(contest)
  const session = contest.session || {}
  const isPublic = contest.visibility === 'public'
  const startsAt = contest.started_at ? new Date(contest.started_at) : null
  const waitingOnOrganiser = state === 'upcoming' && !(startsAt && contest.phase === 'scheduled')

  // Not open yet and no published time: look again every 30 seconds, quietly.
  useEffect(() => {
    if (!waitingOnOrganiser) return undefined
    const id = setInterval(onRefresh, UPCOMING_POLL_MS)
    return () => clearInterval(id)
  }, [waitingOnOrganiser, onRefresh])

  return (
    <div className="qr-shell">
      <Link to={`/assessment?mode=${contest.proctored ? 'exams' : 'contests'}`} className="redirect-link redirect-link--back redirect-chip--sm qr-back"><ArrowLeft size={14} aria-hidden="true" /> Assessment</Link>

      <header className="ct-brief-head">
        <h1 className="qr-title">{contest.title}</h1>
        <p className="ct-kind">
          {isPublic ? 'Weekly contest, open to everyone signed in.' : 'Contest by invitation.'}
          {contest.proctored && (
            <span className="ct-kind-proctored"><ShieldCheck size={14} aria-hidden="true" /> Proctored.</span>
          )}
        </p>
        {contest.description && <p className="ct-brief-copy">{contest.description}</p>}
      </header>

      <dl className="ct-rules">
        <div><dt>Time</dt><dd>{contest.duration_minutes} min</dd></div>
        <div><dt>Questions</dt><dd>{contest.question_count ?? 'All'}</dd></div>
        <div><dt>Pass mark</dt><dd>{Math.round((contest.pass_mark ?? 0.7) * 100)}%</dd></div>
        <div><dt>Attempts</dt><dd>One</dd></div>
      </dl>

      <section className="ct-card ct-scoring" aria-labelledby="ct-points-title">
        <h2 className="ct-card-title" id="ct-points-title"><Trophy size={16} aria-hidden="true" /> How points work</h2>
        <ul className="ct-list">
          <li><strong>100 points</strong> for every correct answer. A wrong or blank answer scores nothing; there is no penalty.</li>
          <li><strong>Up to 50 bonus points</strong> per correct answer for speed. The bonus falls steadily to zero over your allowed time, so finishing in half your time keeps half the bonus.</li>
          <li><strong>Code must be computed.</strong> A program that prints the expected text instead of working it out earns 50 points and no bonus. The server checks the approach, not just the output.</li>
          <li>Ties on points are broken by score, then by time taken.</li>
        </ul>
      </section>

      {state === 'open' && (
        <section className="ct-card" aria-labelledby="ct-before-title">
          <h2 className="ct-card-title" id="ct-before-title">Before you start</h2>
          <ul className="ct-list">
            <li>Your clock starts when you press Start and does not pause. Closing the tab does not stop it.</li>
            <li>You get one attempt. Pressing Start again later resumes the same attempt.</li>
            <li>Your answers save automatically as you work. Submit when you are done.</li>
            <li>When the clock reaches zero, your saved answers are submitted for you.</li>
            <li>The server grades your answers. {isPublic ? 'Scores and the leaderboard appear the moment the contest closes.' : 'You will not see a score until the organiser releases results.'}</li>
            {contest.ends_at && (
              <li>The contest closes {when(contest.ends_at)}. If you start late, you get the time left until then.</li>
            )}
          </ul>
          {contest.proctored && (
            <>
              <h3 className="ct-card-title ct-proctor-title" id="ct-proctor-title">
                <ShieldCheck size={16} aria-hidden="true" /> This contest is proctored
              </h3>
              <ul className="ct-list" aria-labelledby="ct-proctor-title">
                <li>Start puts the page in fullscreen. If you leave fullscreen, the paper is covered until you return. The clock keeps running.</li>
                <li>Switching tab or window, leaving fullscreen, copying, pasting and right-clicking are recorded with the time and shown to the organiser.</li>
                <li>Copy, paste and the right-click menu are turned off on the paper.</li>
                <li>The record never changes your score. You see the same count the organiser does.</li>
                <li>Nothing else is recorded: no camera, no microphone, no screen capture.</li>
              </ul>
              {!fullscreenSupported() && (
                <p className="ct-warning" role="status">
                  <AlertTriangle size={15} aria-hidden="true" /> This browser cannot go fullscreen. Switching away and copy or paste are still recorded. A desktop browser is better.
                </p>
              )}
            </>
          )}
          {error && <p className="ct-error" role="alert"><AlertTriangle size={15} aria-hidden="true" /> {error}</p>}
          <button type="button" className="btn-primary btn-lg ct-start" onClick={onStart} disabled={busy}>
            {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Clock size={16} aria-hidden="true" />} Start the contest
          </button>
        </section>
      )}

      {state === 'upcoming' && (
        <section className="ct-card" aria-labelledby="ct-upcoming-title">
          <h2 className="ct-card-title" id="ct-upcoming-title"><Clock size={16} aria-hidden="true" /> Not open yet</h2>
          {startsAt && contest.phase === 'scheduled' ? (
            <OpensIn contest={contest} startsAt={startsAt} />
          ) : (
            <p className="ct-card-copy">
              The organiser has not started this contest. This page checks every 30 seconds and lets you in once they do.
            </p>
          )}
        </section>
      )}

      {state === 'missed' && (
        <section className="ct-card" aria-labelledby="ct-missed-title">
          <h2 className="ct-card-title" id="ct-missed-title"><Lock size={16} aria-hidden="true" /> This contest has closed</h2>
          <p className="ct-card-copy">You did not start an attempt before it closed.</p>
        </section>
      )}

      {(state === 'submitted' || state === 'expired') && (
        <FinishedCard
          contest={contest}
          session={session}
          released={released}
          slug={slug}
          expired={state === 'expired'}
          closeError={closeError}
          onRetry={onRefresh}
        />
      )}
    </div>
  )
}

/** The scheduled-contest notice. Its own component so the clock is read once, in state, not during render. */
function OpensIn({ contest, startsAt }) {
  const [anchor] = useState(() => ({ seconds: Math.max(0, Math.floor((startsAt.getTime() - Date.now()) / 1000)), at: monotonicNow() }))
  return (
    <>
      <p className="ct-card-copy">
        Opens {when(startsAt)}{contest.ends_at && ` and closes ${when(contest.ends_at)}`}.
        Start any time in that window; you get {contest.duration_minutes} minutes from when you press Start.
      </p>
      <p className="ct-countdown-line">Opens in <Countdown anchor={anchor} onExpire={() => window.location.reload()} bare /></p>
    </>
  )
}

function FinishedCard({ contest, session, released, slug, expired, closeError, onRetry }) {
  const [board, setBoard] = useState(null)
  const [boardError, setBoardError] = useState(null)
  const [boardTry, setBoardTry] = useState(0)

  useEffect(() => {
    if (!released) return
    let alive = true
    fetchLeaderboard(slug)
      .then(data => { if (alive) { setBoard(data); setBoardError(null) } })
      .catch(err => { if (alive) setBoardError(err.message) })
    return () => { alive = false }
  }, [released, slug, boardTry])

  const me = board?.entries?.find(e => e.is_you)
  const passMark = Math.round((contest.pass_mark ?? 0.7) * 100)
  // The leaderboard read is what pays placings (services/credits.py). If the
  // payload ever names the amount, say it; otherwise point at the ledger.
  const earned = Number.isFinite(me?.credits) ? me.credits : null

  if (expired && closeError) {
    return (
      <section className="ct-card" aria-labelledby="ct-finished-title">
        <h2 className="ct-card-title" id="ct-finished-title">
          <AlertTriangle size={16} aria-hidden="true" /> Time ran out
        </h2>
        <p className="ct-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" /> Your saved answers could not be submitted yet: {closeError}
        </p>
        <p className="ct-card-copy">Your answers are still saved on the server. Try again to close the attempt.</p>
        <div className="ct-card-actions">
          <button type="button" className="btn-primary" onClick={onRetry}>
            <RotateCw size={15} aria-hidden="true" /> Try again
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="ct-card" aria-labelledby="ct-finished-title">
      <h2 className="ct-card-title" id="ct-finished-title">
        <Check size={16} aria-hidden="true" /> {expired ? 'Time ran out' : 'Your answers are in'}
      </h2>
      {expired && (
        <p className="ct-card-copy">Your last saved answers were submitted for you.</p>
      )}
      {!released ? (
        <p className="ct-card-copy">
          Your attempt is submitted and locked. {contest.visibility === 'public'
            ? 'Scores and the leaderboard appear the moment the contest closes.'
            : 'The organiser will release scores and the leaderboard after the contest closes.'}
        </p>
      ) : (
        <>
          <div className={`qr-result-banner ${session.passed ? 'is-pass' : 'is-fail'}`} role="status">
            {session.passed
              ? <Trophy size={20} className="qr-result-icon is-pass" aria-hidden="true" />
              : <Circle size={20} className="qr-result-icon is-fail" aria-hidden="true" />}
            <div className="qr-result-text">
              <p className="qr-result-title">
                {me?.points ?? session.points ?? '·'} points, {session.score ?? '·'} of {session.total ?? '·'} correct.
                {' '}{session.passed ? 'Passed.' : 'Not passed.'}
              </p>
              {!session.passed && <p className="qr-result-sub">The pass mark is {passMark}%.</p>}
              {me && (
                <p className="qr-result-sub">
                  Rank {me.rank} of {board.entries.length}, in {formatDuration(me.seconds_taken)}.
                </p>
              )}
            </div>
          </div>
          {boardError && (
            <p className="ct-error" role="alert">
              <AlertTriangle size={15} aria-hidden="true" /> {boardError}
              <button type="button" className="btn-quiet btn-sm" onClick={() => setBoardTry(n => n + 1)}>Try again</button>
            </p>
          )}
          {board && (
            <div className="ct-board-wrap">
              <table className="ct-board">
                <caption className="sr-only">Leaderboard</caption>
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Points</th>
                    <th scope="col">Score</th>
                    <th scope="col">Time</th>
                    <th scope="col"><span className="sr-only">You</span></th>
                  </tr>
                </thead>
                <tbody>
                  {board.entries.map((entry, i) => (
                    <tr key={i} className={entry.is_you ? 'is-you' : ''}>
                      <td>{entry.rank}</td>
                      <td><strong>{entry.points ?? '·'}</strong></td>
                      <td>{entry.score ?? '·'} of {entry.total ?? '·'}</td>
                      <td>{formatDuration(entry.seconds_taken)}</td>
                      <td>{entry.is_you ? 'You' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {board && (
            <p className="ct-card-copy">
              {earned != null
                ? `This contest earned you ${earned.toLocaleString()} ${earned === 1 ? 'credit' : 'credits'}.`
                : 'A placing in the top ten, or half or more right, pays credits.'}
              {' '}<Link to="/credits">See your credits</Link>
            </p>
          )}
        </>
      )}
      <div className="ct-card-actions">
        <Link to={`/assessment?mode=${contest.proctored ? 'exams' : 'contests'}`} className="btn-secondary">
          <ArrowLeft size={15} aria-hidden="true" /> Back to Assessment
        </Link>
        <Link to="/credits" className="btn-quiet">Your credits</Link>
      </div>
    </section>
  )
}

// ── the paper ──────────────────────────────────────────────────────────────

function ContestPaper({ slug, contest, paper, onFinished }) {
  const { questions } = paper
  const [answers, setAnswers] = useState(paper.answers)
  const [place] = useState(() => loadPlace(slug, questions))
  const [index, setIndex] = useState(place.index)
  const [flagged, setFlagged] = useState(place.flagged)
  const [saveState, setSaveState] = useState({ status: 'idle', at: null, error: null })
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [tabLeaves, setTabLeaves] = useState(0)
  const headingRef = useRef(null)
  const moved = useRef(false)

  const answersRef = useRef(answers)
  const dirty = useRef(false)
  const submittedRef = useRef(false)

  const question = questions[index]
  const answer = answers[question?.id]

  useEffect(() => {
    if (!submittedRef.current) savePlace(slug, index, flagged)
  }, [slug, index, flagged])

  const answeredFlags = useMemo(
    () => questions.map(q => isAnswered(q, answers[q.id])),
    [questions, answers],
  )
  const answeredCount = answeredFlags.filter(Boolean).length

  // ── autosave ─────────────────────────────────────────────────────────────
  const flush = useCallback(async ({ force = false } = {}) => {
    if ((!dirty.current && !force) || submittedRef.current) return
    dirty.current = false
    setSaveState(s => ({ ...s, status: 'saving' }))
    try {
      await saveContestAnswers(slug, answersRef.current)
      setSaveState({ status: 'saved', at: new Date(), error: null })
    } catch (err) {
      // Put the flag back: the next change, Save now, or the submit, tries again.
      dirty.current = true
      setSaveState({ status: 'error', at: null, error: err.message })
    }
  }, [slug])

  useEffect(() => {
    answersRef.current = answers
    if (!dirty.current) return undefined
    const id = setTimeout(flush, AUTOSAVE_MS)
    return () => clearTimeout(id)
  }, [answers, flush])

  // Leaving the paper by an in-app link unmounts it, and the pending
  // autosave timer with it. Send what is on screen on the way out.
  const flushRef = useRef(flush)
  useEffect(() => { flushRef.current = flush })
  useEffect(() => () => { if (dirty.current && !submittedRef.current) flushRef.current() }, [])

  const setAnswer = useCallback((value) => {
    dirty.current = true
    setAnswers(prev => ({ ...prev, [question.id]: value }))
  }, [question?.id])

  // ── submit ───────────────────────────────────────────────────────────────
  const submit = useCallback(async ({ auto = false } = {}) => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    try {
      const outcome = await submitContest(slug, answersRef.current)
      onFinished(outcome)
    } catch (err) {
      // 409 after the clock: the server graded the last autosave and locked
      // the attempt. That is a finished paper, not a failure to retry.
      if (err.status === 409) {
        onFinished({})
        return
      }
      submittedRef.current = false
      setSubmitError(auto
        ? `Time is up, but the submission did not reach the server: ${err.message} Try again now.`
        : err.message)
    } finally {
      setSubmitting(false)
    }
  }, [slug, onFinished])

  // Time up: submit what is on screen. Not "what was last autosaved" — the
  // screen is newer, and the grace window on the server is there for exactly
  // this request.
  const onExpire = useCallback(() => submit({ auto: true }), [submit])

  // ── leaving the page ─────────────────────────────────────────────────────
  // Tab close or reload: the browser asks. An in-app link: we ask, and flush
  // the draft if they go anyway. The clock keeps running either way.
  useLeaveGuard(
    !submitting,
    'Leave the contest? Your clock keeps running while you are away. Your answers are saved and you can come back to them.',
    () => flushRef.current(),
  )

  // A switch away is counted and shown, not punished. The page cannot tell a
  // participant looking something up from one whose phone rang, and anything
  // stronger than a visible count would be pretending it could. What it can do
  // is make sure a switch is never invisible to the participant themselves.
  useEffect(() => {
    if (contest.proctored) return undefined
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && !submittedRef.current) {
        setTabLeaves(n => n + 1)
        flush()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [flush, contest.proctored])

  // ── proctoring (0024) ────────────────────────────────────────────────────
  // A proctored paper reports every leave to the server and shows the
  // participant the server's own count. The count is drawn optimistically and
  // then replaced by what the server answers, so a lost request is not hidden
  // behind a number that never reached the record.
  const proctored = Boolean(contest.proctored)
  const canFullscreen = proctored && fullscreenSupported()
  const [proctorCount, setProctorCount] = useState(paper.proctorEvents || 0)
  const [proctorError, setProctorError] = useState(null)
  const [inFullscreen, setInFullscreen] = useState(() => isFullscreen())

  useEffect(() => {
    if (!proctored) return undefined
    const onEvent = (kind) => {
      if (submittedRef.current) return
      if (AWAY_KINDS.includes(kind)) flushRef.current()
      setProctorCount(n => n + 1)
      reportProctorEvent(slug, kind)
        .then(res => { setProctorCount(res.count); setProctorError(null) })
        .catch(err => { if (err.status !== 409) setProctorError(err.message) })
    }
    return watchLeaves(onEvent)
  }, [proctored, slug])

  useEffect(() => {
    if (!canFullscreen) return undefined
    const sync = () => setInFullscreen(isFullscreen())
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [canFullscreen])

  // Leaving the paper (submitted, or an in-app link) leaves fullscreen too.
  useEffect(() => () => { if (isFullscreen()) document.exitFullscreen?.()?.catch?.(() => {}) }, [])

  const goto = (i) => {
    moved.current = true
    setIndex(Math.max(0, Math.min(questions.length - 1, i)))
  }

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    headingRef.current?.focus()
  }, [index])

  const toggleFlag = () => setFlagged(prev => {
    const next = new Set(prev)
    if (next.has(question.id)) next.delete(question.id)
    else next.add(question.id)
    return next
  })

  const circuit = useMemo(
    () => (question?.type === 'circuit' ? (answer || emptyCircuit(question.numQubits)) : null),
    [question, answer],
  )
  const sim = useMemo(() => (circuit ? simulate(circuit) : null), [circuit])
  const unanswered = questions.length - answeredCount
  const isLast = index === questions.length - 1

  if (!question) {
    return (
      <div className="qr-shell">
        <div className="ct-card ct-card--center" role="alert">
          <p className="ct-card-copy">This contest has no questions. Tell the organiser.</p>
        </div>
      </div>
    )
  }

  const promptId = `ct-prompt-${question.id}`

  return (
    <div className="qr-shell ct-paper">
      <div className="ct-clockbar">
        <div className="ct-clockbar-title">
          <strong>{contest.title}</strong>
          <span className="ct-clockbar-count">{answeredCount} of {questions.length} answered</span>
        </div>
        <div className="ct-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${questions.length ? answeredCount / questions.length : 0})` }} />
        </div>
        <SaveIndicator state={saveState} onRetry={() => flush({ force: true })} />
        <Countdown anchor={paper.anchor} onExpire={onExpire} />
        <button type="button" className="btn-primary" onClick={() => setConfirming(true)} disabled={submitting}>
          Submit
        </button>
      </div>

      {tabLeaves > 0 && (
        <p className="ct-warning" role="status">
          <AlertTriangle size={15} aria-hidden="true" />
          You left this tab {tabLeaves} time{tabLeaves === 1 ? '' : 's'}. The clock keeps running while you are away.
        </p>
      )}
      {proctored && (
        <p className={`ct-proctor-bar${proctorCount > 0 ? ' has-events' : ''}`} role="status">
          <ShieldCheck size={15} aria-hidden="true" />
          {proctorCount === 0
            ? 'Proctored. Nothing recorded so far.'
            : `Proctored. ${proctorCount} event${proctorCount === 1 ? '' : 's'} recorded for the organiser. Your score is not affected.`}
          {proctorError && <span className="ct-proctor-error"> The last one may not have reached the server: {proctorError}</span>}
        </p>
      )}
      {canFullscreen && !inFullscreen && createPortal(
        <FullscreenGate onReturn={() => requestFullscreen().catch(() => {})} anchor={paper.anchor} />,
        document.body,
      )}
      {submitError && <p className="ct-error" role="alert"><AlertTriangle size={15} aria-hidden="true" /> {submitError}</p>}

      <div className="qr-layout has-sidebar">
        <nav className="cs-panel qr-sidebar" aria-label="Questions">
          <div className="cs-panel-head">
            <div className="cs-panel-heading">
              <h2 className="cs-panel-title">Questions</h2>
              <p className="cs-panel-sub qr-sidebar-count">{answeredCount} answered, {flagged.size} flagged</p>
            </div>
          </div>
          <ol className="cs-panel-body qr-sidebar-list">
            {questions.map((q, i) => (
              <li key={q.id}>
                <button
                  type="button"
                  className={`qr-sidebar-item${i === index ? ' is-active' : ''}${answeredFlags[i] ? ' is-answered' : ''}`}
                  onClick={() => goto(i)}
                  aria-current={i === index ? 'step' : undefined}
                >
                  <span className="qr-sidebar-item-icon" aria-hidden="true">
                    {answeredFlags[i] ? <Check size={14} /> : <Circle size={12} />}
                  </span>
                  <span className="qr-sidebar-item-body">
                    <span className="qr-sidebar-item-num">
                      <span className="qr-sidebar-item-q" aria-hidden="true">Q</span>
                      <span className="sr-only">Question </span>{i + 1}
                    </span>
                    <span className="sr-only">, </span>
                    <span className="qr-sidebar-item-type">{TYPE_LABEL[q.type] || q.type}</span>
                    <span className="sr-only">
                      {' '}({answeredFlags[i] ? 'answered' : 'not answered'}{flagged.has(q.id) ? ', flagged' : ''})
                    </span>
                  </span>
                  {flagged.has(q.id) && <Flag size={13} className="ct-flag-mark" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <section
          className={`cs-panel qr-main${question.type === 'mcq' ? ' qr-main-full' : ''}`}
          aria-labelledby="ct-question-heading"
        >
          <div className="cs-panel-head">
            <div className="cs-panel-heading">
              <h2 className="cs-panel-title qr-question-label" id="ct-question-heading" ref={headingRef} tabIndex={-1}>
                Question {index + 1} of {questions.length}
                <span className="qr-question-type"> · {TYPE_LABEL[question.type] || question.type}</span>
              </h2>
            </div>
            <button
              type="button"
              className={`btn-secondary btn-sm ct-flag-btn${flagged.has(question.id) ? ' is-on' : ''}`}
              onClick={toggleFlag}
              aria-pressed={flagged.has(question.id)}
            >
              <Flag size={14} aria-hidden="true" /> Flag for review
            </button>
          </div>
          <div className={`cs-panel-body${question.type === 'circuit' ? ' is-flush' : ''}`}>
            <div className="qr-question">
              <AssessmentText as="p" id={promptId} className="qr-prompt" value={question.prompt} />
              {question.type === 'mcq' && (
                <McqQuestion
                  key={question.id}
                  item={question}
                  answer={answer}
                  onAnswer={setAnswer}
                  onPreview={noop}
                  labelledBy={promptId}
                  name={`ct-${question.id}`}
                />
              )}
              {question.type === 'circuit' && (
                <CircuitQuestion key={question.id} item={question} answer={answer} onAnswer={setAnswer} />
              )}
              {question.type === 'code' && (
                <CodeQuestion key={question.id} item={question} answer={answer} onAnswer={setAnswer} />
              )}
            </div>
          </div>
        </section>

        {question.type !== 'mcq' && (
          <section className="cs-panel qr-viz" aria-labelledby="ct-viz-heading">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title" id="ct-viz-heading">{question.type === 'circuit' ? 'Your state' : 'Your output'}</h2>
                <p className="cs-panel-sub">
                  {question.type === 'circuit'
                    ? 'What your circuit produces. The server scores it at submit.'
                    : 'What your last run printed. The server re-runs your code at submit.'}
                </p>
              </div>
            </div>
            <div className="cs-panel-body">
              {question.type === 'circuit' && <VizDock circuit={circuit} sim={sim} />}
              {question.type === 'code' && <CodeTracePanel item={question} answer={answer} />}
            </div>
          </section>
        )}
      </div>

      <div className="qr-toolbar">
        <button type="button" className="btn-secondary" onClick={() => goto(index - 1)} disabled={index === 0}>
          <ChevronLeft size={16} aria-hidden="true" /> Previous
        </button>
        {!isLast ? (
          <button type="button" className="btn-secondary" onClick={() => goto(index + 1)}>
            Next <ChevronRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <div className="qr-submit-group">
            <button type="button" className="btn-primary qr-submit" onClick={() => setConfirming(true)} disabled={submitting}>
              Review and submit
            </button>
          </div>
        )}
      </div>

      {confirming && createPortal(
        <ConfirmSubmit
          anchor={paper.anchor}
          answeredCount={answeredCount}
          total={questions.length}
          unanswered={unanswered}
          flaggedCount={flagged.size}
          submitting={submitting}
          onCancel={() => setConfirming(false)}
          onSubmit={() => submit()}
        />,
        document.body,
      )}
    </div>
  )
}

function ConfirmSubmit({ anchor, answeredCount, total, unanswered, flaggedCount, submitting, onCancel, onSubmit }) {
  const panelRef = useRef(null)
  // Escape closes, except while the submission is in flight: closing then
  // would hide the only place its outcome is shown.
  const submittingRef = useRef(submitting)
  useEffect(() => { submittingRef.current = submitting })
  const cancelRef = useRef(onCancel)
  useEffect(() => { cancelRef.current = onCancel })
  const close = useCallback(() => { if (!submittingRef.current) cancelRef.current() }, [])
  useDialog(panelRef, { onClose: close })

  return (
    <div className="ct-modal-scrim" role="presentation" onClick={close}>
      <div
        ref={panelRef}
        className="ct-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ct-confirm-title"
        aria-describedby="ct-confirm-copy"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >
        <h2 id="ct-confirm-title" className="ct-card-title">Submit your answers?</h2>
        <p className="ct-card-copy" id="ct-confirm-copy">
          You cannot change anything after this. Time left: <Countdown anchor={anchor} bare />.
        </p>
        <ul className="ct-list">
          <li>{answeredCount} of {total} questions answered.</li>
          {unanswered > 0 && <li className="is-warn">{unanswered} unanswered. These count as wrong.</li>}
          {flaggedCount > 0 && <li className="is-warn">{flaggedCount} flagged for review.</li>}
        </ul>
        <div className="ct-modal-actions">
          <button type="button" className="btn-secondary" onClick={close} disabled={submitting} data-autofocus>
            Keep working
          </button>
          <button type="button" className="btn-primary" onClick={onSubmit} disabled={submitting}>
            {submitting ? <Loader2 size={15} className="spin" aria-hidden="true" /> : <Lock size={15} aria-hidden="true" />} Submit and lock
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * The cover over a proctored paper while it is not fullscreen. Not a dismissible
 * dialog: the only way past it is back into fullscreen, and the clock shows
 * through so nobody is surprised by what it cost.
 */
function FullscreenGate({ onReturn, anchor }) {
  const buttonRef = useRef(null)
  useEffect(() => { buttonRef.current?.focus() }, [])
  return (
    <div className="ct-modal-scrim ct-gate" role="presentation">
      <div className="ct-modal" role="alertdialog" aria-modal="true" aria-labelledby="ct-gate-title" aria-describedby="ct-gate-copy">
        <h2 id="ct-gate-title" className="ct-card-title"><Maximize size={16} aria-hidden="true" /> Return to fullscreen</h2>
        <p className="ct-card-copy" id="ct-gate-copy">
          This contest is proctored, so the paper is covered outside fullscreen. Leaving was recorded.
          Your answers are saved and the clock is still running: <Countdown anchor={anchor} bare />.
        </p>
        <div className="ct-modal-actions">
          <button ref={buttonRef} type="button" className="btn-primary" onClick={onReturn}>
            <Maximize size={15} aria-hidden="true" /> Go fullscreen and continue
          </button>
        </div>
      </div>
    </div>
  )
}

function noop() {}

/**
 * The ticking clock, in its own component so that only it re-renders twice a
 * second. Held in the paper, the tick re-rendered the Monaco editor and the
 * circuit canvas with it, for a number that changes in one text node.
 *
 * `onExpire` fires once, the first tick that reads zero. `bare` is the inline
 * form the confirm dialog uses, which must not fire it a second time.
 *
 * The visible clock is never a live region. A separate, visually hidden
 * status line speaks only at 10, 5 and 1 minutes and 30 seconds left.
 */
function Countdown({ anchor, onExpire, bare = false }) {
  const [left, setLeft] = useState(() => secondsLeft(anchor, monotonicNow()))
  const [spoken, setSpoken] = useState('')
  const fired = useRef(false)
  const last = useRef(left)

  useEffect(() => {
    const tick = () => {
      const next = secondsLeft(anchor, monotonicNow())
      if (!bare) {
        const say = clockAnnouncement(last.current, next)
        if (say) setSpoken(say)
      }
      last.current = next
      setLeft(next)
    }
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [anchor, bare])

  useEffect(() => {
    if (left > 0 || fired.current || !onExpire) return
    fired.current = true
    onExpire()
  }, [left, onExpire])

  if (bare) return <strong className="ct-clock-inline">{formatClock(left)}</strong>

  const tone = clockTone(left)
  return (
    <>
      <div className={`ct-clock is-${tone}`} role="timer" aria-live="off" aria-label={`Time left ${formatClock(left)}`}>
        <Clock size={16} aria-hidden="true" />
        <span className="ct-clock-value" aria-hidden="true">{formatClock(left)}</span>
      </div>
      <span className="sr-only" role="status">{spoken}</span>
    </>
  )
}

function SaveIndicator({ state, onRetry }) {
  // One status region whatever the state (React keeps the same span), so a
  // screen reader hears Saving and Saved. A failure is an alert instead,
  // because it needs action.
  if (state.status === 'saving') return <span className="ct-save" role="status">Saving</span>
  if (state.status === 'error') {
    return (
      <span className="ct-save is-error" role="alert">
        <span>Not saved. {state.error}</span>
        <button type="button" className="btn-quiet btn-sm ct-save-retry" onClick={onRetry}>Save now</button>
      </span>
    )
  }
  if (state.status === 'saved') {
    return <span className="ct-save is-ok" role="status">Saved {state.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
  }
  return <span className="ct-save" role="status" />
}
