import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowRight, ArrowLeft, ChevronLeft, Lock } from 'lucide-react'
import TheorySection from '../components/TheorySection'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { friendlyError } from '../lib/apiError.js'
import { PASS_MARK } from '../lib/progress.js'
import { COURSES, courseFor, courseLessons } from '../lib/courses.js'
import { LEVELS } from '../lib/learningPath.js'
import SimulationSection from '../components/SimulationSection'
import QuizSection from '../components/QuizSection'
import { resolveHeaderState } from '../lib/headerState.js'
import { getLenis } from '../lib/smoothScroll.js'
import { findLessonContext } from '../lib/lessons.js'
import { trackStyle } from '../lib/theme.js'
import ExploredSentinel from '../components/ExploredSentinel'
import { authHeaders } from '../lib/auth.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { courseOfLesson, lockOf } from '../lib/entitlements.js'
import Paywall from '../components/Paywall.jsx'
import Section from '../components/Section'
import { hasChapter } from '../components/chapters/chapterRegistry.js'
import ChapterOutlet from '../components/chapters/ChapterOutlet.jsx'
import ChapterPageNav from '../components/chapters/ChapterPageNav.jsx'
import { recordLastRead } from '../lib/lastRead.js'
import { chapterPagesFor, chapterPageIndex, chapterPagePath } from '../components/chapters/chapterPages.js'
import RichMathText from '../components/RichMathText.jsx'
import { LessonHero, hasLessonHero } from '../components/lesson_heroes/index.js'
import '../components/circuit/circuit.css'
import '../components/projects/labs.css'
import './lesson.css'

