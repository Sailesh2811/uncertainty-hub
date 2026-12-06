import { useCallback, useEffect, useId, useMemo, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, NotebookPen, RotateCcw, Trophy, XCircle } from 'lucide-react'
import { simulate } from '../../lib/quantum/simulator.js'
import { emptyCircuit } from '../../lib/quantum/circuitModel.js'
import { gradeItem, gradeTest, gradeChallenge, passCount, challengePassRule, TEST_PASS_MARK } from './grading.js'
import { prefersReducedMotion } from './prefersReducedMotion.js'
import { useLeaveGuard } from './useLeaveGuard.js'
import QuestionSidebar from './QuestionSidebar.jsx'
import NotesPanel from './NotesPanel.jsx'
import AssessmentText from './AssessmentText.jsx'
import McqQuestion from './questions/McqQuestion.jsx'
import CircuitQuestion from './questions/CircuitQuestion.jsx'
import CodeQuestion from './questions/CodeQuestion.jsx'
import ExplainQuestion from './questions/ExplainQuestion.jsx'
import OrderQuestion from './questions/OrderQuestion.jsx'
import MatchQuestion from './questions/MatchQuestion.jsx'
import NumericQuestion from './questions/NumericQuestion.jsx'
import HardwareStackBuilder from './hardware/HardwareStackBuilder.jsx'
import OptionStatePreview from './panels/OptionStatePreview.jsx'
import LiveVizPanel from './panels/LiveVizPanel.jsx'
import CodeTracePanel from './panels/CodeTracePanel.jsx'
import './Runner.css'

// Question types with no live-simulation counterpart render one full-width
// panel instead of main+viz, same treatment 'hardware' already gets — an
// empty "Live simulation" panel next to a textarea or a step list is dead
// space, and dead space is exactly what breaks fitting the screen.
const FULL_WIDTH_TYPES = new Set(['hardware', 'explain', 'order', 'match'])

/**
 * Shared shell for both the Assessment runner (mode="test", many questions,
 * a sidebar) and the Challenge runner (mode="challenge", one question, no
 * sidebar). One reducer holds { index, answers }, exposed to the three panes
 * as props rather than context — three consumers is not enough to earn a
 * context, and passing props keeps every pane's dependency on the runner
 * explicit.
 *
 * WORK IS NOT LOST. `{ index, answers }` is mirrored into sessionStorage under
 * `runKey`, restored on mount and cleared on submit, so a reload, a nav tab or
 * a Back gesture returns the learner to the question they left with every
 * answer in place. Leaving with unsubmitted answers also asks first.
 *
 * SUBMIT LOCKS. After submit the answers stop changing (setAnswer ignores
 * them) and every grade on screen is the one frozen at submit, so the
 * sidebar, the explanations and the banner cannot disagree.
 */

function reducer(state, action) {
  switch (action.type) {
    case 'SET_ANSWER':
      return { ...state, answers: { ...state.answers, [action.id]: action.value } }
    case 'GOTO':
      return { ...state, index: Math.max(0, Math.min(action.index, action.max)) }
    case 'RESET':
      return { index: 0, answers: {} }
    default:
      return state
  }
}

/**
 * True on a device with no hover (a phone, most tablets). The multiple-choice
 * preview there cannot be summoned by hovering, so an empty preview panel is
 * a box that says "hover" to someone who cannot.
 */
function useTouchOnly() {
  const query = '(hover: none)'
  const [touchOnly, setTouchOnly] = useState(
    () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query)?.matches),
  )
  useEffect(() => {
    const mq = typeof window !== 'undefined' ? window.matchMedia?.(query) : null
    if (!mq?.addEventListener) return undefined
    const onChange = e => setTouchOnly(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return touchOnly
}

function storageKeyFor(runKey) {
  return runKey ? `qcb:assessment-run:${runKey}` : null
}

function loadRun({ key, max }) {
  const blank = { index: 0, answers: {} }
  if (!key) return blank
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return blank
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || typeof parsed.answers !== 'object' || !parsed.answers) return blank
    const index = Number.isInteger(parsed.index) ? Math.max(0, Math.min(parsed.index, max)) : 0
    return { index, answers: parsed.answers }
  } catch {
    return blank
  }
}

function saveRun(key, value) {
  if (!key) return
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or a full quota: the run still works, it just will not
    // survive a reload. The leave guard below still asks before leaving.
  }
}

function clearRun(key) {
  if (!key) return
  try { sessionStorage.removeItem(key) } catch { /* see saveRun */ }
}

