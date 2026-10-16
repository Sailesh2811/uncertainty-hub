// The Daily Five: up to five due review questions from lessons the reader has
// already passed, one at a time, graded by the server.
//
// It is drawn in the lineup vocabulary and takes its colours from the surface
// it sits on (`--r-ink`, `--r-ground`), so the same panel works on Today's
// cobalt bill and on the white record page. Every state says what it is,
// including failure: a panel that quietly showed nothing would read as
// "nothing due" (lib/review.js swallows nothing for the same reason), so an
// error names itself and offers a retry.
//
// `gated` hides the questions until the host says `started`. Today uses that
// to bill the count as its headliner first and open the questions in place
// when the reader presses Start; the record page shows them at once.
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Check, RotateCw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MathContent } from './RichMathText'
import { normalizeQuantumText } from '../lib/quantumText.js'
import { answerReview, getDailyReview, whenDue } from '../lib/review.js'
import { setDueCount } from '../lib/reviewDue.js'
import { LESSON_TITLES } from '../lib/lessons.js'
import './DailyFive.css'

const LETTER = i => String.fromCharCode(65 + i)
const text = v => <MathContent>{normalizeQuantumText(v)}</MathContent>

function apiMessage(err) {
  return err?.response?.data?.detail || err?.message || 'The server did not answer.'
}

export default function DailyFive({ gated = false, started = true, onQueue, onFinished }) {
  const [queue, setQueue] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [result, setResult] = useState(null)
  const [right, setRight] = useState(0)
  // Credits paid when the day's queue clears (0017), from the server's reply.
  const [reward, setReward] = useState(null)

  useEffect(() => {
    let alive = true
    getDailyReview()
      .then(q => {
        if (!alive) return
        setQueue(q)
        setDueCount(q?.questions?.length ?? 0)
        onQueue?.(q)
      })
      .catch(err => {
        if (!alive) return
        setError(apiMessage(err))
        onQueue?.(null, err)
      })
    return () => { alive = false }
    // onQueue is read once per load on purpose; a new closure from the host
    // must not refetch the queue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  const retry = useCallback(() => {
    setError(null)
    setQueue(null)
    setAttempt(n => n + 1)
  }, [])

  if (error) {
    return (
      <div className="review-state is-error" role="alert">
        {/* The server's own sentence, which already names the failure;
            prefixing it made the panel say "did not load" twice. */}
        <p>{error}</p>
        <button type="button" className="review-btn" onClick={retry}>
          <RotateCw size={16} aria-hidden="true" /> Try again
        </button>
      </div>
    )
  }

  if (!queue) {
    return gated ? null : (
      <div className="review-state" aria-busy="true">
        <p>Loading today's review.</p>
      </div>
    )
  }

  const { questions, total, next_due_at, today } = queue
  const q = questions[i]
  const earned = reward ?? today?.rewarded ?? null

  if (total === 0) {
    return gated ? null : (
      <div className="review-state">
        <p>Pass a lesson's knowledge check and its questions start coming back here, on a schedule, so you still know them next month.</p>
      </div>
    )
  }

  if (!q) {
    // Gated, the host bills the finished state in its own headline.
    if (gated) return null
    const due = whenDue(next_due_at)
    return (
      <div className="review-state is-done">
        <p>
          {questions.length
            ? `Done for today: ${right} of ${questions.length} right.`
            : 'Nothing due today.'}
          {due ? ` The next question comes back ${due}.` : ''}
        </p>
        {earned ? <p className="review-reward">You earned {earned} credits today.</p> : null}
      </div>
    )
  }

  if (gated && !started) return null

  const pick = async option => {
    if (picked) return
    setPicked(option)
    try {
      const r = await answerReview(q.lesson_id, q.q_index, option)
      setResult(r)
      if (r.correct) setRight(n => n + 1)
      if (r.reward) setReward(r.reward)
      setDueCount(questions.length - (i + 1))
    } catch (err) {
      setError(apiMessage(err))
    }
  }

  const next = () => {
    const last = i + 1 >= questions.length
    setI(n => n + 1)
    setPicked(null)
    setResult(null)
    if (last) onFinished?.({ right, total: questions.length, next_due_at })
  }

  return (
    <div className="review" aria-live="polite">
      <div className="review-meta">
        <span className="review-count">
          {i + 1} <span aria-hidden="true">/</span><span className="sr-only"> of </span> {questions.length}
        </span>
        <Link to={`/lesson/${q.lesson_id}`} className="review-from">
          From {LESSON_TITLES[q.lesson_id] || q.lesson_id}
        </Link>
      </div>

      <div className="review-question">{text(q.question)}</div>

      <ol className="review-options">
        {q.options.map((option, oi) => {
          const isAnswer = result && option === result.answer
          const isWrongPick = result && option === picked && !result.correct
          const cls = ['review-option']
          if (isAnswer) cls.push('is-answer')
          else if (isWrongPick) cls.push('is-wrong')
          else if (option === picked) cls.push('is-picked')
          return (
            <li key={option}>
              <button
                type="button"
                className={cls.join(' ')}
                disabled={Boolean(picked)}
                onClick={() => pick(option)}
              >
                <span className="review-letter" aria-hidden="true">{LETTER(oi)}</span>
                <span className="review-option-text">{text(option)}</span>
                {isAnswer && <span className="review-mark"><Check size={18} aria-hidden="true" /> Answer</span>}
                {isWrongPick && <span className="review-mark"><X size={18} aria-hidden="true" /> Your pick</span>}
              </button>
            </li>
          )
        })}
      </ol>

      {result && (
        <div className="review-result">
          <p className="review-verdict">
            {result.correct
              ? `Right. Back ${whenDue(result.next_due_at)}.`
              : `Not quite. This one comes back ${whenDue(result.next_due_at)}.`}
          </p>
          {result.explanation && <div className="review-explain">{text(result.explanation)}</div>}
          {result.reward ? (
            <p className="review-reward">Today's review is clear: {result.reward} credits added to your balance.</p>
          ) : null}
          <button type="button" className="review-btn is-primary" onClick={next} autoFocus>
            {i + 1 < questions.length ? 'Next question' : 'Finish'} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
