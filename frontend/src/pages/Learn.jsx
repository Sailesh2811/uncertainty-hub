import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDialog } from '../lib/useDialog.js'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Atom, BookOpen, Check, Clock, Hammer, Lock, Orbit, Snowflake, X } from 'lucide-react'
import ContentSearch from '../components/ContentSearch.jsx'
import { tokenize, matches, resultLabel } from '../lib/contentSearch.js'
import { TRACKS } from '../lib/lessons.js'
import { opensLab, opensLesson, unlockContent, useEntitlements } from '../lib/entitlements.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { PASS_MARK } from '../lib/progress.js'
import { useCompleted } from '../lib/useCompleted.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { LEVELS, LESSON_BLURBS } from '../lib/learningPath.js'
import {
  COURSES,
  SECTIONS,
  courseBilling,
  courseFor,
  courseNumber,
  courseTag,
  courseLessons,
  courseOutline,
  coursesIn,
  courseSpan,
  courseProgress,
} from '../lib/courses.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import CourseArt from '../components/CourseArt.jsx'
import { chapterPagesFor, chapterPagePath } from '../components/chapters/chapterPages.js'
import { getLessonPosition } from '../lib/lastRead.js'
import { READING_MINUTES } from '../lib/lessonMeta.js'
import Paywall from '../components/Paywall.jsx'
import CurriculumNotice from '../components/CurriculumNotice.jsx'
import Shelf from '../components/Shelf.jsx'
import FilterChips from '../components/FilterChips.jsx'
import { HARDWARE_LABS } from '../lib/hardwareLabs.js'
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
 * The grid follows lib/courses.js in three sections (Foundations, Quantum
 * technologies, Specialisations). Since 2026-10-31 the page never prints the
 * source curriculum's codes, semesters, L:T:P or credits: a course is its
 * number in the list, its name and its kind. CurriculumNotice is the one
 * place the source curriculum is named, once, to accounts that predate the
 * reorganisation. The levels have not gone
 * anywhere: they are still the difficulty ladder, still the key the server
 * files content under, and each lesson row wears its own level badge.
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

/** The course that lists a lesson id, written or planned. */
const outlineOwner = (id) => COURSES.find((c) => c.outline.includes(id)) ?? null
const PASS_PERCENT = Math.round(PASS_MARK * 100)
const lessonHref = (track, id) => `${track.linkPrefix}${id}${track.suffix || ''}`

/* Where a lesson was left on this device, so a row and "Continue" open it
   there rather than at its cover. A lesson already complete opens at the top:
   going back to it is a re-read, not a resume. */
function lessonPosition(id) {
  const pages = chapterPagesFor(id)
  const pos = getLessonPosition(id)
  if (!pages || !pos || pos.pageIndex <= 0 || pos.pageIndex >= pages.length) return null
  return { page: pos.pageIndex, of: pages.length, path: chapterPagePath(id, pages[pos.pageIndex]) }
}

/* "4 pages of reading, about 35 minutes", from the page list (less the
   practice page) and lib/lessonMeta.js. */
function lessonLength(id) {
  const pages = chapterPagesFor(id)
  const reading = pages ? pages.filter((p) => !p.practice).length : 0
  const minutes = READING_MINUTES[id]
  return [
    reading ? `${reading} ${reading === 1 ? 'page' : 'pages'}` : null,
    minutes ? `about ${minutes} min` : null,
  ].filter(Boolean).join(' · ')
}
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
  return COURSES.find((c) => !c.prelude && courseSpan(c).includes(levelKey)) ?? null
}

const EMPTY = new Set()

const LAB_ICONS = { superconducting: Snowflake, 'trapped-ion': Orbit, 'neutral-atom': Atom }

/**
 * A persistent left rail listing everything on the page: each section, the
 * courses under it, and the 3D labs. A section title reveals the whole page
 * (so a filtered view does not hide the target) and scrolls to it; a course
 * opens its dialog, the same action as its card.
 */
