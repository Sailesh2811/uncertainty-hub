import { CheckCircle, Loader2, RotateCcw, Trophy, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import QuizProgress from './QuizProgress.jsx'
import {
  normalizeQuantumText,
} from '../lib/quantumText.js'
import { PASS_MARK, submitQuizDB } from '../lib/progress.js'
import { Link } from 'react-router-dom'
import { courseFor } from '../lib/courses.js'
import { LESSON_TITLES, findLessonContext } from '../lib/lessons.js'
import { loadDueCount } from '../lib/reviewDue.js'
import { openReview } from '../lib/reviewDialog.js'
import { MathContent } from './RichMathText'

/**
 * The knowledge check at the foot of a quiz-track lesson.
 *
 * Each question is a native radio group, so a keyboard reader moves between
 * options with the arrow keys and a screen reader announces "radio button,
 * 2 of 4, checked". Nothing is scored until Submit, and nothing is scored
 * here at all: the lesson arrives without its answers, the chosen options go
 * to the server, and it grades them, owns the pass mark, writes the
 * completion and only then returns each answer and explanation. If that
 * request fails there is nothing to grade with, so the reader is offered the
 * same answers again rather than a score.
 *
 * The result is announced through one live region that exists from the first
 * render (a region inserted already holding its text is often not read), and
 * each question then says, in words as well as colour, which option was the
 * learner's, which was correct, and why.
 */

const LETTER = (i) => String.fromCharCode(65 + i)

function renderQuizText(value) {
  const normalized = normalizeQuantumText(value)
  return <MathContent>{normalized}</MathContent>
}

export default function QuizSection({ quiz, lessonId }) {
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  // What the server said about this attempt. null means it has not answered;
  // `graded: false` means it could not be asked.
  const [outcome, setOutcome] = useState(null)
  const [saving, setSaving] = useState(false)
  const stackRef = useRef(null)
  const bannerRef = useRef(null)
  // The attempt number keys the radio names, so a retry starts a fresh group.
  const [attempt, setAttempt] = useState(0)

  // After submit, move focus to the result so a keyboard reader lands on it
  // rather than on the now-removed Submit button.
  useEffect(() => {
    if (submitted) bannerRef.current?.focus({ preventScroll: false })
  }, [submitted])

  if (!quiz?.length) return (
    <p className="quiz-empty">This lesson has no knowledge check.</p>
  )

  const total = quiz.length
  const passPercent = Math.round(PASS_MARK * 100)
  const needed = Math.ceil(PASS_MARK * total - 1e-9)
  // Where the course goes after this lesson, for the pass banner.
  const course = courseFor(lessonId)
  const nextId = course ? course.lessons[course.lessons.indexOf(lessonId) + 1] : null
  const nextCtx = nextId ? findLessonContext(nextId) : null
  const nextInCourse = nextId
    ? {
        id: nextId,
        label: LESSON_TITLES[nextId],
        course: course.title,
        href: `/lesson/${nextId}${nextCtx?.track?.suffix || ''}`,
      }
    : null
  const answeredCount = Object.keys(answers).length
  const allAnswered = answeredCount === total
  const graded = Boolean(outcome?.graded)
  const score = graded ? outcome.score : null
  const perfect = graded && score === total
  // The request failed: nothing was graded and nothing was recorded.
  const saveFailed = Boolean(outcome && !graded)
  const resultTone = outcome?.passed
    ? 'quiz-result-banner--success'
    : 'quiz-result-banner--warning'

  function pickAnswer(qi, option) {
    if (submitted) return
    setAnswers(prev => ({ ...prev, [qi]: option }))
  }

  function send() {
    setOutcome(null)
    setSaving(true)
    const chosen = quiz.map((_q, i) => answers[i] ?? null)
    submitQuizDB(lessonId, chosen).then((result) => {
      setSaving(false)
      setOutcome(result)
      // A pass seeds new review questions; the header's count is now stale.
      if (result.passed && result.graded) loadDueCount({ force: true })
    })
  }

  function submit() {
    setSubmitted(true)
    send()
  }

  function reset() {
    setAnswers({})
    setSubmitted(false)
    setOutcome(null)
    setAttempt((n) => n + 1)
    // Back to the first question, ready to answer again.
    requestAnimationFrame(() => {
      stackRef.current?.querySelector('input[type="radio"]')?.focus({ preventScroll: false })
    })
  }

  // The sentence the live region reads. Kept in one place so the visual
  // banner and the announcement cannot disagree.
  let resultLine = ''
  if (submitted) {
    const head = `${score} of ${total} correct${perfect ? ', a perfect score' : ''}.`
    if (outcome === null) resultLine = 'Checking your answers.'
    else if (saveFailed) {
      resultLine = `We could not check your answers${outcome.error ? `: ${outcome.error}` : ''}. Nothing was recorded. Send them again.`
    } else if (outcome.passed) {
      resultLine = `${head} Passed. This lesson is now marked complete.`
    } else {
      resultLine = `${head} You need ${needed} of ${total} (${passPercent}%) to complete this lesson. Read the explanations below, then retry.`
    }
  }

  return (
    <div ref={stackRef} className="quiz">
      {/* Always mounted, so the result is announced when its text arrives. */}
      <p className="sr-only" role="status" aria-live="polite">{resultLine}</p>

      <div className="quiz-header">
        <p className="quiz-header-note">
          {submitted
            ? 'Each answer is explained below. The wrong ones are the most useful to read.'
            : `Pass mark: ${needed} of ${total} correct. Nothing is scored until you submit.`}
        </p>

        <div className="quiz-header-actions">
          <QuizProgress
            total={total}
            answered={answeredCount}
            submitted={submitted}
            score={score ?? 0}
            passed={Boolean(outcome?.passed)}
          />
        </div>
      </div>

      {submitted && (
        <div
          ref={bannerRef}
          tabIndex={-1}
          className={`quiz-result-banner ${resultTone}`}
        >
          {outcome === null
            ? <Loader2 size={18} className="spin" aria-hidden="true" />
            : outcome.passed
              ? <Trophy size={18} color="var(--success)" aria-hidden="true" />
              : <XCircle size={18} color="var(--warning)" aria-hidden="true" />
          }
          <div className="quiz-result-body">
            <p className="quiz-result-title">
              {graded
                ? <>{score} of {total} correct{perfect ? ', perfect score' : ''}</>
                : outcome === null ? 'Checking your answers' : 'Not checked yet'}
            </p>
            <p className="quiz-result-subtitle">
              {outcome === null
                ? 'Your answers are being graded.'
                : saveFailed
                  ? `We could not check your answers${outcome.error ? `: ${outcome.error}` : ''}. Nothing was recorded. Check your connection and send them again.`
                  : outcome.passed
                    ? 'Passed. This lesson is now marked complete.'
                    : `You need ${needed} of ${total} (${passPercent}%) to complete this lesson. Read the explanations below, then try again.`}
            </p>
            {outcome?.passed && graded && (
              <p className="quiz-result-next">
                Its questions now join your{' '}
                <button type="button" className="quiz-inline-link" onClick={openReview}>daily review</button>,
                and come back on a schedule until you know them.
                {nextInCourse && (
                  <> Next in {nextInCourse.course}: <Link to={nextInCourse.href}>{nextInCourse.label}</Link>.</>
                )}
              </p>
            )}
            <div className="quiz-result-actions">
              {saveFailed && (
                <button type="button" className="btn-primary btn-sm" onClick={send} disabled={saving}>
                  {saving ? 'Sending' : 'Send my answers again'}
                </button>
              )}
              {outcome !== null && (
                <button
                  type="button"
                  onClick={reset}
                  className={outcome.passed || saveFailed ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  {outcome.passed ? 'Take it again' : 'Try again'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ol className="quiz-questions-stack">
        {quiz.map((question, qi) => {
          const selected = answers[qi]
          const answered = selected !== undefined
          // The server's grading of this question; absent until it answers.
          const result = graded ? outcome.results[qi] : null
          const reveal = Boolean(result)
          const isCorrect = reveal && result.correct
          const isWrong = reveal && answered && !result.correct
          const qid = `quiz-q${qi}`
          const verdict = !reveal ? null : isCorrect ? 'Correct' : answered ? 'Not correct' : 'Not answered'

          return (
            <li
              key={question.question}
              id={qid}
              className={[
                'soft-panel quiz-question',
                answered && !submitted ? 'is-active' : '',
                isCorrect ? 'is-right' : '',
                reveal && !isCorrect ? 'is-off' : '',
              ].filter(Boolean).join(' ')}
            >
              <div className="quiz-question-header">
                <p className="quiz-question-num">
                  Question {qi + 1} of {total}
                  {verdict && (
                    <span className={`quiz-verdict ${isCorrect ? 'is-right' : 'is-off'}`}>
                      {isCorrect
                        ? <CheckCircle size={14} aria-hidden="true" />
                        : <XCircle size={14} aria-hidden="true" />}
                      {verdict}
                    </span>
                  )}
                </p>
                <p className="quiz-question-text" id={`${qid}-text`}>
                  {renderQuizText(question.question)}
                </p>
              </div>

              <div className="quiz-options-grid" role="radiogroup" aria-labelledby={`${qid}-text`}>
                {question.options.map((option, oi) => {
                  const isSelected = selected === option
                  const isAnswer = reveal && option === result.answer
                  const isWrongPick = submitted && isSelected && !isAnswer
                  const cls = [
                    'quiz-option',
                    !submitted && isSelected ? 'is-selected' : '',
                    isAnswer ? 'is-correct' : '',
                    isWrongPick ? 'is-wrong' : '',
                    submitted && isSelected ? 'is-picked' : '',
                  ].filter(Boolean).join(' ')

                  return (
                    <label key={option} className={cls}>
                      <input
                        type="radio"
                        className="sr-only"
                        name={`quiz-${lessonId || 'x'}-${attempt}-${qi}`}
                        value={option}
                        // An option that is only notation ("|1⟩", "O(N²)")
                        // renders as KaTeX, which gives the radio no name.
                        // The option's own text, with the TeX markers
                        // removed, names it.
                        aria-label={String(option).replace(/\$/g, '').replace(/\\(?:text|mathrm)\{([^}]*)\}/g, '$1').replace(/\\/g, '').trim()}
                        checked={isSelected}
                        disabled={submitted}
                        onChange={() => pickAnswer(qi, option)}
                      />
                      <span className="quiz-option-inner">
                        <span className="quiz-option-badge" aria-hidden="true">
                          {LETTER(oi)}
                        </span>
                        <span className="quiz-option-text">
                          <span className="quiz-option-label">
                            {renderQuizText(option)}
                          </span>
                          {reveal && (isAnswer || isSelected) && (
                            <span className="quiz-option-tag">
                              {isAnswer && isSelected
                                ? 'Your answer, correct'
                                : isAnswer
                                  ? 'Correct answer'
                                  : 'Your answer'}
                            </span>
                          )}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>

              {reveal && (
                <div className={`quiz-explanation${isCorrect ? ' is-correct' : ''}`}>
                  {!answered && (
                    <p>
                      Not answered. The correct answer is <strong>{renderQuizText(result.answer)}</strong>.
                    </p>
                  )}
                  {isWrong && (
                    <p>
                      You chose <strong>{renderQuizText(selected)}</strong>. The correct answer
                      is <strong>{renderQuizText(result.answer)}</strong>.
                    </p>
                  )}
                  {result.explanation && (
                    <p>
                      <span className="sr-only">Why: </span>
                      {renderQuizText(result.explanation)}
                    </p>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {!submitted && (
        <div className="quiz-submit-wrapper">
          {/* How close the reader is to being able to submit. */}
          <span className="quiz-submit-meter" aria-hidden="true">
            <span style={{ transform: `scaleX(${total ? answeredCount / total : 0})` }} />
          </span>
          <button
            type="button"
            onClick={submit}
            disabled={!allAnswered}
            className="btn-primary quiz-submit"
            aria-describedby="quiz-submit-hint"
          >
            Submit {total} answers
          </button>
          <p id="quiz-submit-hint" className="quiz-submit-hint">
            {allAnswered
              ? 'All answered. Submit to see your score and the explanations.'
              : `${total - answeredCount} of ${total} still to answer.`}
          </p>
        </div>
      )}
    </div>
  )
}
