// /certificate: the course certificates, then the programme certificate or
// the requirements still between the reader and it. The server decides
// (GET /api/certificate, /api/certificate/courses); this page only draws the
// answer. Printing hides everything but the certificate sheet.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, BookOpen, CheckCircle, Circle, FlaskConical, Printer, RefreshCw } from 'lucide-react'
import { getProfile } from '../lib/auth.js'
import { openReview } from '../lib/reviewDialog.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCertificate, getCourseCertificates } from '../lib/certificate.js'
import { LESSON_TITLES } from '../lib/lessons.js'
import { COURSES, courseNumber } from '../lib/courses.js'
import { CHALLENGE_KINDS } from '../lib/assessment/challenges.js'
import { PRODUCT_NAME } from '../lib/branding.js'
import { friendlyError } from '../lib/apiError.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import BrandWordmark from '../components/ui/BrandWordmark.jsx'
import './Certificate.css'

/** The course's place in the list (01 onward), by key from the API row. */
function courseNumberOf(key) {
  const course = COURSES.find((c) => c.key === key)
  return course ? courseNumber(course) : ''
}

const ALL_CHALLENGES = Object.values(CHALLENGE_KINDS).flat()
const challengeName = id => ALL_CHALLENGES.find(c => c.id === id)?.name || id
const challengePath = id => { const c = ALL_CHALLENGES.find(x => x.id === id); return c ? `/assessment/challenge/${c.kind}/${c.id}` : '/assessment' }

const COUNT_WORDS = ['No', 'One', 'Two', 'Three']

function Requirement({ icon: Icon, ok, title, detail, children }) {
  return (
    <li className={`cert-req ${ok ? 'is-ok' : ''}`}>
      <span className="cert-req-mark" aria-hidden="true">{ok ? <CheckCircle size={18} /> : <Circle size={18} />}</span>
      <div className="cert-req-body">
        <h3 className="cert-req-title">
          <Icon size={14} aria-hidden="true" />
          <span className="sr-only">{ok ? 'Met: ' : 'Not met yet: '}</span>
          {title}
        </h3>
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
  const [coursesError, setCoursesError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [courseAttempt, setCourseAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    getCourseCertificates()
      .then(r => { if (alive) { setCourses(r.courses || []); setCoursesError(null) } })
      .catch(err => { if (alive) setCoursesError(friendlyError(err, 'Your course certificates did not load. Try again.')) })
    return () => { alive = false }
  }, [courseAttempt])

  useEffect(() => {
    let alive = true
    Promise.all([getCertificate(), getProfile().catch(() => null)])
      .then(([r, p]) => { if (!alive) return; setReport(r); setError(null); setName((p?.full_name || user?.name || '').trim()) })
      .catch(err => { if (alive) setError(friendlyError(err, 'Your certificate record did not load. Try again.')) })
    return () => { alive = false }
  }, [user, attempt])

  const retryCourses = useCallback(() => { setCoursesError(null); setCourses(null); setCourseAttempt(n => n + 1) }, [])
  const retryReport = useCallback(() => { setError(null); setReport(null); setAttempt(n => n + 1) }, [])

  return (
    <div className="cert-page">
      <h1 className="cert-h1">Certificates</h1>

      <section aria-labelledby="cc-title" className="cc-section">
        <h2 id="cc-title" className="cert-h2">Course certificates</h2>
        <p className="cert-lede">One for each course you finish.</p>
        {coursesError && <StatusMessage kind="error" onRetry={retryCourses}>{coursesError}</StatusMessage>}
        {!coursesError && courses === null && <StatusMessage kind="loading">Checking your courses.</StatusMessage>}
        {!coursesError && courses !== null && (
          <ul className="cc-list">
            {courses.filter(c => c.total > 0).map(c => (
              <li key={c.key} className={`cc-item ${c.eligible ? 'is-earned' : ''}`}>
                <span className="cc-item-num">{courseNumberOf(c.key)}</span>
                <Link to={`/certificate/${c.key}`} className="cc-item-title">
                  {c.title}
                  {c.eligible && <span className="sr-only"> (earned)</span>}
                </Link>
                <span className="cc-bar" aria-hidden="true"><span style={{ transform: `scaleX(${c.total ? c.done / c.total : 0})` }} /></span>
                <span className="cc-item-state">
                  {c.eligible
                    ? <><Award size={14} aria-hidden="true" /> Earned</>
                    : `${c.done} of ${c.total} lessons${c.planned ? `, ${c.planned} in preparation` : ''}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="programme-title" className="cert-programme">
        <h2 id="programme-title" className="cert-h2">Programme certificate</h2>
        {error && <StatusMessage kind="error" onRetry={retryReport}>{error}</StatusMessage>}
        {!error && !report && <StatusMessage kind="loading">Checking your record.</StatusMessage>}
        {!error && report && <Programme report={report} name={name} />}
      </section>
    </div>
  )
}

function Programme({ report, name }) {
  const { lessons, mastery, practice } = report
  const pct = Math.round(mastery.fraction * 100)
  const unmet = [lessons.ok, mastery.ok, practice.ok].filter(ok => !ok).length

  return (
    <>
      <p className="cert-status">
        {report.eligible
          ? 'Earned.'
          : `${COUNT_WORDS[unmet] || unmet} ${unmet === 1 ? 'requirement' : 'requirements'} left.`}
      </p>
      <p className="cert-lede">
        This certificate is not for finishing the course. It is for still knowing it: every knowledge check passed,
        the daily review showing you remember it days later, and every challenge in Assessment solved.
      </p>

      <ol className="cert-reqs">
        <Requirement icon={BookOpen} ok={lessons.ok} title="Every knowledge check passed"
          detail={`${lessons.done} of ${lessons.total} lessons complete`}>
          <ul className="cert-missing">
            {lessons.missing.slice(0, 6).map(id => <li key={id}><Link to={`/lesson/${id}`}>{LESSON_TITLES[id] || id}</Link></li>)}
            {lessons.missing.length > 6 && (
              <li><Link to="/learn">and {lessons.missing.length - 6} more on the Learn page</Link></li>
            )}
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

      {report.eligible && !name && (
        // Same rule as the course sheet: a certificate names its holder, so
        // with no name on the profile it sends the reader to add one rather
        // than printing a stand-in.
        <>
          <p className="cert-note">
            Your certificate carries your name, and your profile has none yet. Add it in Settings and you come straight back here.
          </p>
          <div className="cert-actions">
            <Link to={`/settings?next=${encodeURIComponent('/certificate')}`} className="btn-primary">
              Add your name
            </Link>
          </div>
        </>
      )}
      {report.eligible && name && (
        <>
          <div className="cert-actions">
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer size={15} aria-hidden="true" /> Print or save as PDF
            </button>
          </div>
          <section className="cert-sheet" aria-label="Programme certificate sheet">
            <div className="cert-sheet-inner">
              <Award className="cert-seal" size={56} aria-hidden="true" />
              <BrandWordmark className="cert-sheet-mark" />
              <p className="cert-sheet-cap">{PRODUCT_NAME}</p>
              <p className="cert-sheet-title">Certificate of Mastery</p>
              <p className="cert-sheet-line">This certifies that</p>
              <p className="cert-sheet-name">{name}</p>
              <p className="cert-sheet-line">
                completed all {lessons.total} required lessons of {PRODUCT_NAME}, from qubits to error correction,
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
    </>
  )
}
