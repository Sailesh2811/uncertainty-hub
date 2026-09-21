// Public, read-only view of a shared lab report: /notebook/shared/:slug
//
// No session required — that is the whole point of a share link, and the select
// policy in migration 011 is public for exactly this. The viewer is usually a
// classmate or a supervisor with no account here at all, so this page assumes
// nothing: no sign-in prompt, no chrome that implies they should have one.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2, FileQuestion } from 'lucide-react'
import ReportView from '../components/notebook/ReportView.jsx'
import { fetchShared } from '../lib/notebook/sharing.js'
import '../components/notebook/notebook.css'

export default function SharedNote() {
  const { slug } = useParams()
  // The slug is stored alongside the result so a stale one is recognised during
  // render rather than reset by the effect — an effect that synchronously set
  // "loading" back would cost an extra render pass on every navigation, and
  // briefly show the previous report under the new URL.
  const [state, setState] = useState({ loading: true, shared: null, slug })

  useEffect(() => {
    let cancelled = false
    fetchShared(slug).then((shared) => {
      if (!cancelled) setState({ loading: false, shared, slug })
    })
    return () => { cancelled = true }
  }, [slug])

  const current = state.slug === slug ? state : { loading: true, shared: null }

  if (current.loading) {
    return (
      <div className="nb-shared-page">
        <p className="nb-shared-status">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading report…
        </p>
      </div>
    )
  }

  // A revoked link and a mistyped one are indistinguishable here on purpose:
  // confirming that a slug *used* to exist would leak that a report was
  // published and then withdrawn.
  if (!current.shared) {
    return (
      <div className="nb-shared-page">
        <div className="nb-shared-missing">
          <FileQuestion size={30} aria-hidden="true" />
          <h1>This report isn’t available</h1>
          <p>The link may be mistyped, or the author may have revoked it.</p>
          <Link to="/" className="nb-shared-home">Go to Quantum Codebook</Link>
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
          <Link to="/">Quantum Codebook</Link>
          {current.shared.updatedAt && ` · ${new Date(current.shared.updatedAt).toLocaleDateString()}`}
        </span>
      </footer>
    </div>
  )
}
