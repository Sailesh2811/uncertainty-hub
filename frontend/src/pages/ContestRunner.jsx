import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, Check, ChevronLeft, ChevronRight, Circle, Clock, Flag,
  Loader2, Lock, ShieldCheck, Trophy,
} from 'lucide-react'
import { simulate } from '../lib/quantum/simulator.js'
import { emptyCircuit } from '../lib/quantum/circuitModel.js'
import {
  clockTone, fetchContest, fetchLeaderboard, formatClock, formatDuration, isAnswered, resultsOut,
  participantState, resumeContest, saveContestAnswers, secondsLeft, startContest, submitContest,
} from '../lib/contests.js'
import McqQuestion from '../components/assessment/questions/McqQuestion.jsx'
import CircuitQuestion from '../components/assessment/questions/CircuitQuestion.jsx'
import CodeQuestion from '../components/assessment/questions/CodeQuestion.jsx'
import CodeTracePanel from '../components/assessment/panels/CodeTracePanel.jsx'
import VizDock from '../components/circuit/VizDock.jsx'
import '../components/assessment/Runner.css'
import '../components/circuit/circuit.css'
import './ContestRunner.css'

/**
 * /assessment/contest/:slug — one invited, timed, server-graded contest.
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

function monotonicNow() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

export default function ContestRunner() {
  const { slug } = useParams()
  const [contest, setContest] = useState(null)
  const [paper, setPaper] = useState(null) // { questions, answers, anchor }
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError(null)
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
        await submitContest(slug, saved?.answers || {}).catch(() => null)
        setContest(await fetchContest(slug))
      }
    } catch (err) {
      setError(err.message)
    }
  }, [slug])

  useEffect(() => { load() }, [load])

  async function begin() {
    setBusy(true)
    setError(null)
    try {
      const session = await startContest(slug)
      setContest(prev => ({ ...prev, ...session.contest, session: session.session }))
      setPaper(toPaper(session))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function finished(outcome) {
    setPaper(null)
    setContest(prev => ({
      ...prev,
      session: { ...(prev?.session || {}), status: 'submitted', ...outcome },
    }))
  }

  if (error && !contest) {
    return (
      <div className="qr-shell">
        <div className="ct-card ct-card--center" role="alert">
          <Lock size={22} aria-hidden="true" />
          <h1 className="ct-card-title">This contest is not open to you</h1>
          <p className="ct-card-copy">{error}</p>
          <Link to="/assessment" className="cs-btn"><ArrowLeft size={14} /> Back to Assessment</Link>
        </div>
      </div>
    )
  }

  if (!contest) {
    return (
      <div className="qr-shell">
        <div className="ct-card ct-card--center" aria-busy="true">
          <Loader2 size={20} className="spin" aria-hidden="true" />
          <p className="ct-card-copy">Loading the contest…</p>
        </div>
      </div>
    )
  }

  if (paper) {
    return <ContestPaper slug={slug} contest={contest} paper={paper} onFinished={finished} />
  }

  return <ContestBriefing contest={contest} onStart={begin} busy={busy} error={error} slug={slug} />
}

function toPaper(session) {
  return {
    questions: session.questions || [],
    answers: session.answers || {},
    anchor: { seconds: session.seconds_remaining ?? 0, at: monotonicNow() },
  }
}

// ── briefing and finished states ───────────────────────────────────────────

function ContestBriefing({ contest, onStart, busy, error, slug }) {
  const state = participantState(contest)
  const released = resultsOut(contest)
  const session = contest.session || {}
  const isPublic = contest.visibility === 'public'
  const startsAt = contest.started_at ? new Date(contest.started_at) : null

  return (
    <div className="qr-shell">
      <Link to="/assessment" className="ct-back"><ArrowLeft size={14} /> Assessment</Link>

      <header className="ct-brief-head">
        <p className="ct-eyebrow"><ShieldCheck size={13} aria-hidden="true" /> {isPublic ? 'Weekly contest, open to everyone' : 'Invited contest'}</p>
        <h1 className="qr-title">{contest.title}</h1>
        {contest.description && <p className="ct-brief-copy">{contest.description}</p>}
      </header>

      <dl className="ct-rules">
        <div><dt>Time</dt><dd>{contest.duration_minutes} min</dd></div>
        <div><dt>Questions</dt><dd>{contest.question_count ?? 'All'}</dd></div>
        <div><dt>Pass mark</dt><dd>{Math.round((contest.pass_mark ?? 0.7) * 100)}%</dd></div>
        <div><dt>Attempts</dt><dd>One</dd></div>
      </dl>

      <section className="ct-card ct-scoring">
        <h2 className="ct-card-title"><Trophy size={16} aria-hidden="true" /> How points work</h2>
        <ul className="ct-list">
          <li><strong>100 points</strong> for every correct answer. A wrong or blank answer scores nothing; there is no penalty.</li>
          <li><strong>Up to 50 bonus points</strong> per correct answer for speed. The bonus falls steadily to zero over your allowed time, so finishing in half your time keeps half the bonus.</li>
          <li><strong>Code must be computed.</strong> A program that prints the expected text instead of working it out earns 50 points and no bonus. The server checks the approach, not just the output.</li>
          <li>Ties are broken by score, then by time taken.</li>
        </ul>
      </section>

      {state === 'open' && (
        <section className="ct-card">
          <h2 className="ct-card-title">Before you start</h2>
          <ul className="ct-list">
            <li>Your clock starts when you press Start and does not pause. Closing the tab does not stop it.</li>
            <li>You get one attempt. Pressing Start again later resumes the same attempt.</li>
            <li>Your answers save automatically as you work. Submit when you are done.</li>
            <li>When the clock reaches zero, your saved answers are submitted for you.</li>
            <li>The server grades your answers. {isPublic ? 'Scores and the leaderboard appear the moment the contest closes.' : 'You will not see a score until the organiser releases results.'}</li>
            {contest.ends_at && (
              <li>The contest closes at {new Date(contest.ends_at).toLocaleTimeString()}. If you start late, you get the time left until then.</li>
            )}
          </ul>
          {error && <p className="ct-error" role="alert"><AlertTriangle size={14} /> {error}</p>}
          <button type="button" className="qr-submit is-ready ct-start" onClick={onStart} disabled={busy}>
            {busy ? <Loader2 size={14} className="spin" /> : <Clock size={14} />} Start the contest
          </button>
        </section>
      )}

      {state === 'upcoming' && (
        <section className="ct-card">
          <h2 className="ct-card-title"><Clock size={16} aria-hidden="true" /> Not open yet</h2>
          {startsAt && contest.phase === 'scheduled' ? (
            <OpensIn contest={contest} startsAt={startsAt} />
          ) : (
            <p className="ct-card-copy">The organiser has not started this contest. This page will let you in once they do. Refresh to check.</p>
          )}
        </section>
      )}

      {state === 'missed' && (
        <section className="ct-card">
          <h2 className="ct-card-title"><Lock size={16} aria-hidden="true" /> This contest has closed</h2>
          <p className="ct-card-copy">You did not start an attempt before it closed.</p>
        </section>
      )}

      {(state === 'submitted' || state === 'expired') && (
        <FinishedCard contest={contest} session={session} released={released} slug={slug} />
      )}
    </div>
  )
}

/** The scheduled-contest notice. Its own component so the clock is read once, in state, not during render. */
function OpensIn({ contest, startsAt }) {
  const [anchor] = useState(() => ({ seconds: Math.max(0, Math.floor((startsAt.getTime() - Date.now()) / 1000)), at: monotonicNow() }))
  const when = d => new Date(d).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' })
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

function FinishedCard({ contest, session, released, slug }) {
  const [board, setBoard] = useState(null)
  const [boardError, setBoardError] = useState(null)

  useEffect(() => {
    if (!released) return
    fetchLeaderboard(slug).then(setBoard).catch(err => setBoardError(err.message))
  }, [released, slug])

  const me = board?.entries?.find(e => e.is_you)

  return (
    <section className="ct-card">
      <h2 className="ct-card-title">
        <Check size={16} aria-hidden="true" /> Your answers are in
      </h2>
      {!released ? (
        <p className="ct-card-copy">
          Your attempt is submitted and locked. {contest.visibility === 'public'
            ? 'Scores and the leaderboard appear the moment the contest closes.'
            : 'The organiser will release scores and the leaderboard after the contest closes.'}
        </p>
      ) : (
        <>
          <div className={`qr-result-banner ${session.passed ? 'is-pass' : 'is-fail'}`}>
            <Trophy size={18} color={session.passed ? 'var(--success)' : 'var(--warning)'} />
            <div>
              <p className="qr-result-title">
                {me?.points ?? session.points ?? '·'} points, {session.score ?? '·'}/{session.total ?? '·'} correct{session.passed ? ', passed' : ''}
              </p>
              {me && (
                <p className="qr-result-sub">
                  Rank {me.rank} of {board.entries.length}, in {formatDuration(me.seconds_taken)}
                </p>
              )}
            </div>
          </div>
          {boardError && <p className="ct-error">{boardError}</p>}
          {board && (
            <div className="ct-board-wrap">
              <table className="ct-board">
                <thead><tr><th>Rank</th><th>Points</th><th>Score</th><th>Time</th><th /></tr></thead>
                <tbody>
                  {board.entries.map((entry, i) => (
                    <tr key={i} className={entry.is_you ? 'is-you' : ''}>
                      <td>{entry.rank}</td>
                      <td><strong>{entry.points ?? '·'}</strong></td>
                      <td>{entry.score ?? '·'}/{entry.total ?? '·'}</td>
                      <td>{formatDuration(entry.seconds_taken)}</td>
                      <td>{entry.is_you ? 'You' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      <p className="ct-foot">{contest.title}</p>
    </section>
  )
}

// ── the paper ──────────────────────────────────────────────────────────────

function ContestPaper({ slug, contest, paper, onFinished }) {
  const { questions } = paper
  const [answers, setAnswers] = useState(paper.answers)
  const [index, setIndex] = useState(0)
  const [flagged, setFlagged] = useState(() => new Set())
  const [saveState, setSaveState] = useState({ status: 'idle', at: null, error: null })
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [tabLeaves, setTabLeaves] = useState(0)

  const answersRef = useRef(answers)
  const dirty = useRef(false)
  const submittedRef = useRef(false)

  const question = questions[index]
  const answer = answers[question?.id]

  const answeredFlags = useMemo(
    () => questions.map(q => isAnswered(q, answers[q.id])),
    [questions, answers],
  )
  const answeredCount = answeredFlags.filter(Boolean).length

  // ── autosave ─────────────────────────────────────────────────────────────
  const flush = useCallback(async () => {
    if (!dirty.current || submittedRef.current) return
    dirty.current = false
    setSaveState(s => ({ ...s, status: 'saving' }))
    try {
      await saveContestAnswers(slug, answersRef.current)
      setSaveState({ status: 'saved', at: new Date(), error: null })
    } catch (err) {
      // Put the flag back: the next change, or the submit, tries again.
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
  useEffect(() => {
    const warn = (event) => {
      if (submittedRef.current) return
      flush()
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [flush])

  // A switch away is counted and shown, not punished. The page cannot tell a
  // participant looking something up from one whose phone rang, and anything
  // stronger than a visible count would be pretending it could. What it can do
  // is make sure a switch is never invisible to the participant themselves.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && !submittedRef.current) {
        setTabLeaves(n => n + 1)
        flush()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [flush])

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
        <div className="ct-card ct-card--center">
          <p className="ct-card-copy">This contest has no questions. Tell the organiser.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="qr-shell ct-paper">
      <div className="ct-clockbar">
        <div className="ct-clockbar-title">
          <strong>{contest.title}</strong>
          <span>{answeredCount} of {questions.length} answered</span>
        </div>
        <div className="ct-progress" aria-hidden="true">
          <span style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
        </div>
        <SaveIndicator state={saveState} />
        <Countdown anchor={paper.anchor} onExpire={onExpire} />
        <button type="button" className="qr-submit is-ready" onClick={() => setConfirming(true)} disabled={submitting}>
          Submit
        </button>
      </div>

      {tabLeaves > 0 && (
        <p className="ct-warning" role="status">
          <AlertTriangle size={14} aria-hidden="true" />
          You left this tab {tabLeaves} time{tabLeaves === 1 ? '' : 's'}. The clock keeps running while you are away.
        </p>
      )}
      {submitError && <p className="ct-error" role="alert"><AlertTriangle size={14} /> {submitError}</p>}

      <div className="qr-layout has-sidebar">
        <aside className="cs-panel qr-sidebar">
          <div className="cs-panel-head">
            <div className="cs-panel-heading">
              <h2 className="cs-panel-title">Questions</h2>
              <p className="cs-panel-sub">{answeredCount} answered · {flagged.size} flagged</p>
            </div>
          </div>
          <div className="cs-panel-body qr-sidebar-list">
            {questions.map((q, i) => (
              <button
                key={q.id}
                type="button"
                className={`qr-sidebar-item${i === index ? ' is-active' : ''}${answeredFlags[i] ? ' is-answered' : ''}`}
                onClick={() => setIndex(i)}
              >
                <span className="qr-sidebar-item-icon">
                  {answeredFlags[i] ? <Check size={13} /> : <Circle size={13} />}
                </span>
                <span className="qr-sidebar-item-body">
                  <span className="qr-sidebar-item-num">Q{i + 1}</span>
                  <span className="qr-sidebar-item-type">{TYPE_LABEL[q.type] || q.type}</span>
                </span>
                {flagged.has(q.id) && <Flag size={12} className="ct-flag-mark" aria-label="Flagged" />}
              </button>
            ))}
          </div>
        </aside>

        <section className={`cs-panel qr-main${question.type === 'mcq' ? ' qr-main-full' : ''}`}>
          <div className="cs-panel-head">
            <div className="cs-panel-heading">
              <h2 className="cs-panel-title">Question {index + 1}</h2>
              <p className="cs-panel-sub">{question.prompt}</p>
            </div>
            <button
              type="button"
              className={`cs-btn ct-flag-btn${flagged.has(question.id) ? ' is-on' : ''}`}
              onClick={toggleFlag}
              aria-pressed={flagged.has(question.id)}
            >
              <Flag size={13} /> {flagged.has(question.id) ? 'Flagged' : 'Flag for review'}
            </button>
          </div>
          <div className={`cs-panel-body${question.type === 'circuit' ? ' is-flush' : ''}`}>
            {question.type === 'mcq' && (
              <McqQuestion key={question.id} item={question} answer={answer} onAnswer={setAnswer} onPreview={noop} />
            )}
            {question.type === 'circuit' && (
              <CircuitQuestion key={question.id} item={question} answer={answer} onAnswer={setAnswer} />
            )}
            {question.type === 'code' && (
              <CodeQuestion key={question.id} item={question} answer={answer} onAnswer={setAnswer} />
            )}
          </div>
        </section>

        {question.type !== 'mcq' && (
          <section className="cs-panel qr-viz">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title">{question.type === 'circuit' ? 'Your state' : 'Your output'}</h2>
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
        <button type="button" className="cs-btn is-icon" onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0} aria-label="Previous question">
          <ChevronLeft size={14} />
        </button>
        {!isLast ? (
          <button type="button" className="cs-btn" onClick={() => setIndex(i => Math.min(questions.length - 1, i + 1))}>
            Next <ChevronRight size={14} />
          </button>
        ) : (
          <button type="button" className="qr-submit is-ready" onClick={() => setConfirming(true)} disabled={submitting}>
            Review and submit
          </button>
        )}
      </div>

      {confirming && (
        <div className="ct-modal-scrim" role="presentation" onClick={() => !submitting && setConfirming(false)}>
          <div
            className="ct-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ct-confirm-title"
            onClick={e => e.stopPropagation()}
          >
            <h2 id="ct-confirm-title" className="ct-card-title">Submit your answers?</h2>
            <p className="ct-card-copy">
              You cannot change anything after this. Time left: <Countdown anchor={paper.anchor} bare />.
            </p>
            <ul className="ct-list">
              <li>{answeredCount} of {questions.length} questions answered.</li>
              {unanswered > 0 && <li className="is-warn">{unanswered} unanswered. These count as wrong.</li>}
              {flagged.size > 0 && <li className="is-warn">{flagged.size} flagged for review.</li>}
            </ul>
            <div className="ct-modal-actions">
              <button type="button" className="cs-btn" onClick={() => setConfirming(false)} disabled={submitting}>
                Keep working
              </button>
              <button type="button" className="qr-submit is-ready" onClick={() => submit()} disabled={submitting}>
                {submitting ? <Loader2 size={14} className="spin" /> : <Lock size={14} />} Submit and lock
              </button>
            </div>
          </div>
        </div>
      )}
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
 */
function Countdown({ anchor, onExpire, bare = false }) {
  const [left, setLeft] = useState(() => secondsLeft(anchor, monotonicNow()))
  const fired = useRef(false)

  useEffect(() => {
    const tick = () => setLeft(secondsLeft(anchor, monotonicNow()))
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [anchor])

  useEffect(() => {
    if (left > 0 || fired.current || !onExpire) return
    fired.current = true
    onExpire()
  }, [left, onExpire])

  if (bare) return <strong>{formatClock(left)}</strong>

  const tone = clockTone(left)
  return (
    <div className={`ct-clock is-${tone}`} role="timer" aria-live={tone === 'calm' ? 'off' : 'polite'}>
      <Clock size={15} aria-hidden="true" />
      <span className="ct-clock-value">{formatClock(left)}</span>
    </div>
  )
}

function SaveIndicator({ state }) {
  if (state.status === 'saving') return <span className="ct-save">Saving…</span>
  if (state.status === 'error') return <span className="ct-save is-error" title={state.error}>Not saved</span>
  if (state.status === 'saved') return <span className="ct-save is-ok">Saved {state.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
  return <span className="ct-save" />
}
