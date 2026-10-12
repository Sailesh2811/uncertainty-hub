// /certificate: the course certificate, or the three things still between the
// reader and it. The server decides (GET /api/certificate); this page only
// draws the answer. Printing hides everything but the certificate sheet.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, BookOpen, CheckCircle, Circle, FlaskConical, Printer, RefreshCw } from 'lucide-react'
import { getProfile } from '../lib/auth.js'
import { openReview } from '../lib/reviewDialog.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCertificate, getCourseCertificates } from '../lib/certificate.js'
import { LESSON_TITLES } from '../lib/lessons.js'
import { CHALLENGE_KINDS } from '../lib/assessment/challenges.js'
import './Certificate.css'

const ALL_CHALLENGES = Object.values(CHALLENGE_KINDS).flat()
const challengeName = id => ALL_CHALLENGES.find(c => c.id === id)?.name || id
const challengePath = id => { const c = ALL_CHALLENGES.find(x => x.id === id); return c ? `/assessment/challenge/${c.kind}/${c.id}` : '/assessment' }

function Requirement({ icon: Icon, ok, title, detail, children }) {
  return (
    <li className={`cert-req ${ok ? 'is-ok' : ''}`}>
      <span className="cert-req-mark">{ok ? <CheckCircle size={18} /> : <Circle size={18} />}</span>
      <div className="cert-req-body">
        <span className="cert-req-title"><Icon size={14} /> {title}</span>
        <span className="cert-req-detail">{detail}</span>
        {!ok && children}
      </div>
    </li>
  )
}

export default function Certificate() {
  const user = useAuthUser()
  const [report, setReport] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [courses, setCourses] = useState(null)

  useEffect(() => {
    let alive = true
    getCourseCertificates().then(r => { if (alive) setCourses(r.courses) }).catch(() => { if (alive) setCourses([]) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    let alive = true
    Promise.all([getCertificate(), getProfile().catch(() => null)])
      .then(([r, p]) => { if (!alive) return; setReport(r); setName(p?.full_name || user?.name || '') })
      .catch(err => { if (alive) setError(err?.response?.data?.detail || err.message) })
    return () => { alive = false }
  }, [user])

  if (error) return <div className="cert-page"><p className="cert-note">Could not load your certificate: {error}</p></div>
  if (!report) return <div className="cert-page"><p className="cert-note">Checking your record…</p></div>

  const { lessons, mastery, practice } = report
  const pct = Math.round(mastery.fraction * 100)

  return (
    <div className="cert-page">
      <section aria-label="Course certificates" className="cc-section">
        <p className="section-eyebrow">Course certificates</p>
        <h2 className="cert-h2">One for each course you finish</h2>
        {courses === null ? <p className="cert-note">Checking your courses…</p> : (
          <ul className="cc-list">
            {courses.map(c => (
              <li key={c.key}>
                <Link to={`/certificate/${c.key}`} className={`cc-item ${c.eligible ? 'is-earned' : ''}`}>
                  <span className="cc-item-num">Course {c.number}</span>
                  <span className="cc-item-title">{c.title}</span>
                  <span className="cc-bar" aria-hidden="true"><span style={{ transform: `scaleX(${c.done / c.total})` }} /></span>
                  <span className="cc-item-state">{c.eligible ? <><Award size={13} /> Earned. View certificate</> : `${c.done} of ${c.total} lessons`}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <header className="cert-head">
        <p className="section-eyebrow">Programme certificate</p>
        <h1 className="cert-h1">{report.eligible ? 'Earned.' : 'Three things stand between you and it.'}</h1>
        <p className="cert-lede">
          The certificate is not for finishing the course. It is for still knowing it: every knowledge check passed,
          the daily review showing you remember it days later, and every challenge in Assessment solved.
        </p>
      </header>

      <ol className="cert-reqs">
        <Requirement icon={BookOpen} ok={lessons.ok} title="Every knowledge check passed"
          detail={`${lessons.done} of ${lessons.total} lessons complete`}>
          <ul className="cert-missing">
            {lessons.missing.slice(0, 6).map(id => <li key={id}><Link to={`/lesson/${id}`}>{LESSON_TITLES[id] || id}</Link></li>)}
            {lessons.missing.length > 6 && <li>and {lessons.missing.length - 6} more</li>}
          </ul>
        </Requirement>
        <Requirement icon={RefreshCw} ok={mastery.ok} title="Remembered days later"
          detail={mastery.total
            ? `${pct}% of your review questions answered right on two separate days (${mastery.mastered} of ${mastery.total}). Needs ${Math.round(mastery.bar * 100)}%.`
            : 'No review history yet. Pass a knowledge check, then keep up the Daily Five.'}>
          <p className="cert-hint"><button type="button" className="cert-hint-button" onClick={openReview} aria-haspopup="dialog">Open today's Daily Five</button></p>
        </Requirement>
        <Requirement icon={FlaskConical} ok={practice.ok} title="Every challenge solved"
          detail={`${practice.passed.length} of ${practice.total} challenges passed`}>
          <ul className="cert-missing">
            {practice.missing.map(id => <li key={id}><Link to={challengePath(id)}>{challengeName(id)}</Link></li>)}
          </ul>
        </Requirement>
      </ol>

      {report.eligible && (
        <>
          <div className="cert-actions">
            <button type="button" className="cert-print" onClick={() => window.print()}><Printer size={15} /> Print or save as PDF</button>
          </div>
          <section className="cert-sheet" aria-label="Certificate">
            <div className="cert-sheet-inner">
              <Award className="cert-seal" size={56} />
              <p className="cert-sheet-cap">Quantum Codebook</p>
              <h2 className="cert-sheet-title">Certificate of Mastery</h2>
              <p className="cert-sheet-line">This certifies that</p>
              <p className="cert-sheet-name">{name || 'the holder of this record'}</p>
              <p className="cert-sheet-line">
                completed all {lessons.total} lessons of the Quantum Codebook course from qubits to quantum hardware,
                passed every knowledge check, solved every challenge, and kept {pct}% of the material in
                spaced review on separate days.
              </p>
              <div className="cert-sheet-foot">
                <span>Issued {new Date(report.issued_on + 'T00:00:00Z').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })}</span>
                <span>Serial {report.serial}</span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
