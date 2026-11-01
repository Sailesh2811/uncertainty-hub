// /certificate/:course: one course's certificate, or what is left to earn it.
// The server decides (GET /api/certificate/courses); this page only draws.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Printer } from 'lucide-react'
import { getProfile } from '../lib/auth.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCourseCertificates } from '../lib/certificate.js'
import { COURSES } from '../lib/courses.js'
import { LESSON_TITLES } from '../lib/lessons.js'
import { friendlyError } from '../lib/apiError.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import CourseCertificateSheet from '../components/certificate/CourseCertificateSheet.jsx'
import './Certificate.css'
import './CourseCertificate.css'

export default function CourseCertificate() {
  const { course: key } = useParams()
  const user = useAuthUser()
  const [report, setReport] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    Promise.all([getCourseCertificates(), getProfile().catch(() => null)])
      .then(([r, p]) => { if (!alive) return; setReport(r); setError(null); setName((p?.full_name || user?.name || '').trim()) })
      .catch(err => { if (alive) setError(friendlyError(err, 'Your certificate did not load. Try again.')) })
    return () => { alive = false }
  }, [user, attempt])

  const retry = useCallback(() => { setError(null); setReport(null); setAttempt(n => n + 1) }, [])

  const course = COURSES.find(c => c.key === key)
  const back = <Link to="/certificate" className="cc-back"><ArrowLeft size={14} aria-hidden="true" /> All certificates</Link>
  const title = course ? `${course.code === 'Elective' ? 'Elective' : course.code} certificate: ${course.title}` : 'Course certificate'

  function shell(body) {
    return (
      <div className="cert-page">
        {back}
        <h1 className="cert-h1 cc-h1">{title}</h1>
        {body}
      </div>
    )
  }

  if (!course) return shell(<p className="cert-note">There is no course called {key}.</p>)
  if (error) return shell(<StatusMessage kind="error" onRetry={retry}>{error}</StatusMessage>)
  if (!report) return shell(<StatusMessage kind="loading">Checking your record.</StatusMessage>)

  const entry = report.courses.find(c => c.key === key)
  if (!entry) return shell(<p className="cert-note">This course has no certificate yet.</p>)

  if (!entry.eligible) {
    const first = entry.missing[0]
    return shell(
      <>
        <p className="cert-lede">
          Complete every lesson of the course and the certificate is yours.
        </p>
        <p className="cc-progress">
          <span className="cc-progress-text">{entry.done} of {entry.total} lessons complete</span>
          <span className="cc-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${entry.total ? entry.done / entry.total : 0})` }} />
          </span>
        </p>
        {first && (
          <Link to={`/lesson/${first}`} className="btn-primary">
            Continue with {LESSON_TITLES[first] || first} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
        <h2 className="cc-missing-title">Lessons still to complete</h2>
        <ul className="cert-missing cc-missing">
          {entry.missing.map(id => <li key={id}><Link to={`/lesson/${id}`}>{LESSON_TITLES[id] || id}</Link></li>)}
        </ul>
      </>,
    )
  }

  return (
    <div className="cert-page cc-page">
      <div className="cc-toolbar">
        {back}
        {name && (
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" /> Print or save as PDF
          </button>
        )}
      </div>
      <h1 className="cert-h1 cc-h1">{title}</h1>
      {name ? (
        <>
          <section className="cc-frame" aria-label="Certificate">
            <CourseCertificateSheet
              name={name}
              course={course.title}
              issuedOn={entry.issued_on}
              serial={entry.serial}
            />
          </section>
          <p className="cc-rotate">On a phone the sheet is small: turn the phone sideways, or save it as a PDF and zoom there.</p>
          <p className="cc-tip">For a clean PDF, choose landscape and turn off headers and footers in the print dialog.</p>
        </>
      ) : (
        <div className="cc-noname">
          <p className="cert-note">
            Your certificate carries your name, and your profile has none yet. Add it in Settings and you come straight back here.
          </p>
          <Link to={`/settings?next=${encodeURIComponent(`/certificate/${key}`)}`} className="btn-primary">
            Add your name
          </Link>
        </div>
      )}
    </div>
  )
}
