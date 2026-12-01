import { Link } from 'react-router-dom'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { timeAgo } from '../../lib/admin.js'
import QubitLoader from '../ui/QubitLoader'

/**
 * The pieces every admin screen is built from.
 *
 * One file, the way components/chapters/Chapter.jsx holds that format's
 * primitives: these are layout and state, they know nothing about users or
 * lessons, and splitting five twenty-line components across five files would
 * mean five imports at the top of every screen to say "this is a table".
 *
 * Components only. The fetch hook the screens pair these with lives in
 * lib/useAdminResource.js, because a module that exports both components and
 * plain functions cannot be hot-reloaded on its own.
 */

// ── loading, failure, emptiness ────────────────────────────────────────────

/** The spinner every screen shows while its first fetch is in flight. */
export function AdminLoading({ label = 'Loading' }) {
  return (
    <div className="admin-state" role="status" aria-busy="true">
      <QubitLoader size="sm" />
      <span>{label}…</span>
    </div>
  )
}

/** A failed fetch, with the API's own sentence and a way to try again. */
export function AdminError({ message, onRetry }) {
  return (
    <div className="admin-state admin-state--error" role="alert">
      <AlertTriangle size={20} aria-hidden="true" />
      <span>{message}</span>
      {onRetry && (
        <button className="admin-button admin-button--quiet" onClick={onRetry}>
          <RotateCw size={14} aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  )
}

/**
 * Nothing to show, said in a sentence that distinguishes "no data yet" from
 * "your filter excluded everything". The caller supplies which, because only
 * it knows whether a filter is applied.
 */
export function AdminEmpty({ children }) {
  return <div className="admin-state admin-state--empty">{children}</div>
}

// ── numbers ────────────────────────────────────────────────────────────────

/**
 * One headline number.
 *
 * `hint` is where the definition goes, and it is not decoration: "active
 * users" is meaningless until it says over what window and from which source,
 * and an operator who has to guess will guess wrong in the direction that
 * flatters the platform.
 */
export function StatTile({ label, value, hint, tone = 'neutral', to, toLabel }) {
  return (
    <div className={`admin-stat admin-stat--${tone}`}>
      <p className="admin-stat-label">{label}</p>
      <p className="admin-stat-value">{value}</p>
      {hint && <p className="admin-stat-hint">{hint}</p>}
      {to && <Link className="admin-link admin-stat-link" to={to}>{toLabel || 'See the list'}</Link>}
    </div>
  )
}

/**
 * A relative time ("3 days ago") that keeps the absolute one: as the
 * machine-readable dateTime and as a tooltip, so an operator can tell which
 * Tuesday "3 days ago" was.
 */
export function TimeAgo({ iso, fallback = '·' }) {
  if (!iso) return fallback
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return fallback
  return <time dateTime={date.toISOString()} title={date.toLocaleString()}>{timeAgo(iso)}</time>
}

/** A row of stat tiles that wraps rather than scrolling. */
export function StatRow({ children }) {
  return <div className="admin-stat-row">{children}</div>
}

/**
 * A proportion drawn as a bar.
 *
 * A null value renders an empty track and no fill, matching `rate()` in
 * lib/admin.js: nothing to divide is not the same as zero, and a bar pinned
 * at the left would say the second thing.
 */
export function RateBar({ value, label }) {
  const known = value !== null && value !== undefined && Number.isFinite(value)
  return (
    // Decoration: the percentage is always printed beside it.
    <span className="admin-ratebar" title={label} aria-hidden="true">
      <span className="admin-ratebar-track">
        {known && (
          <span
            className="admin-ratebar-fill"
            style={{ width: `${Math.round(value * 100)}%` }}
          />
        )}
      </span>
    </span>
  )
}

// ── surfaces ───────────────────────────────────────────────────────────────

/** A titled panel. `aside` is for a count, a filter, or a link out. */
export function AdminCard({ title, aside, children, className = '' }) {
  return (
    <section className={`admin-card ${className}`.trim()}>
      {(title || aside) && (
        <header className="admin-card-head">
          {title && <h2 className="admin-card-title">{title}</h2>}
          {aside && <div className="admin-card-aside">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

/**
 * A table in its own horizontal scroller.
 *
 * The scroller is on the wrapper and never on the page: a table with eight
 * numeric columns will not fit a phone, and the alternative to scrolling it is
 * the whole layout scrolling sideways, which moves the rail off screen.
 */
export function AdminTable({ head, children, className = '', caption }) {
  return (
    <div className="admin-table-wrap">
      <table className={`admin-table ${className}`.trim()}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

/** A small status word: a role, a suspension, a project state. */
export function Pill({ tone = 'neutral', children }) {
  return <span className={`admin-pill admin-pill--${tone}`}>{children}</span>
}
