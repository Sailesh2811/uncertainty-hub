import { AlertCircle, RotateCw } from 'lucide-react'
import QubitLoader from './QubitLoader'

/**
 * Loading, empty and error states as one family. A page that failed to load
 * must say so and offer a retry; an empty panel that could mean either
 * "nothing here" or "the request failed" is the bug this exists to prevent.
 *
 *   <StatusMessage kind="loading">Loading your record.</StatusMessage>
 *   <StatusMessage kind="empty" title="No notes yet" action={<Link ...>New note</Link>}>
 *     Notes you write appear here.
 *   </StatusMessage>
 *   <StatusMessage kind="error" onRetry={reload}>{friendlyError(err)}</StatusMessage>
 */
export default function StatusMessage({ kind = 'empty', title, children, onRetry, action, className = '' }) {
  const isError = kind === 'error'
  const isLoading = kind === 'loading'
  return (
    <div
      className={`status-message is-${kind} ${className}`.trim()}
      role={isError ? 'alert' : isLoading ? 'status' : undefined}
      aria-busy={isLoading || undefined}
    >
      {isLoading && <QubitLoader size="sm" className="status-message-icon" />}
      {isError && <AlertCircle size={18} className="status-message-icon" aria-hidden="true" />}
      <p>
        {title && <strong className="status-message-title">{title}</strong>}
        {children}
      </p>
      {isError && onRetry && (
        <button type="button" className="btn-secondary btn-sm" onClick={onRetry}>
          <RotateCw size={14} aria-hidden="true" /> Try again
        </button>
      )}
      {action}
    </div>
  )
}
