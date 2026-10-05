import { createElement, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, FlaskConical, Lock, ListChecks } from 'lucide-react'
import { TRACKS } from '../lib/lessons.js'
import { canAccessLesson } from '../lib/access.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { PASS_MARK } from '../lib/progress.js'
import { useCompleted } from '../lib/useCompleted.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { LEVELS, LESSON_BLURBS } from '../lib/learningPath.js'
import { COURSES, courseFor, courseLessons, courseSpan, courseProgress } from '../lib/courses.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import './Learn.css'

/**
 * Learn — the course, in the order a reader meets it.
 *
 * The page answers three questions, top to bottom, and each has one place:
 *
 *   1. What do I do now?   The next-lesson panel. One button, chosen from
 *                          progress, so a first visit and a return visit both
 *                          open on an action rather than on a figure to decode.
 *   2. How does it work?   Three steps: read, try the lab, pass the check.
 *   3. What is in it?      A course picker and that course's lessons as a list,
 *                          each with a plain line and its state.
 *
 * The picker used to be the four levels, which is how the content is filed and
 * not how anyone chooses what to learn: subjects run vertically through the
 * levels, so a reader after error correction met it in three separate places
 * and level 2 alone was ten lessons of four unrelated subjects. It is now the
 * six subject courses in lib/courses.js. The levels have not gone anywhere:
 * they are still the difficulty ladder, still the key the server files content
 * under, and each lesson row wears its own level badge.
 *
 * Hue is left alone on purpose. A course does not get a colour of its own,
 * because in this app hue means difficulty (see GATE_COLORS in
 * lib/quantum/gates.js for the same rule applied to gates), and giving six
 * courses six hues would quietly start a second, contradictory colour axis.
 * The course states its level span in words instead.
 *
 * The open course lives in `?course=`, so a course can be linked to. Without
 * it the page opens on the course that holds the reader's next lesson. A stale
 * `?level=` link still works: it opens the first course that teaches at that
 * level.
 */

const COURSE_KEYS = new Set(COURSES.map((c) => c.key))
const PASS_PERCENT = Math.round(PASS_MARK * 100)
const lessonHref = (track, id) => `${track.linkPrefix}${id}${track.suffix || ''}`

/** "Level 2", or "Level 2 to 4" for a course that climbs. */
function spanLabel(course) {
  const parts = courseSpan(course).map((key) => LEVELS[key].part)
  if (parts.length === 0) return ''
  const low = Math.min(...parts)
  const high = Math.max(...parts)
  return low === high ? `Level ${low}` : `Level ${low} to ${high}`
}

/** The course a stale `?level=` link should open: the first one teaching it. */
function courseForLevel(levelKey) {
  return COURSES.find((c) => courseSpan(c).includes(levelKey)) ?? null
}

const EMPTY = new Set()

