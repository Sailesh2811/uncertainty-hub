import { Link, useLocation } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useSessionUser } from '../lib/useSessionUser.js'
import './NotFound.css'

/**
 * The 404 page: say what happened, name the address that missed, and offer
 * the places a reader most likely meant.
 *
 * It used to run a full-screen canvas of falling glyphs on a
 * requestAnimationFrame loop for as long as the page was open, half of them
 * in the error colour. Nothing loops on a reading surface, and the loop gave
 * a reader who had already lost their way something else to look at instead
 * of the way back.
 */
export default function NotFound() {
  const { pathname } = useLocation()
  const user = useSessionUser()

  // Signed out, most of the site is behind the sign-in wall, so the useful
  // next steps are the ones a visitor can open.
  const links = user
    ? [
        { to: '/learn', label: 'Courses and lessons', note: 'Pick up the next lesson' },
        { to: '/projects', label: 'Projects', note: 'Guided builds, beginner to research' },
        { to: '/tools', label: 'Tools', note: 'Sandbox, compiler and notebook' },
        { to: '/dashboard', label: 'Dashboard', note: 'Progress and review' },
      ]
    : [
        { to: '/pricing', label: 'What is free', note: 'Plans and what each one opens' },
        { to: '/login', label: 'Sign in', note: 'Or create a free account' },
      ]

  return (
    <div className="not-found">
      <div className="not-found-sheet">
        <p className="not-found-code" aria-hidden="true">404</p>
        <h1 className="not-found-title">This page collapsed into nothing</h1>
        <p className="not-found-copy">
          There is no page at <code className="not-found-path">{pathname}</code>. It may have
          moved, or the link may be mistyped. You measured, and this is the outcome.
        </p>

        <Link to="/" className="btn-primary btn-lg not-found-home">
          Go to the home page <ArrowRight size={16} aria-hidden="true" />
        </Link>

        <h2 className="not-found-subhead">Or go straight to</h2>
        <ul className="not-found-links">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} className="redirect-chip redirect-chip--sm not-found-link">{l.label} <ArrowRight size={14} aria-hidden="true" /></Link>
              <span className="not-found-note">{l.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
