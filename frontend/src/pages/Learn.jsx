import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Hammer, Lock, X } from 'lucide-react'
import ContentSearch from '../components/ContentSearch.jsx'
import { tokenize, matches, resultLabel } from '../lib/contentSearch.js'
import { TRACKS } from '../lib/lessons.js'
import { opensLesson, useEntitlements } from '../lib/entitlements.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { PASS_MARK } from '../lib/progress.js'
import { useCompleted } from '../lib/useCompleted.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { LEVELS, LESSON_BLURBS } from '../lib/learningPath.js'
import { COURSES, courseFor, courseLessons, courseSpan, courseProgress } from '../lib/courses.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import CourseArt from '../components/CourseArt.jsx'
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
 *   3. What is in it?      A grid of course cards. Each card carries a drawn
 *                          figure of its subject, its level span, a strip with
 *                          one segment per lesson in that lesson's level colour,
 *                          and the reader's progress. Clicking one opens the
 *                          course in a dialog: what it assumes, what it leaves
 *                          you able to do, every topic with its state, and the
 *                          capstone project.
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
 * The open course lives in `?course=`, so a course dialog can be linked to.
 * Without it no dialog is open, and the card holding the reader's next lesson
 * is marked "Continue here" instead. A stale `?level=` link still works: it
 * opens the first course that teaches at that level.
 */

const COURSE_KEYS = new Set(COURSES.map((c) => c.key))
const PASS_PERCENT = Math.round(PASS_MARK * 100)
const lessonHref = (track, id) => `${track.linkPrefix}${id}${track.suffix || ''}`

/**
 * Every lesson on the course, flattened once, with the course it belongs to
 * and its blurb alongside. Searching the roster is what a reader actually
 * wants from this page: "where is Grover" has a lesson for an answer, not a
 * course, so a query swaps the course grid for these rows.
 */