export default function Learn() {
  const user = useSessionUser()
  const userId = user?.id
  // Signed in, progress is the server's and is null until it answers; the
  // page draws placeholders for the numbers rather than the local mirror,
  // which disagreed with the server and swapped a second later.
  const loaded = useCompleted(userId)
  const progressKnown = loaded !== null
  const completed = loaded ?? EMPTY
  const [params, setParams] = useSearchParams()
  const coursesRef = useRef(null)

  const progress = curriculumProgress(completed, { signedIn: Boolean(user) })
  // The one gate (lib/access.js): signed in, or a free lesson, or the dev unlock.
  const isReachable = (id) => canAccessLesson(id, user)

  const asked = params.get('course')
  const legacy = params.get('level')
  const courseKey =
    (asked && COURSE_KEYS.has(asked) && asked) ||
    (legacy && courseForLevel(legacy)?.key) ||
    (progress.next && courseFor(progress.next.id)?.key) ||
    COURSES[0].key
  const course = COURSES.find((c) => c.key === courseKey)

  const openCourse = (key, { scroll = false } = {}) => {
    setParams({ course: key }, { replace: true })
    if (scroll) coursesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="learn-page">
      <header className="learn-masthead">
        <h1 className="learn-title">The Curriculum</h1>
        <p className="learn-standfirst">
          {progress.total} lessons in {COURSES.length} courses, from your first qubit
          to open research. Each course follows one subject to its edge and
          ends in a project you build yourself.
        </p>
        <div className="learn-stats-strip">
          <span><strong>{progress.total}</strong> lessons</span>
          <span><strong>{COURSES.length}</strong> courses</span>
          <span><strong>{TRACKS.length}</strong> tracks</span>
        </div>
      </header>

      <NextStep progress={progress} user={user} known={progressKnown} />

      <section className="learn-how" aria-labelledby="learn-how-title">
        <h2 id="learn-how-title" className="learn-section-cap">How each lesson works</h2>
        <ol className="learn-steps">
          <li>
            <span className="learn-step-icon" aria-hidden="true"><BookOpen size={18} /></span>
            <span className="learn-step-num">Step 1</span>
            <strong>Read the idea</strong>
            <span>Short sections with figures and the maths you need, explained as you go.</span>
          </li>
          <li>
            <span className="learn-step-icon" aria-hidden="true"><FlaskConical size={18} /></span>
            <span className="learn-step-num">Step 2</span>
            <strong>Try it in the lab</strong>
            <span>Change the circuit or the settings and watch the quantum state respond.</span>
          </li>
          <li>
            <span className="learn-step-icon" aria-hidden="true"><ListChecks size={18} /></span>
            <span className="learn-step-num">Step 3</span>
            <strong>Pass the check</strong>
            <span>
              Score {PASS_PERCENT}% or more to complete the lesson. Research lessons
              have no quiz: they complete when you read to the end.
            </span>
          </li>
        </ol>
      </section>

      <section className="learn-courses" ref={coursesRef} aria-labelledby="learn-courses-title">
        <h2 id="learn-courses-title" className="learn-section-cap">Choose a course</h2>

        <div className="learn-course-picker" role="group" aria-label="Courses">
          {COURSES.map((c) => {
            const stats = courseProgress(c, completed, { isReachable })
            const active = c.key === courseKey
            return (
              <button
                key={c.key}
                type="button"
                className={`learn-course-tab${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => openCourse(c.key)}
              >
                <span className="learn-course-tab-badge">{c.number}</span>
                <span className="learn-course-tab-body">
                  <span className="learn-course-tab-title">{c.title}</span>
                <span className="learn-course-tab-meta">
                  {!progressKnown ? ' ' : stats.done === stats.reachable && stats.done > 0 ? (
                    <><Check size={12} aria-hidden="true" /> Complete</>
                  ) : (
                    `${stats.done} of ${stats.total} complete`
                  )}
                </span>
                </span>
              </button>
            )
          })}
        </div>

        <CoursePanel
          key={course.key}
          course={course}
          completed={completed}
          isReachable={isReachable}
          onNextCourse={(key) => openCourse(key, { scroll: true })}
        />
      </section>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   WHAT TO DO NOW
═══════════════════════════════════════════════════════════════════════ */

/**
 * The one action the page leads with. The verb comes from state: a fresh
 * reader is told to start, a returning one to continue and which lesson, a
 * signed-out reader who has used up the free lessons is sent to sign in, and
 * someone who has finished everything is sent to build.
 */
function NextStep({ progress, user, known }) {
  if (!known) {
    return (
      <section className="learn-next" aria-busy="true" aria-label="Loading your progress">
        <div className="learn-next-main">
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line skeleton-text-mid" />
        </div>
      </section>
    )
  }
  const { done, reachable, total, lockedAhead, next } = progress
  const pct = reachable ? Math.round((done / reachable) * 100) : 0

  let cap, title, blurb, meta, action, to
  if (next) {
    // The reader is placed in the course, which is the unit they chose from.
    // The lesson's own level still shows on its row in the list below.
    const course = courseFor(next.id)
    const index = course ? course.lessons.indexOf(next.id) : -1
    cap = done === 0 ? 'Start here' : 'Your next lesson'
    title = next.label
    blurb = LESSON_BLURBS[next.id]
    meta = course
      ? `Course ${course.number}: ${course.title} · Lesson ${index + 1} of ${course.lessons.length}`
      : null
    action = done === 0 ? 'Start the first lesson' : 'Continue learning'
    to = lessonHref(next.track, next.id)
  } else if (lockedAhead > 0) {
    cap = 'Free lessons complete'
    title = 'Sign in to keep going'
    blurb = `You have completed every free lesson. Sign in to unlock the other ${lockedAhead} and save your progress.`
    action = 'Sign in'
    to = '/login'
  } else {
    cap = 'Course complete'
    title = 'You finished all the lessons'
    blurb = 'Now put it to work. Rebuild a published result in a guided project.'
    action = 'Build a project'
    to = '/projects'
  }

  return (
    <section className="learn-next" aria-labelledby="learn-next-title">
      <div className="learn-next-main">
        <p className="learn-next-cap">{cap}</p>
        <h2 id="learn-next-title" className="learn-next-title">{title}</h2>
        {meta && <p className="learn-next-meta">{meta}</p>}
        {blurb && <p className="learn-next-blurb">{blurb}</p>}
        <div className="learn-next-actions">
          <Link to={to} className="learn-btn learn-btn--primary">
            {action} <ArrowRight size={15} aria-hidden="true" />
          </Link>
          {!user && next && (
            <Link to="/login" className="learn-btn learn-btn--quiet">Sign in to save progress</Link>
          )}
        </div>
      </div>

      <div className="learn-next-progress">
        <p className="learn-next-cap">Your progress</p>
        <p className="learn-next-count">
          <strong>{done}</strong> of {reachable} lessons complete
        </p>
        <span
          className="learn-meter"
          role="progressbar"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={reachable}
          aria-label={`${done} of ${reachable} lessons complete`}
        >
          <span className="learn-meter-fill" style={{ width: `${pct}%` }} />
        </span>
        <p className="learn-next-note">
          {user
            ? 'Saved to your account, on every device.'
            : `All ${total} lessons are free to read. Sign in to save your progress.`}
        </p>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE COURSE
═══════════════════════════════════════════════════════════════════════ */

function CoursePanel({ course, completed, isReachable, onNextCourse }) {
  const lessons = courseLessons(course)
  const position = COURSES.indexOf(course)
  const following = COURSES[position + 1]
  const upNext = lessons.find((l) => isReachable(l.id) && !completed.has(l.id))?.id

  return (
    <div className="learn-panel">
      <div className="learn-panel-head">
        <div>
          <p className="learn-panel-num">
            Course {course.number} · {lessons.length} lessons · {spanLabel(course)}
          </p>
          <h3 className="learn-panel-title">{course.title}</h3>
          <p className="learn-panel-sub">{course.subtitle}</p>
          <p className="learn-panel-intro">{course.intro}</p>
        </div>
        <dl className="learn-panel-facts">
          <div>
            <dt>Before you start</dt>
            <dd>{course.needs}</dd>
          </div>
          <div>
            <dt>By the end</dt>
            <dd>{course.after}</dd>
          </div>
        </dl>
      </div>

      <ol className="learn-lessons">
        {lessons.map((lesson, i) => {
          const done = completed.has(lesson.id)
          const locked = !isReachable(lesson.id)
          const next = lesson.id === upNext
          const state = done ? 'is-done' : locked ? 'is-locked' : next ? 'is-next' : ''
          const level = LEVELS[lesson.level]
          return (
            <li key={lesson.id}>
              <Link
                to={locked ? '/login' : lessonHref(lesson.track, lesson.id)}
                className={`learn-lesson ${state}`}
                // The track colour rides on the row rather than the panel: a
                // course spans levels, so the hue has to change down the list.
                style={{ '--_track-color': lesson.track.color, '--_track-rgb': lesson.track.rgb }}
                aria-label={
                  locked
                    ? `${lesson.label}, sign in to unlock`
                    : `${lesson.label}, level ${level.part}${done ? ', complete' : next ? ', up next' : ''}`
                }
              >
                <span className="learn-lesson-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="learn-lesson-mark" aria-hidden="true">
                  {/* createElement, not <Icon />: lessonIcon() picks the component
                      at render time, which the lint rule against components
                      created during render would otherwise flag. */}
                  {done ? <Check size={14} /> : locked ? <Lock size={13} /> : createElement(lessonIcon(lesson.id), { size: 15 })}
                </span>
                <span className="learn-lesson-text">
                  <span className="learn-lesson-title">
                    {lesson.label}
                    <span className="learn-lesson-level" aria-hidden="true">Level {level.part}</span>
                  </span>
                  <span className="learn-lesson-blurb">{LESSON_BLURBS[lesson.id]}</span>
                </span>
                <span className="learn-lesson-state">
                  {done ? 'Complete' : locked ? 'Sign in' : next ? 'Up next' : ''}
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </Link>
            </li>
          )
        })}
      </ol>

      <div className="learn-panel-foot">
        <p>
          <span className="learn-panel-foot-cap">Finish with a project</span>
          {course.capstoneTitle}
        </p>
        <Link to={`/projects/${course.capstone}`} className="learn-btn learn-btn--quiet">
          Open the project <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {following && (
        <div className="learn-panel-foot learn-panel-foot--next">
          <p>
            <span className="learn-panel-foot-cap">Up after this course</span>
            Course {following.number}: {following.title}
          </p>
          <button type="button" className="learn-btn learn-btn--quiet" onClick={() => onNextCourse(following.key)}>
            See Course {following.number} <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
