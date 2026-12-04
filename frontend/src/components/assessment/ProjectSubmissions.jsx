import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileUp, Loader2, Trash2 } from 'lucide-react'
import StatusMessage from '../ui/StatusMessage.jsx'
import {
  ACCEPT_ATTR, ACCEPT_LABEL, checkSubmission, formatBytes, listSubmissions, submissionLink,
  uploadSubmission, withdrawSubmission,
} from '../../lib/assessment/projectUploads.js'
import { useSessionUser } from '../../lib/useSessionUser.js'
import './ProjectSubmissions.css'

/**
 * The project submissions section of /assessment (0023): hand in a project
 * file, see what you have handed in, download it again or withdraw it.
 *
 * Takes no props, by contract: Assessment.jsx (the proctoring branch, 0024)
 * lazy-loads this file by path and renders it bare, so it reads the session
 * itself. Its stylesheet is its own for the same reason.
 *
 * A failed list is shown, not hidden: "you have handed nothing in" and "we
 * could not ask" must not look the same to someone checking a deadline.
 */
export default function ProjectSubmissions() {
  const signedIn = Boolean(useSessionUser()?.id)
  const formId = useId()
  const fileRef = useRef(null)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState(null)
  const [done, setDone] = useState(null)
  const [list, setList] = useState({ rows: [], loading: true, error: null })
  const [rowError, setRowError] = useState(null)
  const [listDone, setListDone] = useState(null)
  const [confirming, setConfirming] = useState(null)
  const [attempt, setAttempt] = useState(0)
  // Each confirm step removes the button that has focus, so say where focus
  // goes next or it falls to <body> and a keyboard reader loses their place.
  const listRef = useRef(null)
  const [focusNext, setFocusNext] = useState(null)
  useEffect(() => {
    if (focusNext) listRef.current?.querySelector(focusNext.selector)?.focus()
  }, [focusNext])
  const focusOn = selector => setFocusNext({ selector })

  useEffect(() => {
    if (!signedIn) return undefined
    let alive = true
     
    setList(s => ({ ...s, loading: true, error: null }))
    listSubmissions()
      .then(rows => { if (alive) setList({ rows, loading: false, error: null }) })
      .catch(err => { if (alive) setList({ rows: [], loading: false, error: err.message }) })
    return () => { alive = false }
  }, [signedIn, attempt])
  const retry = useCallback(() => setAttempt(n => n + 1), [])

  async function onSubmit(event) {
    event.preventDefault()
    setDone(null)
    const problem = checkSubmission({ file, title })
    if (problem) { setFormError(problem); return }
    setBusy(true)
    setFormError(null)
    try {
      const row = await uploadSubmission({ file, title, note })
      setList(s => ({ ...s, rows: [row, ...s.rows] }))
      setDone(`"${row.title}" is handed in.`)
      setTitle('')
      setNote('')
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function download(row) {
    setRowError(null)
    try {
      window.location.assign(await submissionLink(row))
    } catch (err) {
      setRowError(err.message)
    }
  }

  async function withdraw(row) {
    setRowError(null)
    setListDone(null)
    setConfirming(null)
    try {
      await withdrawSubmission(row)
      setList(s => ({ ...s, rows: s.rows.filter(r => r.id !== row.id) }))
      // The upload message may name this very submission as handed in.
      setDone(null)
      setListDone(`"${row.title}" is withdrawn.`)
      focusOn('[data-focus="list-head"]')
    } catch (err) {
      setRowError(err.message)
      focusOn(`[data-focus="withdraw-${row.id}"]`)
    }
  }

  function askWithdraw(row) {
    setListDone(null)
    setConfirming(row.id)
    focusOn(`[data-focus="keep-${row.id}"]`)
  }

  function keep(row) {
    setConfirming(null)
    focusOn(`[data-focus="withdraw-${row.id}"]`)
  }

  if (!signedIn) {
    return (
      <StatusMessage
        kind="empty"
        title="Sign in to hand in a project."
        action={<Link to="/login?next=%2Fassessment%3Fmode%3Dprojects" className="btn-secondary btn-sm">Sign in</Link>}
      >
        {' '}Uploads are kept against your account, so your reviewer knows whose work it is.
      </StatusMessage>
    )
  }

  return (
    <div className="asmt-upload">
      <form className="asmt-upload-form" onSubmit={onSubmit} aria-describedby={`${formId}-help`} noValidate>
        <div className="asmt-field">
          <label htmlFor={`${formId}-title`}>Title</label>
          <input
            id={`${formId}-title`}
            type="text"
            value={title}
            maxLength={160}
            onChange={e => setTitle(e.target.value)}
            placeholder="For example: Grover search on three qubits"
            required
          />
        </div>
        <div className="asmt-field">
          <label htmlFor={`${formId}-file`}>File</label>
          <input
            id={`${formId}-file`}
            ref={fileRef}
            type="file"
            accept={ACCEPT_ATTR}
            onChange={e => { setFile(e.target.files?.[0] || null); setFormError(null) }}
            required
          />
        </div>
        <div className="asmt-field asmt-field--wide">
          <label htmlFor={`${formId}-note`}>Note for your reviewer <span className="asmt-optional">(optional)</span></label>
          <textarea
            id={`${formId}-note`}
            rows={3}
            maxLength={2000}
            value={note}
            onChange={e => setNote(e.target.value)}
          />
        </div>
        <p id={`${formId}-help`} className="asmt-upload-help">
          {ACCEPT_LABEL}, up to 25 MB. Only you and the course reviewers can open what you upload.
        </p>
        {formError && <p className="asmt-upload-error" role="alert">{formError}</p>}
        {done && <p className="asmt-upload-done" role="status">{done}</p>}
        <button type="submit" className="btn-primary asmt-upload-go" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <FileUp size={16} aria-hidden="true" />}
          {busy ? 'Uploading' : 'Upload project'}
        </button>
      </form>

      <div className="asmt-upload-list" ref={listRef}>
        <h3 className="asmt-subhead" tabIndex={-1} data-focus="list-head">Handed in</h3>
        {rowError && <p className="asmt-upload-error" role="alert">{rowError}</p>}
        {listDone && <p className="asmt-upload-done" role="status">{listDone}</p>}
        {list.loading ? (
          <StatusMessage kind="loading">Loading your submissions.</StatusMessage>
        ) : list.error ? (
          <StatusMessage kind="error" onRetry={retry}>{list.error}</StatusMessage>
        ) : list.rows.length === 0 ? (
          <p className="asmt-note">Nothing handed in yet. Your uploads appear here.</p>
        ) : (
          <ul className="asmt-sub-list">
            {list.rows.map(row => (
              <li key={row.id} className="asmt-sub">
                <div className="asmt-sub-main">
                  <strong className="asmt-sub-title">{row.title}</strong>
                  <span className="asmt-sub-meta">
                    {row.file_name}, {formatBytes(row.file_size)}, {new Date(row.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                  {row.note && <span className="asmt-sub-note">{row.note}</span>}
                </div>
                <div className="asmt-sub-actions">
                  {/* aria-label, not an sr-only span: a span's leading space is
                      dropped from the accessible name ("WithdrawGrover"). */}
                  <button type="button" className="btn-secondary btn-sm" onClick={() => download(row)}
                    aria-label={`Download ${row.title}`}>
                    <Download size={14} aria-hidden="true" /> Download
                  </button>
                  {confirming === row.id ? (
                    <>
                      <button type="button" className="btn-primary btn-sm" onClick={() => withdraw(row)}
                        aria-label={`Withdraw ${row.title} for good`}>
                        Withdraw for good
                      </button>
                      <button type="button" className="btn-quiet btn-sm" onClick={() => keep(row)}
                        aria-label={`Keep ${row.title}`} data-focus={`keep-${row.id}`}>
                        Keep it
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn-quiet btn-sm" onClick={() => askWithdraw(row)}
                      aria-label={`Withdraw ${row.title}`} data-focus={`withdraw-${row.id}`}>
                      <Trash2 size={14} aria-hidden="true" /> Withdraw
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
