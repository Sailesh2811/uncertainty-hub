// Public, read-only view of a shared lab report: /notebook/shared/:slug
//
// No session required — that is the whole point of a share link, and the select
// policy in migration 011 is public for exactly this. The viewer is usually a
// classmate or a supervisor with no account here at all, so this page assumes
// nothing: no sign-in prompt, no chrome that implies they should have one.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FileQuestion, RotateCw } from 'lucide-react'
import ReportView from '../components/notebook/ReportView.jsx'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { fetchShared } from '../lib/notebook/sharing.js'
import { PRODUCT_NAME } from '../lib/branding.js'
import '../components/notebook/notebook.css'

export default function SharedNote() {
  const { slug } = useParams()
  // The slug is stored alongside the result so a stale one is recognised during
  // render rather than reset by the effect — an effect that synchronously set
  // "loading" back would cost an extra render pass on every navigation, and
  // briefly show the previous report under the new URL. `attempt` is part of
  // the key for the same reason: a retry is a new load of the same slug.
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ loading: true, shared: null, slug, attempt: 0 })

  useEffect(() => {
    let cancelled = false
    fetchShared(slug).then((shared) => {
      if (!cancelled) setState({ loading: false, shared, slug, attempt })
    })
    return () => { cancelled = true }
  }, [slug, attempt])

  const current = state.slug === slug && state.attempt === attempt ? state : { loading: true, shared: null }

  if (current.loading) {
    return (
      <div className="nb-shared-page">
        <StatusMessage kind="loading">Loading the shared report…</StatusMessage>
      </div>
    )
  }

  // A revoked link and a mistyped one are indistinguishable here on purpose:
  // confirming that a slug *used* to exist would leak that a report was
  // published and then withdrawn. fetchShared (lib/notebook/sharing.js) also
  // returns null when the request itself failed, so this copy names that case
  // too and offers a retry, rather than telling someone on a dropped
  // connection that the report is gone.
  if (!current.shared) {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    return (
      <div className="nb-shared-page">
        <div className="nb-shared-missing" role="alert">
          <FileQuestion size={30} aria-hidden="true" />
          <h1>This report could not be opened</h1>
          <p>
            {offline
              ? 'You are offline. Reconnect and try again.'
              : 'The link may be mistyped, the author may have stopped sharing it, or the connection dropped while it loaded.'}
          </p>
          <p>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setAttempt((n) => n + 1)}>
              <RotateCw size={14} aria-hidden="true" /> Try again
            </button>
          </p>
          <Link to="/" className="nb-shared-home">Go to {PRODUCT_NAME}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="nb-shared-page">
      <ReportView report={current.shared.report} showHints={false} />
      <footer className="nb-shared-footer">
        <span>
          Shared from{' '}
          <Link to="/">{PRODUCT_NAME}</Link>
          {current.shared.updatedAt && ` · ${new Date(current.shared.updatedAt).toLocaleDateString()}`}
        </span>
      </footer>
    </div>
  )
}