function WorkflowDiagram({ workflow }) {
  if (!workflow?.steps?.length) return null

  const steps = workflow.steps.map((step, index) => ({
    id: step.id || `step_${index + 1}`,
    number: step.step_number ?? step.step ?? index + 1,
    title: step.title,
    description: step.description,
  }))
  const isCyclic = Array.isArray(workflow.connections)
    && workflow.connections.some(([, to]) => to === steps[0]?.id)

  return (
    <Section.Shell>
      <Section.Intro
        label="Summary"
        title={workflow.title || 'Workflow'}
        subtitle={isCyclic
          ? 'The loop this lesson follows. Each pass feeds the next.'
          : 'The steps this lesson describes, in order.'}
      />
      <div className="workflow-scroll">
        <div className="workflow-steps">
          {steps.map((step, index) => (
            <div key={step.id} className="workflow-step-group">
              <div className="workflow-step-card">
                <div className="workflow-step-header">
                  <div className="workflow-step-number">{step.number}</div>
                  <p className="workflow-step-title">{step.title}</p>
                </div>
                <RichMathText as="p" value={step.description} className="workflow-step-description" />
              </div>
              {index < steps.length - 1 && (
                <ArrowRight size={20} className="workflow-step-arrow" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </div>
    </Section.Shell>
  )
}

const FALLBACK_INTRO = 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
const PASS_PERCENT = Math.round(PASS_MARK * 100)

const lessonHref = (lesson) => `${lesson.track.linkPrefix}${lesson.id}${lesson.track.suffix || ''}`

/**
 * The lessons either side of this one, in course order.
 *
 * The lesson bar and the knowledge check both place a lesson in its course
 * ("Lesson 2 of 5", "Next in Quantum Foundations"), so the pager follows the
 * same order. It used to follow the level a lesson is filed under, which sent
 * a reader finishing qft to grovers_algorithm while the bar above said the
 * course went on to phase_estimation. At either end of a course it steps into
 * the neighbouring course; past the last course it returns to /learn.
 */
function courseNeighbours(id) {
  const course = courseFor(id)
  if (!course) return null
  const lessons = courseLessons(course).filter((l) => l.track)
  const i = lessons.findIndex((l) => l.id === id)
  const at = COURSES.indexOf(course)
  let prev = null
  let next = null
  if (i > 0) {
    prev = { path: lessonHref(lessons[i - 1]), label: lessons[i - 1].label, eyebrow: 'Previous lesson' }
  } else if (at > 0) {
    const before = courseLessons(COURSES[at - 1]).filter((l) => l.track)
    const last = before[before.length - 1]
    if (last) prev = { path: lessonHref(last), label: last.label, eyebrow: `End of course ${COURSES[at - 1].number}` }
  }
  if (i >= 0 && i < lessons.length - 1) {
    next = { path: lessonHref(lessons[i + 1]), label: lessons[i + 1].label, eyebrow: 'Next lesson' }
  } else if (COURSES[at + 1]) {
    const following = COURSES[at + 1]
    const first = courseLessons(following).find((l) => l.track)
    if (first) next = { path: lessonHref(first), label: first.label, eyebrow: `Start course ${following.number}` }
  }
  if (!next) next = { path: '/learn', label: 'All courses', eyebrow: 'Course complete' }
  return { course, index: i, prev, next }
}

function extractIntroText(value) {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    const text = value.content || value.description || value.summary || ''
    return typeof text === 'string' ? text : ''
  }
  return ''
}

function firstParagraph(value) {
  return extractIntroText(value).split(/\n\s*\n/)[0].trim()
}

function extractIntro(lesson) {
  if (!lesson) return FALLBACK_INTRO
  if (lesson.header_intro) return lesson.header_intro

  const source = lesson.level === 'research'
    ? firstParagraph(lesson.theory?.introduction) || firstParagraph(lesson.summary) || firstParagraph(lesson.theory?.why_it_matters)
    : firstParagraph(lesson.summary) || firstParagraph(lesson.theory?.introduction) || firstParagraph(lesson.theory?.why_it_matters)

  return source || FALLBACK_INTRO
}

// The lesson body already renders theory.introduction, overview, why_it_matters
// and summary as prose, so when the header intro is lifted verbatim from one of
// them the same paragraph appears twice — once under the title and again a few
// lines down. In that case the header drops its paragraph and keeps the title +
// hero only. `header_intro` is authored for the header alone, so it always stays.
function introRepeatsBody(lesson, intro) {
  if (!lesson || !intro || lesson.header_intro) return false

  const normalize = text => text.replace(/\s+/g, ' ').trim().toLowerCase()
  const target = normalize(intro)
  if (!target) return false

  return [
    lesson.theory?.introduction,
    lesson.theory?.why_it_matters,
    lesson.overview,
    lesson.summary,
  ].some(source => normalize(firstParagraph(source)) === target)
}

export default function Lesson() {
  const { id, part } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const user = useSessionUser()
  // The route sits under RequireAuth, so a reader here is signed in; what is
  // left to decide is the paywall, and the server decides it (402 below).
  const hasAccess = Boolean(user)
  const [lock, setLock] = useState(null)
  const [reload, setReload] = useState(0)

  // Draggable split between the theory column (left) and the lab column (right).
  // Stored as the left column's fraction of the row width.
  const splitRef = useRef(null)
  const [leftFrac, setLeftFrac] = useState(0.56)
  // Mirrors leftFrac so a drag can start from the current value without
  // making startResize depend on the state it is about to stop reading.
  const leftFracRef = useRef(leftFrac)

  // The keyboard path for the same handle (WCAG 2.5.7): arrows move it by
  // two percent, Page Up/Down by ten, Home and End to the limits.
  const onResizerKey = (e) => {
    const steps = { ArrowLeft: -0.02, ArrowRight: 0.02, PageDown: -0.1, PageUp: 0.1 }
    let next = null
    if (e.key in steps) next = leftFracRef.current + steps[e.key]
    else if (e.key === 'Home') next = 0.32
    else if (e.key === 'End') next = 0.72
    if (next === null) return
    e.preventDefault()
    next = Math.min(0.72, Math.max(0.32, next))
    leftFracRef.current = next
    setLeftFrac(next)
  }

  const startResize = (e) => {
    e.preventDefault()
    const container = splitRef.current
    if (!container) return
    // The fraction only ever reaches the DOM as a CSS custom property, so the
    // drag writes it straight to the node instead of going through state. A
    // setState per mousemove would re-render the whole lesson — MDX body and
    // lab column included — at pointer rate, which is what made the handle
    // feel heavy. State is committed once on release so the value survives
    // the next render. Reads are batched into a frame; the browser fires
    // mousemove faster than it paints.
    const rect = container.getBoundingClientRect()
    let latest = leftFracRef.current
    let frame = 0
    const move = (ev) => {
      const point = ev.touches?.[0]?.clientX ?? ev.clientX
      const frac = (point - rect.left) / rect.width
      latest = Math.min(0.72, Math.max(0.32, frac))
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        container.style.setProperty('--lesson-left-frac', latest)
      })
    }
    const stop = () => {
      if (frame) cancelAnimationFrame(frame)
      leftFracRef.current = latest
      setLeftFrac(latest)
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', stop)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', stop)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', stop)
    window.addEventListener('touchmove', move, { passive: false })
    window.addEventListener('touchend', stop)
  }

  // Derived: the effect resets data/error before fetching, so we're "loading"
  // whenever the lesson is accessible but neither has arrived yet. Avoids a
  // synchronous setState inside the fetch effect.
  const loading = hasAccess && !data && !error

  // A chapter is written into its component and never reads the lesson JSON;
  // only the lab and the knowledge check on its last page do. So a chapter is
  // shown as soon as its code arrives, and the fetch gates only that tail.
  // Everything else waits for the data, because the generated renderer is
  // built out of it.
  const isChapter = hasChapter(id)

  const headerState = resolveHeaderState(location.pathname)
  const lessonCtx = findLessonContext(id)
  const lessonTrackStyle = trackStyle(lessonCtx?.track.key || 'beginner')

  // A chapter-backed lesson is read a page at a time; `:part` names the page.
  // An unknown or absent segment resolves to the first page rather than a 404,
  // so every `/lesson/:id` link written before pagination still opens the
  // chapter at the top.
  const chapterPages = chapterPagesFor(id)
  const pageIndex = chapterPageIndex(id, part)
  const isLastChapterPage = !chapterPages || pageIndex === chapterPages.length - 1

  // Remember the page, so the overview can offer to resume here.
  useEffect(() => {
    if (hasAccess) recordLastRead(id, pageIndex)
  }, [id, pageIndex, hasAccess])

  // Paging is a page change, not a scroll: without this, moving to page 3
  // lands the reader halfway down it, at whatever offset page 2 was left at.
  useEffect(() => {
    const lenis = getLenis()
    // `immediate` because this is a page change, not a scroll the reader made:
    // easing back to the top would replay the previous page on the way past.
    if (lenis) lenis.scrollTo(0, { immediate: true })
    else document.querySelector('.app-shell-content-scroll')?.scrollTo({ top: 0 })
  }, [id, pageIndex])

  useEffect(() => {
    // When the lesson is locked the component returns the auth gate early
    // (below), so no loading state is needed here — just skip the fetch.
    if (!hasAccess) return
    // Clear the previous lesson's data when navigating to a new id so stale
    // content doesn't flash before the fetch resolves. This is a one-off reset
    // per navigation, not a render cascade.
    /* eslint-disable react-hooks/set-state-in-effect */
    setError(null)
    setData(null)
    setLock(null)
    /* eslint-enable react-hooks/set-state-in-effect */
    // The token is not optional here. /api/lessons/:id gates non-free lessons
    // server-side, and there is no global axios interceptor in this app — every
    // authenticated call passes authHeaders() explicitly. A bare get() is read
    // as a signed-out caller, so a signed-in reader opening a gated lesson gets
    // a 403 and, because canAccessLesson() already said yes, the generic "is
    // the backend running" banner rather than the sign-in card.
    let cancelled = false
    authHeaders()
      .then(headers => axios.get(`/api/lessons/${id}`, { headers }))
      .then(res => {
        if (cancelled) return
        if (!res.data || typeof res.data !== 'object' || !res.data.title) {
          setError('This lesson arrived incomplete. Try again in a moment.')
          return
        }
        setData(res.data)
      })
      .catch((err) => {
        if (cancelled) return
        const locked = lockOf(err)
        if (locked) { setLock(locked); return }
        console.warn('[Lesson] fetch failed:', err)
        setError(
          err?.response?.status === 404
            ? 'This lesson could not be found. It may have moved; pick it again from Learn.'
            : friendlyError(err, 'This lesson did not load. Check your connection and try again.')
        )
      })
    return () => { cancelled = true }
  }, [id, hasAccess, reload])

  // Opening a lesson no longer completes it. Tracks 1-3 complete on a passing
  // knowledge check (QuizSection posts the score and the server decides);
  // research lessons complete via ExploredSentinel at the foot of the page.
  // Marking on load meant the dashboard counted lessons opened once.

  // Locked lesson gate
  if (!hasAccess) {
    return (
      <div className="lesson-locked-gate">
        <div className="lesson-locked-card">
          <div className="lesson-locked-icon" aria-hidden="true">
            <Lock size={32} />
          </div>
          <h1 className="lesson-locked-title">Sign in to read this lesson</h1>
          <p className="lesson-locked-description">
            Lessons need an account so your progress and knowledge checks are saved.
          </p>
          <button type="button" className="btn-primary" onClick={() => navigate('/login', { state: { from: location.pathname } })}>
            Sign in to continue
          </button>
        </div>
      </div>
    )
  }

  // Past the first two lessons, a lesson is Pro or its course bought (0017).
  if (lock) {
    const course = courseOfLesson(id)
    return (
      <Paywall
        kind="course"
        item={lock.item || course?.key}
        title="This lesson is part of Pro"
        itemLabel={course ? `the whole ${course.title} course` : undefined}
        onUnlocked={() => setReload((n) => n + 1)}
      />
    )
  }

  const isResearch = data?.level === 'research'
  const hasSimulation = Boolean(data?.simulation)
  const hasQuiz = data?.quiz?.length > 0 && !isResearch
  const normalizeOpenQuestions = (raw) => {
    if (!raw) return []
    // flat array: [{question, importance}, ...]
    if (Array.isArray(raw)) return raw
    // object with .questions array: {section_type, questions: [...]}
    if (Array.isArray(raw.questions)) return raw.questions
    // object with .items array: {section_type, items: [...]}
    if (Array.isArray(raw.items)) return raw.items.map(it => ({ question: it.question || it.prompt || it.title, importance: it.importance || it.hint || '' }))
    return []
  }

  const openQuestions = isResearch
    ? (normalizeOpenQuestions(data?.open_questions).length > 0
        ? normalizeOpenQuestions(data?.open_questions)
        : normalizeOpenQuestions(data?.thought_experiments).length > 0
            ? normalizeOpenQuestions(data?.thought_experiments)
            : [])
    : []
  const hasOpenQuestions = openQuestions.length > 0
  const workflowSource = data?.workflow?.steps?.length
    ? data.workflow
    : data?.simulation_workflow?.steps?.length
      ? data.simulation_workflow
      : null
  const hasWorkflow = Boolean(workflowSource)
  const summary = extractIntro(data)
  const showSummary = !introRepeatsBody(data, summary)
  const simTitle = data?.simulation?.section_title
    || (data?.simulation?.type === 'state_visualization' ? 'State visualizer' : 'Try it in the lab')
  const simSubtitle = data?.simulation?.section_subtitle
    || (data?.simulation?.type === 'state_visualization'
      ? 'Pick a state and read off its amplitudes and probabilities.'
      : 'Change the circuit and watch the amplitudes and measurement results respond.')

  // The right column holds the interactive lab plus any knowledge check.
  // A chapter-backed lesson is laid out as a long read: the argument runs
  // full width in numbered parts, and the lab and the knowledge check stack
  // underneath it. The two-column split exists so a reader can keep the
  // simulator in view while reading the theory, which is the right trade for a
  // reference-shaped lesson and the wrong one for a chapter — there the lab's
  // controls do not mean anything until the reading has defined them, so
  // showing it first is an invitation to poke at knobs and learn nothing.
  // The lab and the knowledge check live at the foot of a chapter's *last*
  // page. Repeating them under every page would put the thing that completes
  // the lesson three pages before the reading that earns it.
  const showChapterTail = isChapter && isLastChapterPage

  const hasRightColumn = !isChapter && (hasSimulation || hasQuiz || hasOpenQuestions)

  const prevChapterPage = chapterPages && pageIndex > 0 ? chapterPages[pageIndex - 1] : null
  const nextChapterPage = chapterPages && !isLastChapterPage ? chapterPages[pageIndex + 1] : null

  // Between lessons the pager follows the course; without a course (an id
  // missing from lib/courses.js) it falls back to the level's order.
  const around = courseNeighbours(id)
  const lessonPrev = around
    ? around.prev
    : headerState.prevPath
      ? { path: headerState.prevPath, label: headerState.prevLabel, eyebrow: 'Previous lesson' }
      : null
  const lessonNext = around
    ? around.next
    : { path: headerState.nextPath, label: headerState.nextLabel, eyebrow: 'Next' }

  const prevTarget = prevChapterPage
    ? { path: chapterPagePath(id, prevChapterPage), label: prevChapterPage.title, eyebrow: 'Previous page' }
    : lessonPrev

  const nextTarget = nextChapterPage
    ? { path: chapterPagePath(id, nextChapterPage), label: nextChapterPage.title, eyebrow: 'Next page' }
    : lessonNext

  const levelPart = lessonCtx ? LEVELS[lessonCtx.track.key]?.part : null
  const position = [
    around ? `Lesson ${around.index + 1} of ${around.course.lessons.length}` : null,
    levelPart ? `Level ${levelPart}` : null,
    isResearch ? 'Research' : null,
  ].filter(Boolean).join(' · ')

  const pageHeader = (
    <Section.Shell className="lesson-page-header" data-section="header">
      {/* Where this lesson sits: the way back to its course, then its place
          in that course and its level, as one running head. */}
      <div className="lesson-page-crumbs">
        <Link to={around ? `/learn?course=${around.course.key}` : '/learn'} className="lesson-page-back">
          <ChevronLeft size={13} aria-hidden="true" />
          {around ? around.course.title : 'All courses'}
        </Link>
        {position && <span className="lesson-page-badge">{position}</span>}
      </div>
      <h1 className="lesson-page-title">{data?.title}</h1>
      {showSummary && <RichMathText as="p" value={summary} className="lesson-page-summary" />}
      {(hasLessonHero(id) || data?.image) && (
        <div className="lesson-image-wrapper">
          <LessonHero id={id} image={data?.image} title={data?.title} />
        </div>
      )}
    </Section.Shell>
  )

  const theoryColumn = (
    <div className="lesson-sections">
      {pageHeader}
      <div id="theory">
        <Section.Shell data-section="theory">
          <Section.Intro
            label="Read"
            title="Theory and intuition"
          />
          <TheorySection lesson={data} />
        </Section.Shell>
      </div>

      {hasWorkflow && (
        <WorkflowDiagram workflow={workflowSource} />
      )}
    </div>
  )

  const labColumn = (
    <div className="lesson-rail">
      {hasSimulation && (
        <div id="simulation">
          <Section.Shell data-section="simulation">
            <Section.Intro
              label="Lab"
              title={simTitle}
              subtitle={simSubtitle}
            />
            <SimulationSection topic={id} simulation={data?.simulation} theory={data?.theory} lesson={data} />
          </Section.Shell>
        </div>
      )}

      {hasQuiz && (
        <div id="quiz">
          <Section.Shell data-section="quiz">
            <Section.Intro
              label="Knowledge check"
              title="Check what you learned"
              headingId="quiz-title"
              subtitle={`Answer all ${data.quiz.length} questions, then submit. Score ${PASS_PERCENT}% or more to complete this lesson. You can retry as often as you like.`}
            />
            <QuizSection quiz={data?.quiz} lessonId={id} />
          </Section.Shell>
        </div>
      )}

      {hasOpenQuestions && (
        <div id="open-questions">
          <Section.Shell data-section="research">
            <Section.Intro
              label="Investigate"
              title="Open questions"
              subtitle="Research lessons have no quiz. These are questions the field has not settled yet; read to the end of the page to complete the lesson."
            />
            <div className="soft-panel lesson-open-questions">
              <ol className="open-questions-list">
                {openQuestions.map((item, idx) => (
                  <li key={typeof item === 'string' ? item.slice(0, 40) : (item.question?.slice(0, 40) || idx)} className="open-question-item">
                    <span className="open-question-index" aria-hidden="true">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      {typeof item === 'string' ? item : (
                        <>
                          <strong className="open-question-title">{item.question}</strong>
                          {item.importance && (
                            <span className="open-question-importance">{item.importance}</span>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Section.Shell>
        </div>
      )}
    </div>
  )

  return (
    <div className="lesson-container" data-level={data?.level} style={lessonTrackStyle}>
      {loading && !isChapter && (
        <div className="lesson-skeleton">
          <div className="section-shell lesson-skeleton-header">
            <div className="skeleton-line skeleton-badge" />
            <div className="skeleton-line skeleton-title" />
            <div className="skeleton-line skeleton-title-short" />
            <div className="skeleton-line skeleton-summary" />
            <div className="skeleton-line skeleton-summary-short" />
          </div>
          <div className="section-shell">
            <div className="skeleton-line skeleton-section-label" />
            <div className="skeleton-line skeleton-section-heading" />
            <div className="skeleton-divider" />
            <div className="skeleton-line skeleton-text" />
            <div className="skeleton-line skeleton-text" />
            <div className="skeleton-line skeleton-text-short" />
            <div className="skeleton-line skeleton-text" />
            <div className="skeleton-line skeleton-text-mid" />
          </div>
        </div>
      )}

      {error && !isChapter && (
        <>
          <h1 className="sr-only">{lessonCtx?.lesson.label || 'Lesson'}</h1>
          <StatusMessage kind="error" className="lesson-status" onRetry={() => setReload((n) => n + 1)}>
            {error}
          </StatusMessage>
        </>
      )}

      {(data || isChapter) && (
        <div className="lesson-layout" data-has-rail={hasRightColumn ? 'true' : 'false'}>
          {isChapter ? (
            /* The chapter replaces the page header and the theory column
               outright — it carries its own cover and its own section rail —
               but not the lab or the quiz, which follow it below. */
            <>
              <ChapterPageNav lessonId={id} pages={chapterPages} index={pageIndex} />
              <ChapterOutlet
                lessonId={id}
                page={pageIndex}
                fallback={(
                  <div className="chapter-loading" aria-busy="true">
                    <StatusMessage kind="loading" className="lesson-status">Loading the chapter.</StatusMessage>
                  </div>
                )}
              />
            </>
          ) : hasRightColumn ? (
            <div
              ref={splitRef}
              className="lesson-split"
              style={{ '--lesson-left-frac': leftFrac }}
            >
              <div className="lesson-split-left">{theoryColumn}</div>
              <div
                className="lesson-resizer"
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label="Resize the reading and lab columns"
                aria-valuemin={32}
                aria-valuemax={72}
                aria-valuenow={Math.round(leftFrac * 100)}
                aria-valuetext={`Reading column ${Math.round(leftFrac * 100)} percent of the width`}
                onMouseDown={startResize}
                onTouchStart={startResize}
                onKeyDown={onResizerKey}
              >
                <span className="lesson-resizer-grip" />
              </div>
              <aside className="lesson-split-right">{labColumn}</aside>
            </div>
          ) : (
            theoryColumn
          )}

          {/* Stacked under the chapter, in the order the chapter promises:
              the lab, then the check. */}
          {showChapterTail && (
            <div className="chapter-tail">
              {data ? labColumn : error ? (
                /* Down here rather than above the chapter: the reading
                   loaded, so a banner over it would say the lesson failed
                   when only the lab and the check did. */
                <StatusMessage
                  kind="error"
                  title="The lab and knowledge check did not load. "
                  className="lesson-status"
                  onRetry={() => setReload((n) => n + 1)}
                >
                  {error}
                </StatusMessage>
              ) : (
                <StatusMessage kind="loading" className="lesson-status">
                  Loading the lab and the knowledge check.
                </StatusMessage>
              )}
            </div>
          )}

          {/* Only at the real end: a paginated research chapter's first page
              would otherwise complete the lesson before its lab was reached. */}
          {data?.level === 'research' && isLastChapterPage && (
            <ExploredSentinel key={id} lessonId={id} />
          )}

          {/* One pager, two scales. Inside a paginated chapter it steps to
              the next page of the same chapter; at the ends of the chapter it
              falls through to the lesson before or after, so paging forward
              from the first page to the last and then once more is a single
              uninterrupted gesture. */}
          <nav className="lesson-pager" aria-label="Lesson navigation">
            {prevTarget ? (
              <Link to={prevTarget.path} className="lesson-pager-link is-prev" rel="prev">
                <ArrowLeft size={16} className="lesson-pager-arrow" aria-hidden="true" />
                <span className="lesson-pager-label">
                  <span className="lesson-pager-eyebrow">{prevTarget.eyebrow}</span>
                  <span className="lesson-pager-title" title={prevTarget.label}>{prevTarget.label}</span>
                </span>
              </Link>
            ) : (
              <span className="lesson-pager-spacer" />
            )}

            <Link to={nextTarget.path} className="lesson-pager-link is-next" rel="next">
              <span className="lesson-pager-label">
                <span className="lesson-pager-eyebrow">{nextTarget.eyebrow}</span>
                <span className="lesson-pager-title" title={nextTarget.label}>{nextTarget.label}</span>
              </span>
              <ArrowRight size={16} className="lesson-pager-arrow" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </div>
  )
}
