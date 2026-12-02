import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useResume } from '../lib/useResume.js'
import './HomeActions.css'

/**
 * The overview's one decision, shown at the top and again at the close:
 * a new visitor is told to start, a returning one is handed their place back.
 * While a signed-in reader's progress is still loading the button holds its
 * space rather than showing "Start" and then changing its mind.
 *
 * A lesson the plan does not open is never billed as "Resume" (useResume
 * skips it). Once everything open is done, the button names the unlock and
 * the secondary link goes to the prices. It still leads to the lesson,
 * because the lesson page is where the unlock card with the real price lives
 * (Paywall.jsx).
 */
export default function HomeActions({ user, align = 'start' }) {
  const next = useResume(user)

  if (next.kind === 'loading') {
    return (
      <div className={`home-actions home-actions--${align}`} role="status" aria-busy="true">
        <span className="home-btn is-loading" aria-hidden="true">Resume</span>
        <span className="sr-only">Loading your place in the course.</span>
      </div>
    )
  }

  let primary
  let detail = null
  // Signed out, /learn is behind the sign-in wall; the prices are not.
  let secondary = user
    ? { to: '/learn', label: 'See all courses' }
    : { to: '/pricing', label: 'See what is free' }
  if (next.kind === 'locked') {
    const courseTitle = next.course?.title
    primary = { to: next.lesson.path, label: `Unlock ${next.lesson.label}` }
    detail = courseTitle
      ? `You have finished every lesson your plan opens. The next one is in ${courseTitle}, which opens with Pro or a one-time course unlock.`
      : 'You have finished every lesson your plan opens. The next one opens with Pro or a one-time course unlock.'
    secondary = { to: '/pricing', label: 'See plans' }
  } else if (next.kind === 'start') {
    primary = { to: next.lesson.path, label: 'Start learning' }
    detail = user
      ? `First lesson: ${next.lesson.label}. Free on every plan.`
      : `First lesson: ${next.lesson.label}. Free with an account.`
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
        <Link to={secondary.to} className="redirect-link">
          {secondary.label} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {detail && <p className="home-detail">{detail}</p>}
    </div>
  )
}
