import { useCallback, useMemo, useReducer, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, NotebookPen, Trophy, XCircle } from 'lucide-react'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion, AnimatePresence } from 'framer-motion'
import { simulate } from '../../lib/quantum/simulator.js'
import { emptyCircuit } from '../../lib/quantum/circuitModel.js'
import { gradeItem, gradeTest, gradeChallenge } from './grading.js'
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
 */

function reducer(state, action) {
  switch (action.type) {
    case 'SET_ANSWER':
      return { ...state, answers: { ...state.answers, [action.id]: action.value } }
    case 'GOTO':
      return { ...state, index: Math.max(0, Math.min(action.index, action.max)) }
    default:
      return state
  }
}

export default function QuestionRunner({ mode, title, items, onFinish, testId }) {
  const [{ index, answers }, dispatch] = useReducer(reducer, { index: 0, answers: {} })
  const [preview, setPreview] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const stackRef = useRef(null)

  const grades = useMemo(() => items.map(it => gradeItem(it, answers[it.id])), [items, answers])
  const item = items[index]
  const answer = answers[item.id]
  const grade = grades[index]

  const setAnswer = useCallback((value) => {
    dispatch({ type: 'SET_ANSWER', id: item.id, value })
  }, [item.id])

  const goto = useCallback((i) => dispatch({ type: 'GOTO', index: i, max: items.length - 1 }), [items.length])

  const sim = useMemo(
    () => (item.type === 'circuit' ? simulate(answer || emptyCircuit(item.numQubits)) : null),
    [item, answer],
  )

  async function finish() {
    setSaving(true)
    let outcome
    if (mode === 'test') {
      outcome = gradeTest(items, answers)
    } else {
      outcome = gradeChallenge(item, answer)
    }
    setResult(outcome)
    setSubmitted(true)
    setSaveError(null)
    // A failed save must not be invisible: the score just shown is real, but
    // if it did not reach the database the learner needs to know rather than
    // assume it is recorded. Same "swallows nothing" policy as savedCode.js.
    try {
      await onFinish?.(outcome, answers)
    } catch (err) {
      setSaveError(err?.message || 'Could not save your result.')
    } finally {
      setSaving(false)
    }
    stackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const allAnswered = grades.every(g => g.answered)
  const isLast = index === items.length - 1

  return (
    <div ref={stackRef} className="qr-shell">
      <header className="qr-header">
        <div className="qr-header-text">
          <h1 className="qr-title">{title}</h1>
          {mode === 'test' && (
            <p className="qr-header-sub">Question {index + 1} of {items.length}</p>
          )}
        </div>
        {mode === 'test' && testId && (
          <button type="button" className="qr-notes-toggle" onClick={() => setNotesOpen(true)}>
            <NotebookPen size={14} aria-hidden="true" /> Notes
          </button>
        )}
      </header>

      {mode === 'test' && testId && (
        <NotesPanel key={testId} testId={testId} open={notesOpen} onClose={() => setNotesOpen(false)} />
      )}

      <AnimatePresence>
        {submitted && (
          <Motion.div
            className={`qr-result-banner ${result.passed ? 'is-pass' : 'is-fail'}`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {result.passed ? <Trophy size={18} color="var(--success)" /> : <XCircle size={18} color="var(--warning)" />}
            <div>
              {mode === 'test' ? (
                <p className="qr-result-title">{result.score}/{result.total} correct{result.passed ? ' — passed' : ''}</p>
              ) : (
                <p className="qr-result-title">{Math.round(result.score * 100)}%{result.passed ? ' — solved' : ''}</p>
              )}
              <p className="qr-result-sub">
                {saving ? 'Saving your result…' : saveError ? saveError : 'Result recorded.'}
              </p>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>

      <div className={`qr-layout${mode === 'test' ? ' has-sidebar' : ''}`}>
        {mode === 'test' && (
          <QuestionSidebar items={items} grades={grades} index={index} submitted={submitted} onGoto={goto} />
        )}

        {FULL_WIDTH_TYPES.has(item.type) ? (
          <section className="cs-panel qr-main qr-main-full">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title">{mode === 'test' ? `Question ${index + 1}` : 'Challenge'}</h2>
                <AssessmentText as="p" className="cs-panel-sub" value={item.prompt} />
              </div>
            </div>
            <div className={`cs-panel-body${item.type === 'hardware' ? ' is-flush' : ''}`}>
              {item.type === 'hardware' && (
                // Keyed by item id: there are now two hardware challenges on the
                // same route pattern (/assessment/challenge/hardware/:id), and
                // without a fresh instance per item, HardwareStackBuilder's own
                // local state (armed component, hover, the validate-checklist
                // reveal) would carry over across a browser back/forward
                // between them instead of resetting.
                <HardwareStackBuilder key={item.id} item={item} answer={answer} onAnswer={setAnswer} grade={grade} />
              )}
              {item.type === 'explain' && (
                <ExplainQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} />
              )}
              {item.type === 'order' && (
                <OrderQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} />
              )}
              {item.type === 'match' && (
                <MatchQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} />
              )}

              {submitted && item.explanation && item.type !== 'hardware' && (
                <div className={`qr-explanation${grade.correct ? ' is-correct' : ''}`}>
                  <AssessmentText as="p" value={item.explanation} />
                </div>
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="cs-panel qr-main">
              <div className="cs-panel-head">
                <div className="cs-panel-heading">
                  <h2 className="cs-panel-title">{mode === 'test' ? `Question ${index + 1}` : 'Challenge'}</h2>
                  <AssessmentText as="p" className="cs-panel-sub" value={item.prompt} />
                </div>
              </div>
              <div className={`cs-panel-body${item.type === 'circuit' ? ' is-flush' : ''}`}>
                {item.type === 'mcq' && <McqQuestion item={item} answer={answer} onAnswer={setAnswer} onPreview={setPreview} />}
                {item.type === 'circuit' && <CircuitQuestion item={item} answer={answer} onAnswer={setAnswer} />}
                {item.type === 'code' && <CodeQuestion item={item} answer={answer} onAnswer={setAnswer} />}
                {item.type === 'numeric' && <NumericQuestion item={item} answer={answer} onAnswer={setAnswer} submitted={submitted} />}

                {submitted && item.explanation && (
                  <div className={`qr-explanation${grade.correct ? ' is-correct' : ''}`}>
                    <AssessmentText as="p" value={item.explanation} />
                  </div>
                )}
              </div>
            </section>

            <section className="cs-panel qr-viz">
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
          </>
        )}
      </div>

      <div className="qr-toolbar">
        <button type="button" className="cs-btn is-icon" onClick={() => goto(index - 1)} disabled={index === 0} aria-label="Previous question">
          <ChevronLeft size={14} />
        </button>

        {mode === 'test' && !isLast && (
          <button type="button" className="cs-btn" onClick={() => goto(index + 1)}>
            Next <ChevronRight size={14} />
          </button>
        )}

        {!submitted && (mode === 'challenge' || isLast) && (
          <button type="button" className={`qr-submit${allAnswered ? ' is-ready' : ''}`} onClick={finish} disabled={!allAnswered || saving}>
            {allAnswered ? (mode === 'test' ? `Submit ${items.length} answers` : 'Finish') : `${grades.filter(g => !g.answered).length} left`}
          </button>
        )}
      </div>
    </div>
  )
}
