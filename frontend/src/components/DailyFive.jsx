// The Daily Five: up to five due review questions from lessons the reader has
// already passed, one at a time, graded by the server. Reuses the quiz option
// styles so a review question looks like the question it was.
import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle, RefreshCw, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MathContent } from './RichMathText'
import { normalizeQuantumText } from '../lib/quantumText.js'
import { answerReview, getDailyReview } from '../lib/review.js'
import { LESSON_TITLES } from '../lib/lessons.js'

const LETTER = i => String.fromCharCode(65 + i)
const text = v => <MathContent>{normalizeQuantumText(v)}</MathContent>

function whenDue(iso) {
  if (!iso) return null
  const days = Math.max(1, Math.ceil((new Date(iso) - Date.now()) / 86400000))
  return days === 1 ? 'tomorrow' : `in ${days} days`
}

export default function DailyFive() {
  const [queue, setQueue] = useState(null)
  const [error, setError] = useState(null)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [result, setResult] = useState(null)
  const [right, setRight] = useState(0)

  useEffect(() => {
    let alive = true
    getDailyReview()
      .then(q => { if (alive) setQueue(q) })
      .catch(err => { if (alive) setError(err?.response?.data?.detail || err.message) })
    return () => { alive = false }
  }, [])

  if (error) {
    return <p className="daily-five-note">Could not load today's review: {error}</p>
  }
  if (!queue) return <p className="daily-five-note">Loading today's review…</p>

  const { questions, total, next_due_at } = queue
  const q = questions[i]

  if (total === 0) {
    return (
      <p className="daily-five-note">
        Pass a lesson's knowledge check and its questions start coming back here on a schedule.
      </p>
    )
  }

  if (!q) {
    const due = whenDue(next_due_at)
    return (
      <p className="daily-five-note">
        {questions.length
          ? <><CheckCircle size={15} /> Done for today: {right} of {questions.length} right. </>
          : <><CheckCircle size={15} /> Nothing due today. </>}
        {due ? `Next question ${due}.` : ''}
      </p>
    )
  }

  const pick = async option => {
    if (picked) return
    setPicked(option)
    try {
      const r = await answerReview(q.lesson_id, q.q_index, option)
      setResult(r)
      if (r.correct) setRight(n => n + 1)
    } catch (err) {
      setError(err?.response?.data?.detail || err.message)
    }
  }

  const next = () => { setI(n => n + 1); setPicked(null); setResult(null) }

  return (
    <div className="daily-five">
      <div className="quiz-question-header">
        <div className="quiz-question-badges">
          <span className="badge">{i + 1} of {questions.length}</span>
          <Link to={`/lesson/${q.lesson_id}`} className="badge badge--accent daily-five-lesson">
            {LESSON_TITLES[q.lesson_id] || q.lesson_id}
          </Link>
        </div>
        <p className="quiz-question-text">{text(q.question)}</p>
      </div>

      <div className="quiz-options-grid">
        {q.options.map((option, oi) => {
          const cls = ['quiz-option']
          if (result && option === result.answer) cls.push('is-correct')
          else if (result && option === picked) cls.push('is-wrong')
          else if (option === picked) cls.push('is-selected')
          return (
            <button key={option} type="button" className={cls.join(' ')} disabled={Boolean(picked)} onClick={() => pick(option)}>
              <div className="quiz-option-inner">
                <span className="quiz-option-badge">{LETTER(oi)}</span>
                <span className="quiz-option-label">{text(option)}</span>
              </div>
            </button>
          )
        })}
      </div>

      {result && (
        <div className={`quiz-explanation ${result.correct ? 'is-correct' : ''}`}>
          <p>
            {result.correct
              ? <><CheckCircle size={14} /> Right. Back {whenDue(result.next_due_at)}.</>
              : <><XCircle size={14} /> Not quite. This one comes back {whenDue(result.next_due_at)}.</>}
          </p>
          {result.explanation && <p>{text(result.explanation)}</p>}
          <button type="button" className="record-resume-go daily-five-next" onClick={next}>
            {i + 1 < questions.length ? <>Next <ArrowRight size={15} /></> : <>Finish <RefreshCw size={15} /></>}
          </button>
        </div>
      )}
    </div>
  )
}
