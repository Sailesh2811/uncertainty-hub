import { CheckCircle, Circle, Loader2, RotateCcw, Trophy, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { AnimatePresence, motion as Motion } from 'framer-motion'
import QuizProgress from './QuizProgress.jsx'
import {
  normalizeQuantumText,
} from '../lib/quantumText.js'
import { PASS_MARK, markCompletedLocal, submitQuizDB } from '../lib/progress.js'
import { getUser } from '../lib/auth.js'
import { Link } from 'react-router-dom'
import { courseFor } from '../lib/courses.js'
import { LESSON_TITLES } from '../lib/lessons.js'
import { loadDueCount } from '../lib/reviewDue.js'
import { MathContent } from './RichMathText'

const LETTER = (i) => String.fromCharCode(65 + i)

function optionClassName({ isSelected, isSubmitted, isCorrectOption, isWrongSelection }) {
  if (isCorrectOption && isSubmitted) return 'quiz-option is-correct'
  if (isWrongSelection) return 'quiz-option is-wrong'
  if (isSelected && !isSubmitted) return 'quiz-option is-selected'
  return 'quiz-option'
}

function renderQuizText(value) {
  const normalized = normalizeQuantumText(value)
  return <MathContent>{normalized}</MathContent>
}

function statusBadgeClass(submitted, isCorrect, isWrong, answered) {
  if (!submitted) return answered ? 'badge badge--accent' : 'badge'
  if (isCorrect) return 'badge badge--success'
  if (isWrong) return 'badge badge--danger'
  return 'badge'
}

function statusLabel(submitted, isCorrect, isWrong, answered) {
  if (!submitted) return answered ? 'Answered' : 'Waiting'
  if (isCorrect) return 'Correct'
  if (isWrong) return 'Incorrect'
  return 'Skipped'
}

function progressBadgeClass(submitted, correct, incorrect, answered) {
  if (!submitted) return answered ? 'badge badge--accent' : 'badge'
  if (correct) return 'badge badge--success'
  if (incorrect) return 'badge badge--danger'
  return 'badge'
}

export default function QuizSection({ quiz, lessonId }) {
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(null)
  // How many questions have finished revealing their result. Marking them all
  // at once turns six simultaneous colour changes into a flash you cannot
  // read; walking down the page at 90ms a row lets the eye follow which ones
  // went wrong, which is the only part of the result worth studying.
  const [revealStep, setRevealStep] = useState(0)
  const stackRef = useRef(null)
  // Read once at mount. When motion is reduced the stagger is skipped and
  // every row is revealed at submit — derived below rather than written from
  // the effect, which would be a cascading render for a value we already know.
  const [staggers] = useState(
    () => typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true,
  )
  // What the server said about this attempt. The pass mark lives there, so the
  // banner must not decide for itself whether the lesson is complete — null
  // means the answer has not come back yet.
  const [outcome, setOutcome] = useState(null)

  // Declared before the early return so the hook order never changes with the
  // shape of the lesson data.
  useEffect(() => {
    if (!submitted || !staggers) return undefined
    const count = quiz?.length ?? 0
    let i = 0
    const id = setInterval(() => {
      i += 1
      setRevealStep(i)
      if (i >= count) clearInterval(id)
    }, 90)
    return () => clearInterval(id)
  }, [submitted, staggers, quiz])

  if (!quiz?.length) return (
    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '8px 0' }}>
      No quiz available for this lesson.
    </p>
  )

  const total = quiz.length
  // Where the course goes after this lesson, for the pass banner.
  const course = courseFor(lessonId)
  const nextId = course ? course.lessons[course.lessons.indexOf(lessonId) + 1] : null
  const nextInCourse = nextId ? { id: nextId, label: LESSON_TITLES[nextId], course: course.title } : null
  // How many result rows are currently showing their verdict.
  const revealed = submitted ? (staggers ? revealStep : total) : 0
  const answeredCount = Object.keys(answers).length
  const allAnswered = answeredCount === total
  const perfect = score === total
  const passPercent = Math.round(PASS_MARK * 100)
  // Amber, not red, until the server answers: the attempt may well have passed
  // and flashing a failure first would be worse than a moment of neutrality.
  const resultTone = outcome?.passed
    ? 'quiz-result-banner--success'
    : 'quiz-result-banner--warning'

  function pickAnswer(qi, option) {
    if (submitted) return
    setAnswers(prev => ({ ...prev, [qi]: option }))
  }

  function submit() {
    const correct = quiz.filter((q, i) => answers[i] === q.answer).length
    setScore(correct)
    setSubmitted(true)
    setRevealStep(0)
    setOutcome(null)
    // The banner appears above the questions; without this the reader is left
    // looking at question four while their result renders off-screen.
    stackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

    if (!lessonId) return

    // Save to database if signed in. Gated on the user object, not on
    // user.email: email is null for phone/OAuth-only identities, and progress
    // is keyed by auth uid regardless.
    const user = getUser()
    if (!user) {
      // Signed out: the same rule, recorded on this device only.
      const passed = total > 0 && correct / total >= PASS_MARK
      if (passed) markCompletedLocal(lessonId, 'quiz')
      setOutcome({ passed, completed: passed, offline: true })
      return
    }

    // The server owns the pass mark and writes the completion in the same
    // request, so the banner reports what actually happened rather than
    // guessing and being contradicted on the next page load.
    submitQuizDB(lessonId, correct, total).then((result) => {
      setOutcome(result)
      // A pass seeds new review questions; the bar's count is now stale.
      if (result.passed && !result.offline) loadDueCount({ force: true })
    })
  }

  function reset() {
    setAnswers({})
    setSubmitted(false)
    setScore(null)
    setRevealStep(0)
    setOutcome(null)
  }

  /** Jump to a question from the progress strip. */
  function goToQuestion(qi) {
    document.getElementById(`quiz-q${qi}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <div ref={stackRef}>
      {/* Header with score/progress */}
      <div className="quiz-header">
        <div>
          <p className="section-intro-label quiz-label-muted">Review</p>
          <h3 className="section-intro-title">Answer the quiz</h3>
          <p className="section-intro-subtitle">
            {submitted
              ? 'Every answer is explained below, the wrong ones are the useful ones.'
              : 'Pick an answer for each. Nothing is scored until you submit.'}
          </p>
        </div>

        <div className="quiz-header-actions">
          <QuizProgress
            total={total}
            answered={answeredCount}
            submitted={submitted}
            score={score ?? 0}
            passed={Boolean(outcome?.passed)}
          />
          {submitted && (
            <button type="button" onClick={reset} className="quiz-retry">
              <RotateCcw size={13} />
              Retry quiz
            </button>
          )}
        </div>
      </div>

      {/* Result banner */}
      <AnimatePresence>
      {submitted && (
        <Motion.div
          className={`quiz-result-banner ${resultTone}`}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {outcome === null
            ? <Loader2 size={18} className="spin" />
            : outcome.passed
              ? <Trophy size={18} color="var(--success)" />
              : <XCircle size={18} color="var(--warning)" />
          }
          <div>
            <p className="quiz-result-title">
              {score}/{total} correct{perfect ? ', perfect score' : ''}
            </p>
            <p className="quiz-result-subtitle">
              {outcome === null
                ? 'Saving your result…'
                : outcome.passed
                  ? outcome.offline
                    ? 'Passed, recorded on this device. Sign in to keep it across devices.'
                    : 'Passed. This lesson is now marked complete.'
                  : `You need ${passPercent}% to complete this lesson. Review the explanations below, then retry.`}
            </p>
            {outcome?.passed && !outcome.offline && (
              <p className="quiz-result-next">
                Its questions now join your daily review on <Link to="/">Today</Link>, and keep
                coming back on a schedule until you know them.
                {nextInCourse && (
                  <> Next in {nextInCourse.course}: <Link to={`/lesson/${nextInCourse.id}`}>{nextInCourse.label}</Link>.</>
                )}
              </p>
            )}
          </div>
        </Motion.div>
      )}
      </AnimatePresence>

      {/* Progress badges */}
      <div className="quiz-progress-bar">
        {quiz.map((q, qi) => {
          const sel = answers[qi]
          const answered = sel !== undefined
          const correct = submitted && sel === q.answer
          const incorrect = submitted && answered && sel !== q.answer

          return (
            <button
              key={q.question}
              type="button"
              onClick={() => goToQuestion(qi)}
              className={`${progressBadgeClass(submitted, correct, incorrect, answered)} quiz-jump`}
              aria-label={`Go to question ${qi + 1}`}
            >
              Q{qi + 1}
            </button>
          )
        })}
      </div>

      {/* Questions */}
      <div className="quiz-questions-stack">
        {quiz.map((question, qi) => {
          const selected = answers[qi]
          const answered = selected !== undefined
          const isCorrect = submitted && selected === question.answer
          const isWrong = submitted && answered && selected !== question.answer

          const isRevealed = submitted && qi < revealed

          return (
            <Motion.section
              key={question.question}
              id={`quiz-q${qi}`}
              className={[
                'soft-panel quiz-question',
                answered && !submitted ? 'is-active' : '',
                isRevealed && isCorrect ? 'is-right' : '',
                isRevealed && isWrong ? 'is-off' : '',
              ].filter(Boolean).join(' ')}
              animate={isRevealed && isWrong ? { x: [0, -5, 5, -3, 0] } : { x: 0 }}
              transition={{ duration: 0.32 }}
            >
              <div className="quiz-question-header">
                <div className="quiz-question-badges">
                  <span className="badge">Question {qi + 1}</span>
                  <span className={statusBadgeClass(isRevealed, isCorrect, isWrong, answered)}>
                    {statusLabel(isRevealed, isCorrect, isWrong, answered)}
                  </span>
                </div>
                <p className="quiz-question-text">
                  {renderQuizText(question.question)}
                </p>
              </div>

              <div className="quiz-options-grid">
                {question.options.map((option, oi) => {
                  const isSelected = selected === option
                  const isCorrectOption = isRevealed && option === question.answer
                  const isWrongOption = isRevealed && isSelected && !isCorrectOption

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => pickAnswer(qi, option)}
                      disabled={submitted}
                      className={optionClassName({
                        isSelected,
                        isSubmitted: isRevealed,
                        isCorrectOption,
                        isWrongSelection: isWrongOption,
                      })}
                    >
                      <div className="quiz-option-inner">
                        <span className="quiz-option-badge">
                          {LETTER(oi)}
                        </span>
                        <div className="quiz-option-text">
                          <span className="quiz-option-label">
                            {renderQuizText(option)}
                          </span>
                          <span className="quiz-option-icon">
                            {isRevealed && isCorrectOption && <CheckCircle size={14} color="var(--success)" />}
                            {isRevealed && isWrongOption && <XCircle size={14} color="var(--danger)" />}
                            {!submitted && (
                              isSelected
                                ? <CheckCircle size={14} color="var(--accent)" />
                                : <Circle size={14} color="var(--text-muted)" />
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {isRevealed && (
                <Motion.div
                  className={`quiz-explanation${isCorrect ? ' is-correct' : ''}`}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  {!answered && (
                    <p>
                      You skipped this one. The correct answer was <strong>{renderQuizText(question.answer)}</strong>.
                    </p>
                  )}
                  {answered && !isCorrect && (
                    <p>Correct answer: <strong>{renderQuizText(question.answer)}</strong></p>
                  )}
                  {question.explanation && (
                    <p>{renderQuizText(question.explanation)}</p>
                  )}
                </Motion.div>
              )}
            </Motion.section>
          )
        })}
      </div>

      {/* Submit */}
      {!submitted && (
        <div className="quiz-submit-wrapper">
          {/* A live count rather than a static instruction: "two to go" is
              something a reader can act on, "answer all six" is not. */}
          <span className="quiz-submit-meter" aria-hidden="true">
            <span style={{ width: `${total ? (answeredCount / total) * 100 : 0}%` }} />
          </span>
          <button
            type="button"
            onClick={submit}
            disabled={!allAnswered}
            className={`quiz-submit${allAnswered ? ' is-ready' : ''}`}
          >
            {allAnswered
              ? `Submit ${total} answers`
              : `${total - answeredCount} left to answer`}
          </button>
        </div>
      )}
    </div>
  )
}
