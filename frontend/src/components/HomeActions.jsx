import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useResume } from '../lib/useResume.js'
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