const TYPE_LABEL = {
  mcq: 'Multiple choice',
  circuit: 'Build a circuit',
  code: 'Finish the program',
  hardware: 'Assemble the hardware',
  explain: 'Explain in your own words',
  order: 'Put the steps in order',
  match: 'Match the pairs',
  numeric: 'Work out a value',
}

// What "answered" means for a one-question challenge, said as the next step.
const CHALLENGE_START = {
  circuit: 'Place a gate to submit.',
  code: 'Run your program once to submit.',
  hardware: 'Place a component to submit.',
}

export default function QuestionRunner({ mode, title, items, onFinish, testId, runKey, nextHref, nextLabel }) {
  const storageKey = storageKeyFor(runKey)
  const [{ index, answers }, dispatch] = useReducer(reducer, { key: storageKey, max: items.length - 1 }, loadRun)
  const [preview, setPreview] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const stackRef = useRef(null)
  const resultHeadingRef = useRef(null)
  const questionHeadingRef = useRef(null)
  const focusQuestion = useRef(false)
  const uid = useId()
  const touchOnly = useTouchOnly()

  const liveGrades = useMemo(() => items.map(it => gradeItem(it, answers[it.id])), [items, answers])
  // After submit, the grades on screen are the ones the score was computed
  // from, not a live recomputation.
  const grades = submitted && result?.grades ? result.grades : liveGrades
  const item = items[index]
  const answer = answers[item.id]
  const grade = grades[index]

  // Mirror the run into this tab's storage while it is in progress.
  useEffect(() => {
    if (submitted) return
    if (Object.keys(answers).length === 0 && index === 0) return
    saveRun(storageKey, { index, answers })
  }, [storageKey, index, answers, submitted])

  const hasWork = !submitted && Object.keys(answers).length > 0
  useLeaveGuard(
    hasWork,
    mode === 'test'
      ? 'Leave this test without submitting? Your answers stay in this browser tab, so you can come back and finish.'
      : 'Leave this challenge without submitting? Your work stays in this browser tab, so you can come back and finish.',
  )

  const setAnswer = useCallback((value) => {
    if (submitted) return
    dispatch({ type: 'SET_ANSWER', id: item.id, value })
  }, [item.id, submitted])

  const goto = useCallback((i) => {
    focusQuestion.current = true
    dispatch({ type: 'GOTO', index: i, max: items.length - 1 })
  }, [items.length])

  // Moving between questions moves focus to the new question's heading, so a
  // keyboard or screen-reader user lands on what changed, not on a button
  // whose question has gone.
  useEffect(() => {
    if (!focusQuestion.current) return
    focusQuestion.current = false
    questionHeadingRef.current?.focus({ preventScroll: false })
  }, [index, attempt])

  const sim = useMemo(
    () => (item.type === 'circuit' ? simulate(answer || emptyCircuit(item.numQubits)) : null),
    [item, answer],
  )

  const verdict = useMemo(() => {
    if (!result) return null
    if (mode === 'test') {
      const need = passCount(result.total)
      return {
        title: `${result.score} of ${result.total} correct. ${result.passed ? 'Passed.' : 'Not passed yet.'}`,
        sub: result.passed
          ? `The pass mark is ${need} of ${result.total}.`
          : `The pass mark is ${need} of ${result.total}. Review the questions marked not correct, then try again.`,
      }
    }
    const pct = Math.round(result.score * 1000) / 10
    return {
      title: `${pct}%. ${result.passed ? 'Solved.' : 'Not solved yet.'}`,
      sub: challengePassRule(item),
    }
  }, [result, mode, item])

  async function finish() {
    setSaving(true)
    const outcome = mode === 'test' ? gradeTest(items, answers) : gradeChallenge(item, answer)
    setResult(outcome)
    setSubmitted(true)
    setSaveError(null)
    clearRun(storageKey)
    // A failed save must not be invisible: the score just shown is real, but
    // if it did not reach the database the learner needs to know rather than
    // assume it is recorded. Same "swallows nothing" policy as savedCode.js.
    let failed = null
    try {
      await onFinish?.(outcome, answers)
    } catch (err) {
      failed = err?.message || 'Could not save your result.'
      setSaveError(failed)
    } finally {
      setSaving(false)
    }
    setAnnouncement(failed ? `Submitted, but not saved. ${failed}` : 'Submitted. Your result is below the title.')
  }

  // Put focus on the result once it renders: the Submit button that had it
  // is gone, and the result is what changed.
  useEffect(() => {
    if (!submitted) return
    stackRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    resultHeadingRef.current?.focus({ preventScroll: true })
  }, [submitted])

  function tryAgain() {
    clearRun(storageKey)
    dispatch({ type: 'RESET' })
    setSubmitted(false)
    setResult(null)
    setSaveError(null)
    setPreview(null)
    setAttempt(n => n + 1)
    setAnnouncement('Answers cleared. Starting again from question 1.')
    focusQuestion.current = true
  }

  const firstWrong = submitted ? grades.findIndex(g => !g.correct) : -1

  const allAnswered = liveGrades.every(g => g.answered)
  const leftCount = liveGrades.filter(g => !g.answered).length
  const isLast = index === items.length - 1
  // Submit sits on the last question, and on any question once every one has
  // an answer, so a learner who went back to check one need not page forward.
  const showSubmit = !submitted && (mode === 'challenge' || isLast || allAnswered)
  const backTo = `/assessment?mode=${mode === 'test' ? 'tests' : 'challenges'}`
  const headingId = `${uid}-question`
  const promptId = `${uid}-prompt`
  const leftId = `${uid}-left`
  // A multiple choice whose options carry no state has nothing to preview, and
  // on a touch-only device the preview waits for a pick: until then the
  // question takes the full width rather than sit beside an empty panel.
  const mcqPreviews = item.type === 'mcq' && item.options?.some(o => o.state)
  const hideMcqViz = item.type === 'mcq' && (!mcqPreviews || (touchOnly && !preview))
  const isFull = FULL_WIDTH_TYPES.has(item.type) || hideMcqViz
  const flushBody = item.type === 'circuit' || item.type === 'hardware'

  const passLine = mode === 'test'
    ? `Practice test. Pass: ${passCount(items.length)} of ${items.length} (${Math.round(TEST_PASS_MARK * 100)}%). Retake any time.`
    : `Challenge. ${challengePassRule(item)}`

  const questionBody = (
    <div key={`${item.id}-${attempt}`} className="qr-question">
      <AssessmentText as="p" id={promptId} className="qr-prompt" value={item.prompt} />

      {item.type === 'mcq' && (
        <McqQuestion
          item={item}
          answer={answer}
          onAnswer={setAnswer}
          onPreview={setPreview}
          submitted={submitted}
          labelledBy={promptId}
          name={`${uid}-${item.id}`}
        />
      )}
      {item.type === 'circuit' && <CircuitQuestion item={item} answer={answer} onAnswer={setAnswer} readOnly={submitted} />}
      {item.type === 'code' && <CodeQuestion item={item} answer={answer} onAnswer={setAnswer} readOnly={submitted} />}
      {item.type === 'numeric' && (
        <NumericQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} labelledBy={promptId} />
      )}
      {item.type === 'hardware' && (
        // Keyed by item id (via the wrapper): two hardware challenges share a
        // route pattern, and HardwareStackBuilder's local state (armed
        // component, hover, the validate-checklist reveal) must not carry over.
        <HardwareStackBuilder item={item} answer={answer} onAnswer={setAnswer} grade={grade} readOnly={submitted} />
      )}
      {item.type === 'explain' && (
        <ExplainQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} labelledBy={promptId} />
      )}
      {item.type === 'order' && (
        <OrderQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} />
      )}
      {item.type === 'match' && (
        <MatchQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} />
      )}

      {submitted && mode === 'test' && (
        <div className={`qr-explanation${grade.correct ? ' is-correct' : ' is-wrong'}`}>
          <p className="qr-explanation-verdict">{grade.correct ? 'Correct.' : 'Not correct.'}</p>
          {item.explanation && item.type !== 'hardware' && <AssessmentText as="p" value={item.explanation} />}
        </div>
      )}
      {submitted && mode === 'challenge' && item.explanation && item.type !== 'hardware' && (
        <div className={`qr-explanation${grade.correct ? ' is-correct' : ''}`}>
          <AssessmentText as="p" value={item.explanation} />
        </div>
      )}
    </div>
  )

  return (
    <div ref={stackRef} className="qr-shell">
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>

      <header className="qr-header">
        <div className="qr-header-text">
          <Link to={backTo} className="redirect-link redirect-link--back redirect-chip--sm qr-back"><ArrowLeft size={14} aria-hidden="true" /> Assessment</Link>
          <h1 className="qr-title">{title}</h1>
          <p className="qr-header-sub">{passLine}</p>
        </div>
        {mode === 'test' && testId && (
          <button
            type="button"
            className="btn-secondary btn-sm qr-notes-toggle"
            onClick={() => setNotesOpen(true)}
            aria-haspopup="dialog"
          >
            <NotebookPen size={14} aria-hidden="true" /> Notes
          </button>
        )}
      </header>

      {mode === 'test' && testId && (
        <NotesPanel key={testId} testId={testId} open={notesOpen} onClose={() => setNotesOpen(false)} />
      )}

      {submitted && verdict && (
        <section className={`qr-result-banner ${result.passed ? 'is-pass' : 'is-fail'}`} aria-labelledby={`${uid}-result`}>
          {result.passed
            ? <Trophy size={20} className="qr-result-icon is-pass" aria-hidden="true" />
            : <XCircle size={20} className="qr-result-icon is-fail" aria-hidden="true" />}
          <div className="qr-result-text">
            <h2 id={`${uid}-result`} ref={resultHeadingRef} tabIndex={-1} className="qr-result-title">{verdict.title}</h2>
            <p className="qr-result-sub">{verdict.sub}</p>
            <p className={`qr-result-save${saveError ? ' is-error' : ''}`} role={saveError ? 'alert' : undefined}>
              {saving ? 'Saving your result.' : saveError ? `Not saved: ${saveError}` : 'Result saved to your record.'}
            </p>
          </div>
          <div className="qr-result-actions">
            {mode === 'test' && firstWrong >= 0 && (
              <button type="button" className="btn-secondary" onClick={() => goto(firstWrong)}>
                Review answers
              </button>
            )}
            {nextHref && result.passed && (
              <Link to={nextHref} className="btn-primary">
                {nextLabel || 'Next challenge'} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
            <button type="button" className={result.passed && nextHref ? 'btn-secondary' : 'btn-primary'} onClick={tryAgain}>
              <RotateCcw size={15} aria-hidden="true" /> Try again
            </button>
            <Link to={backTo} className="btn-quiet">Back to Assessment</Link>
          </div>
        </section>
      )}

      <div className={`qr-layout${mode === 'test' ? ' has-sidebar' : ''}`}>
        {mode === 'test' && (
          <QuestionSidebar items={items} grades={grades} index={index} submitted={submitted} onGoto={goto} />
        )}

        <section
          className={`cs-panel qr-main${isFull ? ' qr-main-full' : ''}`}
          aria-labelledby={headingId}
        >
          <div className="cs-panel-head">
            <div className="cs-panel-heading">
              <h2 id={headingId} ref={questionHeadingRef} tabIndex={-1} className="cs-panel-title qr-question-label">
                {mode === 'test' ? `Question ${index + 1} of ${items.length}` : 'The challenge'}
                <span className="qr-question-type"> · {TYPE_LABEL[item.type] || item.type}</span>
              </h2>
            </div>
          </div>
          <div className={`cs-panel-body${flushBody ? ' is-flush' : ''}`}>
            {questionBody}
          </div>
        </section>

        {!isFull && (
          <section className="cs-panel qr-viz" aria-label="Live simulation">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title">Live simulation</h2>
              </div>
            </div>
            <div className="cs-panel-body">
              {item.type === 'mcq' && <OptionStatePreview state={preview} />}
              {item.type === 'circuit' && <LiveVizPanel item={item} circuit={answer || emptyCircuit(item.numQubits)} sim={sim} grade={grade} />}
              {item.type === 'code' && <CodeTracePanel item={item} answer={answer} />}
              {item.type === 'numeric' && <OptionStatePreview state={item.state || null} />}
            </div>
          </section>
        )}
      </div>

      <div className="qr-toolbar">
        {mode === 'test' && (
          <button type="button" className="btn-secondary" onClick={() => goto(index - 1)} disabled={index === 0}>
            <ChevronLeft size={16} aria-hidden="true" /> Previous
          </button>
        )}

        {mode === 'test' && !isLast && (
          <button type="button" className="btn-secondary" onClick={() => goto(index + 1)}>
            Next <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}

        {showSubmit && (
          <div className="qr-submit-group">
            {!allAnswered && (
              <span id={leftId} className="qr-toolbar-note">
                {mode === 'test'
                  ? `${leftCount} ${leftCount === 1 ? 'question' : 'questions'} left to answer`
                  : (CHALLENGE_START[item.type] || 'Answer the challenge to submit.')}
              </span>
            )}
            <button
              type="button"
              className="btn-primary qr-submit"
              onClick={finish}
              disabled={!allAnswered || saving}
              aria-describedby={!allAnswered ? leftId : undefined}
            >
              {mode === 'test' ? `Submit ${items.length} answers` : 'Submit challenge'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
