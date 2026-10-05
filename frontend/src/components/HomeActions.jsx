import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import DailyFive from './DailyFive'
import { useResume } from '../lib/useResume.js'
import { whenDue } from '../lib/review.js'
import './HomeActions.css'

/**
 * The overview's one decision, shown at the top and again at the close:
 * a new visitor is told to start, a returning one is handed their place back.
 * While a signed-in reader's progress is still loading the button holds its
 * space rather than showing "Start" and then changing its mind.
 */
export default function HomeActions({ user, align = 'start' }) {
  const next = useResume(user?.id)

  if (next.kind === 'loading') {
    return (
      <div className={`home-actions home-actions--${align}`} aria-busy="true">
        <span className="home-btn is-loading" aria-label="Loading your place">Resume</span>
      </div>
    )
  }

  let primary
  let detail = null
  if (next.kind === 'start') {
    primary = { to: next.lesson.path, label: 'Start learning' }
    detail = `First lesson: ${next.lesson.label}. Free, no account needed.`
  } else if (next.kind === 'resume') {
    primary = { to: next.lesson.path, label: `Resume ${next.lesson.label}` }
    detail = [
      next.page && `Page ${next.page.number} of ${next.page.of}: ${next.page.title}`,
      next.course && `${next.course.title}, lesson ${next.course.number} of ${next.course.of}`,
    ].filter(Boolean).join(' · ')
  } else {
    primary = { to: '/projects', label: 'Build a project' }
    detail = 'You have completed every lesson. The projects reproduce published results.'
  }

  return (
    <div className={`home-actions home-actions--${align}`}>
      <div className="home-actions-row">
        <Link to={primary.to} className="home-btn">
          {primary.label} <ArrowRight size={18} aria-hidden="true" />
        </Link>
        <Link to="/learn" className="home-link">
          See all courses <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {detail && <p className="home-detail">{detail}</p>}
    </div>
  )
}

/**
 * Today's review, for a signed-in reader, under the hero's actions. It shows
 * nothing when nothing is due, and says so plainly when the queue fails to
 * load (DailyFive owns that state and its retry).
 */
export function HeroReview() {
  const [state, setState] = useState({ status: 'loading', due: 0 })
  const [open, setOpen] = useState(false)

  const onQueue = (queue, err) =>
    setState(err ? { status: 'error', due: 0 } : { status: 'ready', due: queue?.questions?.length ?? 0 })
  const onFinished = (summary) => {
    setState((s) => ({ ...s, finished: summary }))
    setOpen(false)
  }

  const minutes = Math.max(1, Math.round((state.due * 25) / 60))
  const due = state.finished && whenDue(state.finished.next_due_at)

  return (
    <div className="home-review" id="review">
      {state.status === 'ready' && state.due > 0 && !state.finished && !open && (
        <p className="home-review-line">
          <span>
            <b>{state.due} review {state.due === 1 ? 'question' : 'questions'} due</b>, about {minutes} min.
          </span>
          <button type="button" className="home-link home-link--button" onClick={() => setOpen(true)}>
            Start review <ArrowRight size={14} aria-hidden="true" />
          </button>
        </p>
      )}
      {state.finished && (
        <p className="home-review-line">
          <span>
            <b><s>Today's review</s></b> {state.finished.right} of {state.finished.total} right
            {due ? `. Next question ${due}` : ''}.
          </span>
        </p>
      )}
      <div className="home-review-panel">
        <DailyFive gated started={open} onQueue={onQueue} onFinished={onFinished} />
      </div>
    </div>
  )
}