function LearnSidebar({ onOpenCourse, onReveal }) {
  const go = (id) => {
    onReveal()
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
  return (
    <aside className="learn-sidebar" aria-label="On this page">
      <p className="learn-sidebar-cap">On this page</p>
      <nav className="learn-sidebar-nav">
        {SECTIONS.map((section) => (
          <div key={section.key} className="learn-sidebar-group">
            <button
              type="button"
              className="learn-sidebar-section"
              onClick={() => go(`learn-section-${section.key}`)}
              aria-label={`Jump to ${section.title}`}
            >
              {section.title}
            </button>
            <ul className="learn-sidebar-list">
              {coursesIn(section.key).map((c) => (
                <li key={c.key}>
                  <button type="button" className="learn-sidebar-item" onClick={() => onOpenCourse(c.key)}>
                    <span className="learn-sidebar-num">{courseNumber(c)}</span>
                    <span className="learn-sidebar-name">{c.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="learn-sidebar-group">
          <button type="button" className="learn-sidebar-section" onClick={() => go('learn-labs')} aria-label="Jump to 3D labs">
            3D labs
          </button>
          <ul className="learn-sidebar-list">
            {HARDWARE_LABS.map((lab) => (
              <li key={lab.key}>
                <Link className="learn-sidebar-item" to={`/labs/${lab.key}`}>
                  <span className="learn-sidebar-name">{lab.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </aside>
  )
}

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
  // 'all', a section key as a string, or 'labs'.
  const [show, setShow] = useState('all')
  const sectionOn = (key) => show === 'all' || show === String(key)

  const found = useMemo(() => {
    const tokens = tokenize(query)
    if (!tokens.length) return null
    return SEARCHABLE_LESSONS.filter((l) =>
      (show === 'all' || show === 'labs' || String(l.course.semester) === show) &&
      matches(tokens, l.label, l.blurb, l.course.title, l.course.short, l.track?.label),
    )
  }, [query, show])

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
    // Focus goes back to the card for the course that was open, so a keyboard
    // reader lands where they left off rather than at the top of the page.
    // useDialog returns focus to the opener first; this runs a frame later
    // and wins when the reader moved to another course inside the dialog.
    const key = openKey
    setParams({}, { replace: true })
    if (key) requestAnimationFrame(() => cardRefs.current[key]?.focus())
  }, [openKey, setParams])

  return (
    <div className="learn-page">
      <header className="learn-masthead">
        <div className="learn-masthead-top">
          <div>
            <p className="learn-eyebrow">{COURSES.length} courses · {progress.total} lessons</p>
            <h1 className="learn-title">Quantum Technologies</h1>
          </div>
          <p className="learn-standfirst">
            From the mathematics underneath to sensing, materials, computing and
            communication. Start with the foundations, then go deeper in a
            specialisation. Open a course to see what it covers, its lessons and
            the books to read alongside it.
          </p>
        </div>
      </header>

      <div className="learn-shell">
        <LearnSidebar onOpenCourse={openCourse} onReveal={() => setShow('all')} />

        <div className="learn-main">
      <NextStep progress={progress} user={user} known={progressKnown} completed={completed} isReachable={isReachable} />

      <CurriculumNotice user={user} />

      <FilterChips
        className="learn-filter"
        label="Show part of the page"
        value={show}
        onChange={setShow}
        options={[
          { key: 'all', label: 'All' },
          ...SECTIONS.map((section) => ({
            key: String(section.key),
            label: section.title,
            count: coursesIn(section.key).length,
          })),
          { key: 'labs', label: '3D labs', count: HARDWARE_LABS.length },
        ]}
      />

      {show !== 'labs' && (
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
            <div className="learn-sections">
              {SECTIONS.filter((section) => sectionOn(section.key)).map((section) => {
                const courses = coursesIn(section.key)
                return (
                  <section
                    key={section.key}
                    className="learn-section"
                    aria-labelledby={`learn-section-${section.key}`}
                  >
                    <header className="learn-section-head">
                      <h3 id={`learn-section-${section.key}`} className="learn-section-title">{section.title}</h3>
                      <p className="learn-section-blurb">{section.blurb}</p>
                    </header>
                    {courses.length > 0 && (
                      <ul className="learn-course-grid">
                        {courses.map((c) => (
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
                )
              })}
            </div>
          )}
        </section>
      )}

      {(show === 'all' || show === 'labs') && (
        <Shelf
          id="learn-labs"
          title="3D hardware labs"
          blurb="Take a real quantum computer apart in 3D, from the whole machine down to the qubit, and run the physics that makes it work."
          items={HARDWARE_LABS.map((lab) => ({
            key: lab.key,
            to: `/labs/${lab.key}`,
            name: lab.name,
            tag: lab.tag,
            summary: lab.scale,
            icon: LAB_ICONS[lab.key],
            locked: opensLab(ent, lab.key) === false,
          }))}
          more={{ to: '/labs', label: 'All labs and how they compare' }}
        />
      )}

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
            Score {PASS_PERCENT}% or more to complete the lesson. Research lessons have no quiz
            and complete when you read to the end. A completed lesson&apos;s questions come
            back in your daily review, and count as mastered once you answer them right
            on two separate days.
          </li>
        </ol>
      </section>
        </div>
      </div>

      {open && (
        <CourseDialog
          key={open.key}
          course={open}
          completed={completed}
          isReachable={isReachable}
          ent={ent}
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
function NextStep({ progress, user, known, completed, isReachable }) {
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
  // The strip draws every lesson; a locked one gets a hatch so "not done"
  // and "not open" do not look the same.
  const isLocked = (id) => !isReachable(id)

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
      ? `${courseTag(course)}: ${course.title} · Lesson ${index + 1} of ${course.lessons.length}`
      : null
    action = done === 0 ? 'Start the first lesson' : 'Continue learning'
    to = lessonPosition(next.id)?.path ?? lessonHref(next.track, next.id)
  } else if (lockedAhead > 0) {
    // Straight to the first locked course's dialog, where the unlock is.
    const locked = COURSES.find((c) => c.lessons.some((id) => !completed.has(id) && isLocked(id)))
    cap = 'Open lessons complete'
    title = 'Unlock the next course'
    blurb = `You have completed every lesson you have open. Go Pro, or unlock a course with credits, to open the other ${lockedAhead}.`
    action = locked ? `Unlock ${locked.title}` : 'See plans and prices'
    to = locked ? `/learn?course=${locked.key}` : '/pricing'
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
          <Link to={to} className="btn-primary btn-lg">
            {action} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="learn-next-progress">
        <p className="learn-next-cap">Your progress</p>
        <p className="learn-next-count">
          <strong>{done}</strong> of {reachable} {lockedAhead > 0 ? 'open ' : ''}lessons complete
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
          {COURSES.filter((c) => c.lessons.length).map((c) => (
            <span key={c.key} className="learn-all-course" title={`${courseTag(c)}: ${c.title}`}>
              {courseLessons(c).map((l) => (
                <span
                  key={l.id}
                  className={`learn-card-seg${completed.has(l.id) ? ' is-done' : isLocked(l.id) ? ' is-locked' : ''}`}
                  style={{ '--_track-color': l.track?.color }}
                />
              ))}
            </span>
          ))}
        </span>
        <p className="learn-strip-key" aria-hidden="true">
          <span><span className="learn-card-seg is-done learn-key-seg" /> Complete</span>
          <span><span className="learn-card-seg learn-key-seg" /> Not yet</span>
          {lockedAhead > 0 && <span><span className="learn-card-seg is-locked learn-key-seg" /> Locked</span>}
        </p>

        <p className="learn-next-note">
          {!user
            ? `Sign in to save your progress across all ${total} lessons.`
            : lockedAhead > 0
              ? `${lockedAhead} more ${lockedAhead === 1 ? 'lesson opens' : 'lessons open'} with Pro or a course unlock. Progress is saved to your account.`
              : 'Saved to your account, on every device.'}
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
                {lesson.course.short}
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
  const outline = courseOutline(course)
  const stats = courseProgress(course, completed, { isReachable })
  // A course with lessons still in preparation is never struck as complete.
  const finished = known && stats.planned === 0 && stats.done === stats.reachable && stats.done > 0
  const state = finished ? ' is-complete' : current ? ' is-current' : ''
  const more = outline.length - TOPICS_ON_CARD
  const span = spanLabel(course)
  const counts = [
    stats.total ? `${stats.total} ${stats.total === 1 ? 'lesson' : 'lessons'}` : null,
    stats.planned ? `${stats.planned} in preparation` : null,
  ].filter(Boolean).join(', ')
  const nextIndex = next ? course.lessons.indexOf(next.id) : -1
  const locked = stats.total - stats.reachable
  const lockedNote = locked === 0 ? '' : locked === stats.total ? 'Locked' : `${locked} locked`

  return (
    <button
      type="button"
      ref={buttonRef}
      data-course={course.key}
      className={`learn-course-card${state}`}
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`${courseTag(course)}: ${course.title}. ${counts}${span ? `, ${span}` : ''}.${
        known ? ` ${stats.done} of ${stats.total} complete.` : ''
      }${lockedNote ? ` ${lockedNote}.` : ''} Show topics`}
    >
      <span className="learn-card-figure">
        <span className="learn-card-art">
          <CourseArt course={course} />
        </span>
        <span className="learn-card-caption">
          <span className="learn-card-fig">{courseTag(course)}</span> {course.figure}
        </span>
      </span>

      <span className="learn-card-body">
        <span className="learn-card-head">
          <span className="learn-card-number" aria-hidden="true">
            {courseNumber(course)}
          </span>
          <span className="learn-card-titles">
            <span className="learn-card-title">
              {course.title}
              {finished && <span className="sr-only"> (complete)</span>}
            </span>
            <span className="learn-card-sub">{course.subtitle}</span>
            <span className="learn-card-billing">{courseBilling(course)}</span>
          </span>
        </span>

        <span className="learn-card-topics">
          {/* Every topic is rendered; past TOPICS_ON_CARD they are hidden by CSS
              except on the full-width card, which has room for all of them. */}
          {outline.map((l, i) => (
            <span
              key={l.id}
              className={`learn-card-topic${completed.has(l.id) ? ' is-done' : ''}${
                l.planned ? ' is-planned' : ''
              }${i >= TOPICS_ON_CARD ? ' is-extra' : ''}`}
            >
              {l.label}
              {completed.has(l.id) && <span className="sr-only"> (complete)</span>}
              {l.planned && <span className="sr-only"> (in preparation)</span>}
            </span>
          ))}
          {more > 0 && <span className="learn-card-more">and {more} more</span>}
        </span>

        <span className="learn-card-strip" aria-hidden="true">
          {outline.map((l) => (
            <span
              key={l.id}
              className={`learn-card-seg${
                l.planned ? ' is-planned' : completed.has(l.id) ? ' is-done' : !isReachable(l.id) ? ' is-locked' : ''
              }`}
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
          <span>{stats.total ? `${counts}${span ? ` · ${span}` : ''}` : 'In preparation'}</span>
          <span className="learn-card-count">
            {lockedNote && (
              <span className="learn-card-locked">
                <Lock size={11} aria-hidden="true" /> {lockedNote}
                {known && ' · '}
              </span>
            )}
            {!known || !stats.total ? ' ' : finished ? `Complete · ${stats.done}/${stats.total}` : `${stats.done}/${stats.total}`}
          </span>
        </span>
      )}
    </button>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE COURSE, IN A DIALOG
═══════════════════════════════════════════════════════════════════════ */

/**
 * A course unlocked with credits is open for a set time (0019). Say until
 * when, and let the reader add another period before it runs out: the server
 * extends from the current end date, so nothing is lost by buying early.
 */
function CourseAccess({ course, ent }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const until = new Date(ent.expires.course[course.key])
  const price = ent.prices?.course
  const days = ent.access_days?.course
  const short = price != null && (ent.balance ?? 0) < price

  async function extend() {
    setBusy(true)
    setError(null)
    try {
      await unlockContent('course', course.key)
    } catch (err) {
      const detail = err?.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'Could not extend this just now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="learn-dialog-access">
      <p>
        Open until <strong>{until.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.
        {short && <> You have {(ent.balance ?? 0).toLocaleString('en-IN')} credits.</>}
      </p>
      {price != null && days && (
        <button type="button" className="btn-secondary btn-sm" onClick={extend} disabled={busy || short}>
          {busy ? 'Extending…' : `Add ${days} days for ${price.toLocaleString('en-IN')} credits`}
        </button>
      )}
      {error && <p className="learn-dialog-access-error" role="alert">{error}</p>}
    </div>
  )
}

/**
 * The course opened over the page. It is a real modal: the page behind stops
 * scrolling, Escape and the scrim close it, Tab stays inside, and focus starts
 * on the close button and returns to the card afterwards (the caller does
 * that, since it owns the cards).
 */
function CourseDialog({ course, completed, isReachable, ent, onClose, onSwitch }) {
  const panelRef = useRef(null)
  const lessons = courseLessons(course)
  const outline = courseOutline(course)
  const position = COURSES.indexOf(course)
  const previous = COURSES[position - 1]
  const following = COURSES[position + 1]
  const stats = courseProgress(course, completed, { isReachable })
  const upNextLesson = stats.next
  const upNext = upNextLesson?.id
  const titleId = `learn-course-${course.key}-title`

  // Focus in (the close button, marked data-autofocus), Escape, the page
  // behind made inert, focus returned on close: the shared dialog behaviour.
  useDialog(panelRef, { onClose })

  useEffect(() => {
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [])

  const lockedCount = stats.total - stats.reachable
  const lockedLeft = lessons.some((l) => !completed.has(l.id) && !isReachable(l.id))
  // A locked course is unlocked right here (the Paywall card), rather than
  // by a trip to /pricing, which could only send the reader back again.
  let action = null
  if (!upNextLesson && lockedLeft) {
    // Nothing open is left: the Paywall card below is the action.
  } else if (stats.done === 0 && upNextLesson) {
    action = { label: 'Start the course', to: lessonHref(upNextLesson.track, upNextLesson.id) }
  } else if (upNextLesson) {
    action = { label: `Continue: ${upNextLesson.label}`, to: lessonPosition(upNextLesson.id)?.path ?? lessonHref(upNextLesson.track, upNextLesson.id) }
  } else if (course.capstone && lessons.length) {
    action = { label: 'Build the project', to: `/projects/${course.capstone}` }
  }
  const span = spanLabel(course)
  const billing = [
    courseBilling(course),
    `${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}${stats.planned ? `, ${stats.planned} in preparation` : ''}`,
    span || null,
  ].filter(Boolean).join(' · ')

  return createPortal(
    <div className="learn-dialog-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className="learn-dialog learn-panel"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="learn-dialog-head">
          <div className="learn-dialog-art" aria-hidden="true">
            <CourseArt course={course} />
          </div>
          <div className="learn-dialog-intro">
            <p className="learn-panel-num">{billing}</p>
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
                {outline.map((l) => (
                  <span
                    key={l.id}
                    className={`learn-card-seg${
                      l.planned ? ' is-planned' : completed.has(l.id) ? ' is-done' : !isReachable(l.id) ? ' is-locked' : ''
                    }`}
                    style={{ '--_track-color': l.track?.color }}
                  />
                ))}
              </span>
              <span>{stats.done} of {stats.total} complete</span>
            </div>
            {action && (
              <Link to={action.to} className="btn-primary learn-dialog-go">
                {action.label} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            {lockedCount === 0 && !ent?.all_access && ent?.expires?.course?.[course.key] && (
              <CourseAccess course={course} ent={ent} />
            )}
            {lockedCount > 0 && (
              <div className="learn-dialog-paywall">
                <Paywall
                  compact
                  kind="course"
                  item={course.key}
                  title={lockedCount === stats.total
                    ? 'This course is part of Pro'
                    : `${lockedCount} of its lessons are part of Pro`}
                  itemLabel={`the whole ${course.title} course`}
                  headingLevel={3}
                />
              </div>
            )}
          </div>
          <button
            type="button"
            className="learn-dialog-close"
            onClick={onClose}
            aria-label="Close course"
            data-autofocus
          >
            <X size={18} aria-hidden="true" />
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

          <h3 className="learn-dialog-cap">What it covers</h3>
          <ul className="learn-syllabus">
            {course.syllabus.map((item) => <li key={item}>{item}</li>)}
          </ul>

          <h3 className="learn-dialog-cap">Lessons</h3>
          <ol className="learn-lessons">
            {outline.map((lesson, i) => {
              if (lesson.planned) {
                return (
                  <li key={lesson.id}>
                    <div className="learn-lesson is-planned">
                      <span className="learn-lesson-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="learn-lesson-mark" aria-hidden="true"><Clock size={14} /></span>
                      <span className="learn-lesson-text">
                        <span className="learn-lesson-title">{lesson.label}</span>
                        <span className="learn-lesson-blurb">{lesson.covers}</span>
                      </span>
                      <span className="learn-lesson-state">In preparation</span>
                    </div>
                  </li>
                )
              }
              const done = completed.has(lesson.id)
              const locked = !isReachable(lesson.id)
              const next = lesson.id === upNext
              const state = done ? 'is-done' : locked ? 'is-locked' : next ? 'is-next' : ''
              const level = LEVELS[lesson.level]
              const at = !done && !locked ? lessonPosition(lesson.id) : null
              const length = lessonLength(lesson.id)
              return (
                <li key={lesson.id}>
                  <Link
                    to={at?.path ?? lessonHref(lesson.track, lesson.id)}
                    className={`learn-lesson ${state}`}
                    // The track colour rides on the row rather than the panel: a
                    // course spans levels, so the hue has to change down the list.
                    style={{ '--_track-color': lesson.track.color, '--_track-rgb': lesson.track.rgb }}
                    aria-label={
                      locked
                        ? `${lesson.label}, level ${level.part}, locked`
                        : `${lesson.label}, level ${level.part}${done ? ', complete' : at ? `, in progress at page ${at.page + 1} of ${at.of}` : next ? ', up next' : ''}`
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
                      {(length || at) && (
                        <span className="learn-lesson-length" aria-hidden="true">
                          {length}
                          {at && <span className="learn-lesson-at">{length ? ' · ' : ''}In progress, page {at.page + 1} of {at.of}</span>}
                        </span>
                      )}
                    </span>
                    <span className="learn-lesson-state">
                      {done ? 'Complete' : locked ? 'Locked' : next ? 'Up next' : ''}
                      <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>

          {course.seeAlso.length > 0 && (
            <>
              <h3 className="learn-dialog-cap">Related lessons in other courses</h3>
              <ul className="learn-see-also">
                {course.seeAlso.map((id) => {
                  const owner = outlineOwner(id)
                  const written = owner?.lessons.includes(id)
                  const lesson = written ? courseLessons(owner).find((l) => l.id === id) : null
                  const label = lesson?.label ?? courseOutline(owner).find((l) => l.id === id)?.label ?? id
                  return (
                    <li key={id}>
                      {lesson?.track ? (
                        <Link to={lessonHref(lesson.track, id)}>{label}</Link>
                      ) : (
                        <span>{label}</span>
                      )}
                      <span className="learn-see-also-where">
                        {owner ? courseTag(owner) : ''}{written ? '' : ', in preparation'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </>
          )}

          {course.references.length > 0 && (
            <>
              <h3 className="learn-dialog-cap">
                <BookOpen size={12} aria-hidden="true" /> Books to read alongside
              </h3>
              <ol className="learn-refs">
                {course.references.map((ref) => <li key={ref}>{ref}</li>)}
              </ol>
            </>
          )}

          {course.capstone && (
            <div className="learn-panel-foot">
              <p>
                <span className="learn-panel-foot-cap">
                  <Hammer size={12} aria-hidden="true" /> Finish with a project
                </span>
                {course.capstoneTitle}
              </p>
              <Link to={`/projects/${course.capstone}`} className="btn-secondary">
                Open the project <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        <nav className="learn-dialog-nav" aria-label="Other courses">
          {previous ? (
            <button type="button" className="btn-quiet" onClick={() => onSwitch(previous.key)}>
              <ArrowLeft size={14} aria-hidden="true" /> {courseTag(previous)}
            </button>
          ) : <span />}
          {following && (
            <button type="button" className="btn-quiet learn-dialog-next" onClick={() => onSwitch(following.key)}>
              {courseTag(following)}: {following.title} <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </nav>
      </div>
    </div>,
    document.body
  )
}