const SEARCHABLE_LESSONS = COURSES.flatMap((course) =>
  courseLessons(course).map((lesson) => ({
    ...lesson,
    course,
    blurb: LESSON_BLURBS[lesson.id] ?? '',
  })),
)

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
  const cardRefs = useRef({})
  const [query, setQuery] = useState('')

  const found = useMemo(() => {
    const tokens = tokenize(query)
    if (!tokens.length) return null
    return SEARCHABLE_LESSONS.filter((l) =>
      matches(tokens, l.label, l.blurb, l.course.title, l.course.short, l.track?.label),
    )
  }, [query])

  // The page is behind sign-in; what a lesson needs past that is the
  // paywall's (0017). Until the plan has loaded nothing is drawn locked, since
  // the lesson route is what refuses and a padlock that vanishes a moment
  // later on a Pro account is the worse flash.
  const { ent } = useEntitlements(user)
  const isReachable = (id) => opensLesson(ent, id) !== false
  const progress = curriculumProgress(completed, { signedIn: Boolean(user), canOpen: isReachable })

  const asked = params.get('course')
  const legacy = params.get('level')
  const openKey =
    (asked && COURSE_KEYS.has(asked) && asked) ||
    (legacy && courseForLevel(legacy)?.key) ||
    null
  const open = openKey ? COURSES.find((c) => c.key === openKey) : null
  const nextCourseKey = progress.next ? courseFor(progress.next.id)?.key : null

  const openCourse = (key) => setParams({ course: key }, { replace: true })
  const closeCourse = useCallback(() => {
    // Focus goes back to the card that opened the dialog, so a keyboard
    // reader lands where they left off rather than at the top of the page.
    const key = openKey
    setParams({}, { replace: true })
    if (key) requestAnimationFrame(() => cardRefs.current[key]?.focus())
  }, [openKey, setParams])

  return (
    <div className="learn-page">
      <header className="learn-masthead">
        <div className="learn-masthead-top">
          <div>
            <p className="learn-eyebrow">Learn</p>
            <h1 className="learn-title">{COURSES.length} courses, from one qubit to open research</h1>
          </div>
          <p className="learn-standfirst">
            {progress.total} lessons, grouped by subject rather than by difficulty.
            Each course follows one idea to its edge, mixes reading with a lab you
            can change, and ends in a project you build yourself. Open a course to
            see its topics.
          </p>
        </div>

        <nav className="learn-contents" aria-label="Open a course">
          <span className="learn-contents-cap">Contents</span>
          {COURSES.map((c) => (
            <button key={c.key} type="button" onClick={() => openCourse(c.key)}>
              {c.number} · {c.short}
            </button>
          ))}
        </nav>
      </header>

      <NextStep progress={progress} user={user} known={progressKnown} completed={completed} />

      <section className="learn-courses" aria-labelledby="learn-courses-title">
        <div className="learn-courses-head">
          <h2 id="learn-courses-title" className="learn-courses-title">
            {found ? 'Lessons' : 'The courses'}
          </h2>
          <LevelKey />
        </div>

        <ContentSearch
          className="learn-search"
          value={query}
          onChange={setQuery}
          placeholder="Search lessons"
          label="Search lessons by name or subject"
          resultText={resultLabel(found?.length ?? 0, 'lesson')}
        />

        {found ? (
          <LessonResults
            lessons={found}
            completed={completed}
            isReachable={isReachable}
            onClear={() => setQuery('')}
          />
        ) : (
          <ul className="learn-course-grid">
            {COURSES.map((c) => (
              <li key={c.key}>
                <CourseCard
                  course={c}
                  completed={completed}
                  isReachable={isReachable}
                  known={progressKnown}
                  current={c.key === nextCourseKey}
                  next={c.key === nextCourseKey ? progress.next : null}
                  onOpen={() => openCourse(c.key)}
                  buttonRef={(el) => { cardRefs.current[c.key] = el }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="learn-how" aria-labelledby="learn-how-title">
        <h2 id="learn-how-title" className="learn-how-title">Inside a lesson</h2>
        <ol className="learn-steps">
          <li>
            <span className="learn-step-num" aria-hidden="true">1</span>
            <strong>Read the idea.</strong>{' '}
            Short sections with figures and the maths you need, explained as you go.
          </li>
          <li>
            <span className="learn-step-num" aria-hidden="true">2</span>
            <strong>Change the lab.</strong>{' '}
            Move a gate or a setting and watch the state respond before you are told why.
          </li>
          <li>
            <span className="learn-step-num" aria-hidden="true">3</span>
            <strong>Pass the check.</strong>{' '}
            Score {PASS_PERCENT}% to complete the lesson. Research lessons have no quiz
            and complete when you read to the end.
          </li>
        </ol>
      </section>

      {open && (
        <CourseDialog
          key={open.key}
          course={open}
          completed={completed}
          isReachable={isReachable}
          onClose={closeCourse}
          onSwitch={openCourse}
        />
      )}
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
function NextStep({ progress, user, known, completed }) {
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
    title = 'Go Pro to keep going'
    blurb = `You have completed every lesson you have open. Go Pro, or unlock a course with credits, to open the other ${lockedAhead}.`
    action = 'See plans'
    to = '/pricing'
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
        {/* The whole curriculum as one strip: a segment per lesson in course
            order, grouped by course, coloured by level, solid once done. The
            cards below use the same strip for one course each. */}
        <span
          className="learn-all-strip"
          role="progressbar"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={reachable}
          aria-label={`${done} of ${reachable} lessons complete`}
        >
          {COURSES.map((c) => (
            <span key={c.key} className="learn-all-course" title={`Course ${c.number}: ${c.title}`}>
              {courseLessons(c).map((l) => (
                <span
                  key={l.id}
                  className={`learn-card-seg${completed.has(l.id) ? ' is-done' : ''}`}
                  style={{ '--_track-color': l.track?.color }}
                />
              ))}
            </span>
          ))}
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
   THE COURSE CARDS
═══════════════════════════════════════════════════════════════════════ */

/**
 * Search results: the matching lessons as a flat list, in roster order.
 *
 * Flat rather than regrouped under their courses, because the reader has
 * told us what they are looking for and the course is now context rather
 * than structure. Each row still names its course and level, so a match
 * found this way can be placed in the syllabus without going back.
 *
 * A locked lesson renders as a row with a padlock rather than being dropped:
 * "it exists and you cannot open it yet" is a different answer from "it does
 * not exist", and hiding it makes the search look broken.
 */
function LessonResults({ lessons, completed, isReachable, onClear }) {
  if (!lessons.length) {
    return (
      <div className="learn-empty">
        <p className="learn-empty-line">No lesson matches that.</p>
        <button type="button" className="learn-btn" onClick={onClear}>
          Clear search
        </button>
      </div>
    )
  }

  return (
    <ul className="learn-results">
      {lessons.map((lesson) => {
        const done = completed.has(lesson.id)
        const open = isReachable(lesson.id)
        const Icon = lessonIcon(lesson.id)
        const body = (
          <>
            <span className="learn-result-icon" aria-hidden="true">
              {Icon ? createElement(Icon, { size: 16 }) : null}
            </span>
            <span className="learn-result-text">
              <span className="learn-result-title">
                {lesson.label}
                {done ? <span className="sr-only"> (complete)</span> : null}
              </span>
              {lesson.blurb ? (
                <span className="learn-result-blurb">{lesson.blurb}</span>
              ) : null}
              <span className="learn-result-meta">
                Course {lesson.course.number} · {lesson.course.short}
                {lesson.level ? ` · ${LEVELS[lesson.level].part}` : ''}
              </span>
            </span>
            <span className="learn-result-mark" aria-hidden="true">
              {done ? <Check size={15} /> : open ? <ArrowRight size={15} /> : <Lock size={14} />}
            </span>
          </>
        )

        return (
          <li
            key={lesson.id}
            className={`learn-result${done ? ' is-done' : ''}${open ? '' : ' is-locked'}`}
            style={{ '--_track-color': lesson.track?.color }}
          >
            {open ? (
              <Link className="learn-result-hit" to={lessonHref(lesson.track, lesson.id)}>
                {body}
              </Link>
            ) : (
              <span className="learn-result-hit">{body}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * What the coloured segments on each card mean. Hue is difficulty everywhere
 * in the app, so the key names the levels and nothing else.
 */
function LevelKey() {
  return (
    <ul className="learn-level-key" aria-label="Lesson levels">
      <li className="learn-level-key-cap">Lesson level</li>
      {TRACKS.map((t) => (
        <li key={t.key} style={{ '--_track-color': t.color }}>
          <span className="learn-level-swatch" aria-hidden="true" />
          {LEVELS[t.key].part}
        </li>
      ))}
    </ul>
  )
}

/** How many topic names a card lists before it says "and N more". */
const TOPICS_ON_CARD = 4

/**
 * One course as a catalogue entry: a captioned figure of its subject, the
 * number and title billed like a lineup, the topics it covers, and a strip
 * with one segment per lesson in that lesson's level colour, solid once done.
 *
 * The card holding the reader's next lesson ends in a cobalt bar naming that
 * lesson, the one place a cobalt ground is used ("what next"). A finished
 * course has its title struck, the app's mark for done.
 */
function CourseCard({ course, completed, isReachable, known, current, next, onOpen, buttonRef }) {
  const lessons = courseLessons(course)
  const stats = courseProgress(course, completed, { isReachable })
  const finished = known && stats.done === stats.reachable && stats.done > 0
  const state = finished ? ' is-complete' : current ? ' is-current' : ''
  const more = lessons.length - TOPICS_ON_CARD
  const nextIndex = next ? course.lessons.indexOf(next.id) : -1

  return (
    <button
      type="button"
      ref={buttonRef}
      className={`learn-course-card${state}`}
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Course ${course.number}: ${course.title}. ${stats.total} lessons, ${spanLabel(course)}.${
        known ? ` ${stats.done} of ${stats.total} complete.` : ''
      } Show topics`}
    >
      <span className="learn-card-figure">
        <span className="learn-card-art">
          <CourseArt course={course} />
        </span>
        <span className="learn-card-caption">
          <span className="learn-card-fig">Fig. {course.number}</span> {course.figure}
        </span>
      </span>

      <span className="learn-card-body">
        <span className="learn-card-head">
          <span className="learn-card-number" aria-hidden="true">
            {String(course.number).padStart(2, '0')}
          </span>
          <span className="learn-card-titles">
            <span className="learn-card-title">
              {course.title}
              {finished && <span className="learn-sr"> (complete)</span>}
            </span>
            <span className="learn-card-sub">{course.subtitle}</span>
          </span>
        </span>

        <span className="learn-card-topics">
          {/* Every topic is rendered; past TOPICS_ON_CARD they are hidden by CSS
              except on the full-width card, which has room for all of them. */}
          {lessons.map((l, i) => (
            <span
              key={l.id}
              className={`learn-card-topic${completed.has(l.id) ? ' is-done' : ''}${
                i >= TOPICS_ON_CARD ? ' is-extra' : ''
              }`}
            >
              {l.label}
            </span>
          ))}
          {more > 0 && <span className="learn-card-more">and {more} more</span>}
        </span>

        <span className="learn-card-strip" aria-hidden="true">
          {lessons.map((l) => (
            <span
              key={l.id}
              className={`learn-card-seg${completed.has(l.id) ? ' is-done' : ''}`}
              style={{ '--_track-color': l.track?.color }}
            />
          ))}
        </span>
      </span>

      {/* The bar is one line on every card, so the cobalt "up next" bar on the
          current course does not push its row out of line. */}
      {current && next ? (
        <span className="learn-card-bar is-next">
          <span>
            <span className="learn-card-bar-cap">Up next</span> {next.label}
          </span>
          <span>{nextIndex + 1} of {lessons.length}</span>
        </span>
      ) : (
        <span className="learn-card-bar">
          <span>{stats.total} lessons · {spanLabel(course)}</span>
          <span className="learn-card-count">
            {!known ? ' ' : finished ? `Complete · ${stats.done}/${stats.total}` : `${stats.done}/${stats.total}`}
          </span>
        </span>
      )}
    </button>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE COURSE, IN A DIALOG
═══════════════════════════════════════════════════════════════════════ */

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * The course opened over the page. It is a real modal: the page behind stops
 * scrolling, Escape and the scrim close it, Tab stays inside, and focus starts
 * on the close button and returns to the card afterwards (the caller does
 * that, since it owns the cards).
 */
function CourseDialog({ course, completed, isReachable, onClose, onSwitch }) {
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const lessons = courseLessons(course)
  const position = COURSES.indexOf(course)
  const previous = COURSES[position - 1]
  const following = COURSES[position + 1]
  const stats = courseProgress(course, completed, { isReachable })
  const upNextLesson = stats.next
  const upNext = upNextLesson?.id
  const titleId = `learn-course-${course.key}-title`

  useEffect(() => {
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => { document.body.style.overflow = overflow }
  }, [])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  let action
  if (stats.done === 0 && upNextLesson) {
    action = { label: 'Start the course', to: lessonHref(upNextLesson.track, upNextLesson.id) }
  } else if (upNextLesson) {
    action = { label: `Continue: ${upNextLesson.label}`, to: lessonHref(upNextLesson.track, upNextLesson.id) }
  } else {
    action = { label: 'Build the project', to: `/projects/${course.capstone}` }
  }

  return createPortal(
    <div className="learn-dialog-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className="learn-dialog learn-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="learn-dialog-head">
          <div className="learn-dialog-art" aria-hidden="true">
            <CourseArt course={course} />
          </div>
          <div className="learn-dialog-intro">
            <p className="learn-panel-num">
              Course {course.number} · {lessons.length} lessons · {spanLabel(course)}
            </p>
            <h2 id={titleId} className="learn-panel-title">{course.title}</h2>
            <p className="learn-panel-sub">{course.subtitle}</p>
            <div className="learn-dialog-progress">
              <span
                className="learn-all-course"
                role="progressbar"
                aria-valuenow={stats.done}
                aria-valuemin={0}
                aria-valuemax={stats.total}
                aria-label={`${stats.done} of ${stats.total} lessons complete`}
              >
                {lessons.map((l) => (
                  <span
                    key={l.id}
                    className={`learn-card-seg${completed.has(l.id) ? ' is-done' : ''}`}
                    style={{ '--_track-color': l.track?.color }}
                  />
                ))}
              </span>
              <span>{stats.done} of {stats.total} complete</span>
            </div>
            <Link to={action.to} className="learn-btn learn-btn--primary learn-dialog-go">
              {action.label} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="learn-dialog-close"
            onClick={onClose}
            aria-label="Close course"
          >
            <X size={18} />
          </button>
        </header>

        <div className="learn-dialog-scroll">
          <div className="learn-dialog-about">
            <p className="learn-panel-intro">{course.intro}</p>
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

          <h3 className="learn-dialog-cap">Topics in this course</h3>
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
                    to={lessonHref(lesson.track, lesson.id)}
                    className={`learn-lesson ${state}`}
                    // The track colour rides on the row rather than the panel: a
                    // course spans levels, so the hue has to change down the list.
                    style={{ '--_track-color': lesson.track.color, '--_track-rgb': lesson.track.rgb }}
                    aria-label={
                      locked
                        ? `${lesson.label}, part of Pro`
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
                      {done ? 'Complete' : locked ? 'Pro' : next ? 'Up next' : ''}
                      <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>

          <div className="learn-panel-foot">
            <p>
              <span className="learn-panel-foot-cap">
                <Hammer size={12} aria-hidden="true" /> Finish with a project
              </span>
              {course.capstoneTitle}
            </p>
            <Link to={`/projects/${course.capstone}`} className="learn-btn learn-btn--quiet">
              Open the project <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <nav className="learn-dialog-nav" aria-label="Other courses">
          {previous ? (
            <button type="button" className="learn-btn learn-btn--quiet" onClick={() => onSwitch(previous.key)}>
              <ArrowLeft size={14} aria-hidden="true" /> Course {previous.number}
            </button>
          ) : <span />}
          {following && (
            <button type="button" className="learn-btn learn-btn--quiet" onClick={() => onSwitch(following.key)}>
              Course {following.number}: {following.title} <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </nav>
      </div>
    </div>,
    document.body
  )
}
