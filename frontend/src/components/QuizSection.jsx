import { CheckCircle, Circle, Loader2, RotateCcw, Trophy, XCircle } from 'lucide-react'
import { useState } from 'react'
import {
  normalizeQuantumText,
} from '../lib/quantumText.js'
import { PASS_MARK, markCompletedLocal, submitQuizDB } from '../lib/progress.js'
import { getUser } from '../lib/auth.js'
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
  // What the server said about this attempt. The pass mark lives there, so the
  // banner must not decide for itself whether the lesson is complete — null
  // means the answer has not come back yet.
  const [outcome, setOutcome] = useState(null)

  if (!quiz?.length) return (
    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '8px 0' }}>
      No quiz available for this lesson.
    </p>
  )

  const total = quiz.length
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
    setOutcome(null)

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
    submitQuizDB(lessonId, correct, total).then(setOutcome)
  }

  function reset() {
    setAnswers({})
    setSubmitted(false)
    setScore(null)
    setOutcome(null)
  }

  return (
    <div>
      {/* Header with score/progress */}
      <div className="quiz-header">
        <div>
          <p className="section-intro-label quiz-label-muted">Review</p>
          <h3 className="section-intro-title">Answer the quiz</h3>
          <p className="section-intro-subtitle">
            Confirm your understanding with these interactive questions.
          </p>
        </div>

        <div className="quiz-header-actions">
          <span className="soft-badge">
            {submitted ? `${score}/${total} correct` : `${answeredCount}/${total} answered`}
          </span>
          {submitted && (
            <button type="button" onClick={reset} className="quiz-retry">
              <RotateCcw size={13} />
              Retry quiz
            </button>
          )}
        </div>
      </div>

      {/* Result banner */}
      {submitted && (
        <div className={`quiz-result-banner ${resultTone}`}>
          {outcome === null
            ? <Loader2 size={18} className="spin" />
            : outcome.passed
              ? <Trophy size={18} color="var(--success)" />
              : <XCircle size={18} color="var(--warning)" />
          }
          <div>
            <p className="quiz-result-title">
              {score}/{total} correct{perfect ? ' — perfect score' : ''}
            </p>
            <p className="quiz-result-subtitle">
              {outcome === null
                ? 'Saving your result…'
                : outcome.passed
                  ? outcome.offline
                    ? 'Passed — recorded on this device. Sign in to keep it across devices.'
                    : 'Passed. This lesson is now marked complete.'
                  : `You need ${passPercent}% to complete this lesson. Review the explanations below, then retry.`}
            </p>
          </div>
        </div>
      )}

      {/* Progress badges */}
      <div className="quiz-progress-bar">
        {quiz.map((q, qi) => {
          const sel = answers[qi]
          const answered = sel !== undefined
          const correct = submitted && sel === q.answer
          const incorrect = submitted && answered && sel !== q.answer

          return (
            <span key={q.question} className={progressBadgeClass(submitted, correct, incorrect, answered)}>
              Q{qi + 1}
            </span>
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

          return (
            <section
              key={question.question}
              className={`soft-panel quiz-question${answered && !submitted ? ' is-active' : ''}`}
            >
              <div className="quiz-question-header">
                <div className="quiz-question-badges">
                  <span className="badge">Question {qi + 1}</span>
                  <span className={statusBadgeClass(submitted, isCorrect, isWrong, answered)}>
                    {statusLabel(submitted, isCorrect, isWrong, answered)}
                  </span>
                </div>
                <p className="quiz-question-text">
                  {renderQuizText(question.question)}
                </p>
              </div>

              <div className="quiz-options-grid">
                {question.options.map((option, oi) => {
                  const isSelected = selected === option
                  const isCorrectOption = submitted && option === question.answer
                  const isWrongOption = submitted && isSelected && !isCorrectOption

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => pickAnswer(qi, option)}
                      disabled={submitted}
                      className={optionClassName({
                        isSelected,
                        isSubmitted: submitted,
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
                            {submitted && isCorrectOption && <CheckCircle size={14} color="var(--success)" />}
                            {submitted && isWrongOption && <XCircle size={14} color="var(--danger)" />}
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

              {submitted && (
                <div className={`quiz-explanation${isCorrect ? ' is-correct' : ''}`}>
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
                </div>
              )}
            </section>
          )
        })}
      </div>

      {/* Submit */}
      {!submitted && (
        <div className="quiz-submit-wrapper">
          <button
            type="button"
            onClick={submit}
            disabled={!allAnswered}
            className={`quiz-submit${allAnswered ? ' is-ready' : ''}`}
          >
            {allAnswered ? 'Submit answers' : `Answer all ${total} questions to submit`}
          </button>
        </div>
      )}
    </div>
  )
}
