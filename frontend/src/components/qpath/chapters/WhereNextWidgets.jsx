import { Link } from 'react-router-dom'
import { COURSES, courseTag } from '../../../lib/courses'
import { QPATH_TRACKS, QPATH_UNITS, chaptersInUnit } from '../../../lib/qpathChapters'

// The figures of Q-Path chapter 24, the last of the spine. All three are
// free: the chapter is a map, not a test. The units and their chapters come
// from lib/qpathChapters.js, the courses from lib/courses.js (printed by
// courseTag, never retyped) and the tracks from QPATH_TRACKS, so a chapter or
// a course renamed there is renamed here.

/**
 * The /learn courses that take each unit further, by key in lib/courses.js.
 * WhereNext.test.jsx holds every link the map draws to the course roster.
 */
const UNIT_COURSES = {
  'one-qubit': ['foundations', 'mechanics'],
  'whole-arrow': ['mechanics', 'toolkit'],
  'many-qubits': ['foundations', 'information'],
  algorithms: ['complexity', 'fourier'],
  'real-machine': ['hardware', 'faulttolerance'],
  yourself: ['programming', 'labone'],
}

const courseByKey = (key) => COURSES.find((c) => c.key === key) ?? null

/* ── 1. The six units, done ──────────────────────────────── */
export function UnitsDone() {
  return (
    <ol className="qpc-ticks" aria-label="The six units of the path, each one read">
      {QPATH_UNITS.map((unit) => (
        <li key={unit.id} className="is-done">
          <label>
            <input type="checkbox" checked readOnly disabled aria-label={`Unit ${unit.number}, ${unit.title}, read`} />
            <span>
              <b>Unit {unit.number}. {unit.title}.</b> {unit.blurb}
            </span>
          </label>
        </li>
      ))}
    </ol>
  )
}

/* ── 5. The map: each unit's ideas and the courses that go deeper ── */
export function CourseMap() {
  return (
    <div className="qpc-doors" aria-label="Each unit and the courses that take it further">
      {QPATH_UNITS.map((unit) => {
        const courses = (UNIT_COURSES[unit.id] ?? []).map(courseByKey).filter(Boolean)
        return (
          <section key={unit.id} className="qpc-panel" aria-label={`Unit ${unit.number}, ${unit.title}`}>
            <b>Unit {unit.number}. {unit.title}</b>
            <p className="qpc-caption">{chaptersInUnit(unit.id).map((c) => c.title).join(', ')}</p>
            <p className="qpc-caption">
              Goes deeper in{' '}
              {courses.map((course, i) => (
                <span key={course.key}>
                  {i > 0 && ' and '}
                  <Link to={`/learn?course=${course.key}`}>{courseTag(course)}</Link>
                </span>
              ))}
              .
            </p>
          </section>
        )
      })}
    </div>
  )
}

/* ── 6. The six tracks ───────────────────────────────────── */
export function TrackDoors() {
  return (
    <nav className="qpc-doors" aria-label="The six specialisation tracks">
      {QPATH_TRACKS.map((track) => {
        const first = track.chapters[0]
        const course = courseByKey(track.leadsTo)
        return (
          <Link key={track.id} className="qpc-door" to={`/explore/${first.id}`}>
            <b>{track.title}</b>
            <span>{track.blurb}</span>
            <span>
              {track.chapters.length} chapters, starting with {first.title}
              {course ? `. Ends at the ${courseTag(course)} course.` : '.'}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
