import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, BookOpen, Cpu, HelpCircle, Atom, ArrowRight, ArrowLeft, ChevronLeft, Lock } from 'lucide-react'
import TheorySection from '../components/TheorySection'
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
        icon={ArrowRight}
        label="Visual Summary"
        title={workflow.title || 'Workflow'}
        subtitle={isCyclic
          ? 'A compact illustration of the iterative loop this lesson follows, each pass feeds the next.'
          : 'A compact, step-by-step illustration of the workflow described in this lesson.'}
        accentColor="var(--accent)"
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
                <ArrowRight size={20} className="workflow-step-arrow" />
              )}
            </div>
          ))}
        </div>
      </div>
    </Section.Shell>
  )
}

const FALLBACK_INTRO = 'Read the lesson, inspect the circuit, and review the core ideas step by step.'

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
          setError('Lesson data is missing or malformed.')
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
          err?.response?.status === 403
            ? 'This lesson requires an account. Please sign in to continue.'
            : 'Could not load lesson. Make sure the backend is running.'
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
          <div className="lesson-locked-icon">
            <Lock size={32} />
          </div>
          <h2 className="lesson-locked-title">Sign in to unlock this lesson</h2>
          <p className="lesson-locked-description">
            This lesson requires a free account. Sign in to access all lessons, quizzes, and the quantum compiler.
          </p>
          <button className="btn-cta" onClick={() => navigate('/login', { state: { from: location.pathname } })}>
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
    || (data?.simulation?.type === 'state_visualization' ? 'State Visualizer' : 'Quantum Simulator')
  const simSubtitle = data?.simulation?.section_subtitle
    || (data?.simulation?.type === 'state_visualization'
      ? 'Interact with predefined states to observe their properties and components.'
      : 'Run the interactive circuit to inspect amplitudes or measurement results.')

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

  const prevTarget = prevChapterPage
    ? { path: chapterPagePath(id, prevChapterPage), label: prevChapterPage.title, eyebrow: 'Previous page' }
    : headerState.prevPath
      ? { path: headerState.prevPath, label: headerState.prevLabel, eyebrow: 'Previous' }
      : null

  const nextTarget = nextChapterPage
    ? { path: chapterPagePath(id, nextChapterPage), label: nextChapterPage.title, eyebrow: 'Next page' }
    : { path: headerState.nextPath, label: headerState.nextLabel, eyebrow: 'Next' }

  const pageHeader = (
    <Section.Shell className="lesson-page-header" data-section="header">
      {/* The way out. With the track rail gone, the pager's prev/next is the
          only other exit from a lesson — and neither of them answers "where am
          I in this?", which is the question the map is for. */}
      <div className="lesson-page-crumbs">
        <Link to="/learn" className="lesson-page-back">
          <ChevronLeft size={13} aria-hidden="true" />
          {lessonCtx ? lessonCtx.track.topic : 'The maps'}
        </Link>
        <span className="lesson-page-badge">
          <Atom size={14} />
          {isResearch ? 'Research Track' : 'Quantum Lesson'}
        </span>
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
            icon={BookOpen}
            label="Lesson Content"
            title="Theory and Intuition"
            accentColor="var(--section-theory)"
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
              icon={Cpu}
              label="Interactive Lab"
              title={simTitle}
              subtitle={simSubtitle}
              accentColor="var(--section-simulation)"
            />
            <SimulationSection topic={id} simulation={data?.simulation} theory={data?.theory} lesson={data} />
          </Section.Shell>
        </div>
      )}

      {hasQuiz && (
        <div id="quiz">
          <Section.Shell data-section="quiz">
            <Section.Intro
              icon={HelpCircle}
              label="Knowledge Check"
              title="Quiz and Recap"
              subtitle="Answer the questions below to confirm you understand the lesson before moving on."
              accentColor="var(--section-quiz)"
            />
            <QuizSection quiz={data?.quiz} lessonId={id} />
          </Section.Shell>
        </div>
      )}

      {hasOpenQuestions && (
        <div id="open-questions">
          <Section.Shell data-section="research">
            <Section.Intro
              icon={HelpCircle}
              label="Thought Experiment"
              title="Open Questions"
              subtitle="Contemplate these unanswered questions and active research directions."
              accentColor="var(--section-research)"
            />
            <div className="soft-panel about-mission-callout">
              <ul className="open-questions-list">
                {openQuestions.map((item, idx) => (
                  <li key={typeof item === 'string' ? item.slice(0, 40) : (item.question?.slice(0, 40) || idx)} className="open-question-item">
                    <span className="open-question-index">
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
              </ul>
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
        <div className="error-banner">
          <AlertCircle size={20} className="error-banner-icon" />
          <p>{error}</p>
        </div>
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
                fallback={<div className="chapter-loading" aria-busy="true" />}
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
                aria-orientation="vertical"
                aria-label="Resize columns"
                onMouseDown={startResize}
                onTouchStart={startResize}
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
                <div className="error-banner">
                  <AlertCircle size={20} className="error-banner-icon" />
                  <p>{error}</p>
                </div>
              ) : (
                <div className="chapter-loading" aria-busy="true" />
              )}
            </div>
          )}

          {data?.level === 'research' && (
            <ExploredSentinel key={id} lessonId={id} />
          )}

          {/* One pager, two scales. Inside a paginated chapter it steps to
              the next page of the same chapter; at the ends of the chapter it
              falls through to the lesson before or after, so paging forward
              from the first page to the last and then once more is a single
              uninterrupted gesture. */}
          <nav className="lesson-pager" aria-label="Lesson navigation">
            {prevTarget ? (
              <button
                type="button"
                onClick={() => navigate(prevTarget.path)}
                className="lesson-pager-link is-prev"
              >
                <ArrowLeft size={16} className="lesson-pager-arrow" />
                <span className="lesson-pager-label">
                  <span className="lesson-pager-eyebrow">{prevTarget.eyebrow}</span>
                  <span className="lesson-pager-title">{prevTarget.label}</span>
                </span>
              </button>
            ) : (
              <span className="lesson-pager-spacer" />
            )}

            <button
              type="button"
              onClick={() => navigate(nextTarget.path)}
              className="lesson-pager-link is-next"
            >
              <span className="lesson-pager-label">
                <span className="lesson-pager-eyebrow">{nextTarget.eyebrow}</span>
                <span className="lesson-pager-title">{nextTarget.label}</span>
              </span>
              <ArrowRight size={16} className="lesson-pager-arrow" />
            </button>
          </nav>
        </div>
      )}
    </div>
  )
}
