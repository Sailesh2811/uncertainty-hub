// /certificate/:course: one course's certificate, or what is left to earn it.
// The server decides (GET /api/certificate/courses); this page only draws.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { getProfile } from '../lib/auth.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCourseCertificates } from '../lib/certificate.js'
import { COURSES } from '../lib/courses.js'
import { LESSON_TITLES } from '../lib/lessons.js'
import CourseCertificateSheet from '../components/certificate/CourseCertificateSheet.jsx'
import './Certificate.css'
import './CourseCertificate.css'

export default function CourseCertificate() {
  const { course: key } = useParams()
  const user = useAuthUser()
  const [report, setReport] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    Promise.all([getCourseCertificates(), getProfile().catch(() => null)])
      .then(([r, p]) => { if (!alive) return; setReport(r); setName((p?.full_name || user?.name || '').trim()) })
      .catch(err => { if (alive) setError(err?.response?.data?.detail || err.message) })
    return () => { alive = false }
  }, [user])

  const course = COURSES.find(c => c.key === key)
  const back = <Link to="/certificate" className="cc-back"><ArrowLeft size={14} /> All certificates</Link>

  if (!course) return <div className="cert-page">{back}<p className="cert-note">There is no course called {key}.</p></div>
  if (error) return <div className="cert-page">{back}<p className="cert-note">Could not load your certificate: {error}</p></div>
  if (!report) return <div className="cert-page"><p className="cert-note">Checking your record…</p></div>

  const entry = report.courses.find(c => c.key === key)
  if (!entry) return <div className="cert-page">{back}<p className="cert-note">This course has no certificate yet.</p></div>

  if (!entry.eligible) {
    return (
      <div className="cert-page">
        {back}
        <header className="cert-head">
          <p className="section-eyebrow">Course {course.number} certificate</p>
          <h1 className="cert-h1">{course.title}</h1>
          <p className="cert-lede">
            Complete every lesson of the course and the certificate is yours. You have {entry.done} of {entry.total}.
          </p>
        </header>
        <ul className="cert-missing cc-missing">
          {entry.missing.map(id => <li key={id}><Link to={`/lesson/${id}`}>{LESSON_TITLES[id] || id}</Link></li>)}
        </ul>
      </div>
    )
  }

  return (
    <div className="cert-page cc-page">
      <div className="cc-toolbar">
        {back}
        <button type="button" className="cert-print" onClick={() => window.print()} disabled={!name}>
          <Printer size={15} /> Print or save as PDF
        </button>
      </div>
      {name ? (
        <section className="cc-frame" aria-label="Certificate">
          <CourseCertificateSheet
            name={name}
            course={course.title}
            issuedOn={entry.issued_on}
            serial={entry.serial}
          />
        </section>
      ) : (
        <p className="cert-note">
          Your certificate carries your name, and your profile has none yet. <Link to="/settings">Add your name in Settings</Link>, then come back.
        </p>
      )}
      <p className="cc-tip">For a clean PDF, choose landscape and turn off headers and footers in the print dialog.</p>
    </div>
  )
}
