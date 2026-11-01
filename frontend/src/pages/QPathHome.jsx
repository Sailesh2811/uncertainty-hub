import { Link } from 'react-router-dom'
import { QPATH_CHAPTERS, QPATH_UNITS, QPATH_TRACKS, chaptersInUnit } from '../lib/qpathChapters'
import { chapterProgress } from '../lib/qpathProgress'
import { COURSES } from '../lib/courses'
import './qpath-player.css'

// /path: the Q-Path chapters, for a complete beginner. Not the AICTE
// curriculum (that is /learn); a visual course that builds intuition before
// any formalism. The spine is six units read in order, then the reader picks
// a specialisation. One open chapter carries the only filled button.

export default function QPathHome() {
  const firstOpen = QPATH_CHAPTERS.find((c) => c.status === 'open' && !chapterProgress(c.id).done)
  const spineDone = QPATH_CHAPTERS.every((c) => c.status === 'open' && chapterProgress(c.id).done)
  const totalMinutes = QPATH_CHAPTERS.reduce((sum, c) => sum + c.minutes, 0)

  return (
    <div className="qph">
      <header className="qph-masthead">
        <p className="qph-eyebrow">Q-Path</p>
        <h1 className="qph-title">Quantum, from zero.</h1>
        <p className="qph-standfirst">
          For complete beginners. Short chapters, one idea per screen, and something to drag, flip or measure
          on every one. No maths needed to start. Six units take you from a switch to your first program in
          about {Math.round(totalMinutes / 60)} hours; then you choose where to go deeper.
        </p>
      </header>

      {QPATH_UNITS.map((unit) => (
        <section key={unit.id} className="qph-unit" aria-labelledby={`qph-unit-${unit.id}`}>
          <header className="qph-unit-head">
            <p className="qph-eyebrow">Unit {unit.number}</p>
            <h2 className="qph-unit-title" id={`qph-unit-${unit.id}`}>{unit.title}</h2>
            <p className="qph-unit-blurb">{unit.blurb}</p>
          </header>
          <ol className="qph-chapters">
            {chaptersInUnit(unit.id).map((c) => (
              <ChapterRow key={c.id} chapter={c} isNext={c === firstOpen} />
            ))}
          </ol>
        </section>
      ))}

      <section className="qph-tracks" aria-labelledby="qph-tracks-title">
        <header className="qph-unit-head">
          <p className="qph-eyebrow">After unit 6</p>
          <h2 className="qph-unit-title" id="qph-tracks-title">Choose your path</h2>
          <p className="qph-unit-blurb">
            {spineDone
              ? 'You have the whole picture. Pick what you want to use it for; each path is five short chapters and ends at the course that goes deeper.'
              : 'Once the six units are done, pick what you want to use them for. Each path is five short chapters and ends at the course that goes deeper. Take one, or all of them.'}
          </p>
        </header>
        <ul className="qph-track-list">
          {QPATH_TRACKS.map((t) => {
            const course = COURSES.find((c) => c.key === t.leadsTo)
            const minutes = t.chapters.reduce((sum, c) => sum + c.minutes, 0)
            const open = t.chapters.some((c) => c.status === 'open')
            return (
              <li key={t.id} className={`qph-track${open ? '' : ' is-soon'}`}>
                <h3 className="qph-track-title">{t.title}</h3>
                <p className="qph-blurb">{t.blurb}</p>
                <ol className="qph-track-chapters">
                  {t.chapters.map((c) => (
                    <li key={c.id} className={c.status === 'open' ? '' : 'is-soon'}>
                      <span className="qph-track-num" aria-hidden="true">{c.number}</span>
                      {c.status === 'open' ? <Link to={`/path/${c.id}`}>{c.title}</Link> : c.title}
                    </li>
                  ))}
                </ol>
                <p className="qph-meta">
                  {open ? `About ${minutes} minutes` : 'Coming soon'}
                  {course && (
                    <>
                      {' · Leads to '}
                      <Link to={`/learn?course=${course.key}`}>{course.short}</Link>
                    </>
                  )}
                </p>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function ChapterRow({ chapter: c, isNext }) {
  const open = c.status === 'open'
  const progress = open ? chapterProgress(c.id) : null
  const action = progress?.done ? 'Play again' : progress?.step > 0 ? 'Resume' : 'Start'
  return (
    <li className={`qph-chapter${open ? '' : ' is-soon'}${isNext ? ' is-next' : ''}${progress?.done ? ' is-done' : ''}`}>
      <span className="qph-num" aria-hidden="true">{c.number}</span>
      <div className="qph-text">
        <h3 className="qph-name">
          {open ? <Link to={`/path/${c.id}`}>{c.title}</Link> : c.title}
          {progress?.done && <span className="sr-only"> (complete)</span>}
        </h3>
        <p className="qph-blurb">{c.blurb}</p>
        <p className="qph-meta">
          {open ? `About ${c.minutes} minutes` : 'Coming soon'}
          {progress?.done ? ' · Complete' : ''}
        </p>
      </div>
      {open && (
        <Link
          to={`/path/${c.id}`}
          className={isNext ? 'btn-primary' : 'btn-secondary'}
          aria-label={`${action}: ${c.title}`}
        >
          {action}
        </Link>
      )}
    </li>
  )
}
