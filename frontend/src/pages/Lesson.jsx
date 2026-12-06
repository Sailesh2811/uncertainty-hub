import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import axios from 'axios'
import { ArrowRight, ArrowLeft, ChevronLeft } from 'lucide-react'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { friendlyError } from '../lib/apiError.js'
import { COURSES, courseFor, courseLessons } from '../lib/courses.js'
import SimulationSection from '../components/SimulationSection'
import QuizSection from '../components/QuizSection'
import { resolveHeaderState } from '../lib/headerState.js'
import { getLenis } from '../lib/smoothScroll.js'
import { findLessonContext } from '../lib/lessons.js'
import { trackStyle } from '../lib/theme.js'
import ExploredSentinel from '../components/ExploredSentinel'
import OpenQuestionNote from '../components/OpenQuestionNote.jsx'
import { authHeaders } from '../lib/auth.js'
import { courseOfLesson, lockOf } from '../lib/entitlements.js'
import Paywall from '../components/Paywall.jsx'
import { hasChapter } from '../components/chapters/chapterRegistry.js'
import ChapterOutlet from '../components/chapters/ChapterOutlet.jsx'
import ChapterPageNav from '../components/chapters/ChapterPageNav.jsx'
import CurriculumContents from '../components/CurriculumContents.jsx'
import { recordLastRead } from '../lib/lastRead.js'
import { chapterPagesFor, chapterPageIndex, chapterPagePath } from '../components/chapters/chapterPages.js'
import '../components/circuit/circuit.css'
import '../components/projects/labs.css'
import './lesson.css'

// Every lesson in the roster is a chapter (chapterRegistry.js). The generated
// renderer stays reachable for a lesson added without one, and is lazy so a
// chapter visit does not download it.
const TheorySection = lazy(() => import('../components/TheorySection'))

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
const tagOf = (course) => course.short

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
  } else {
    // The nearest earlier course with a written lesson, since a course may be
    // all "in preparation". The toolkit (QTM 01) leads on, but nothing steps
    // back into it: it is read on demand, not as a step behind.
    const before = COURSES.slice(0, at).reverse().find((c) => c.lessons.length)
    const last = before && !before.prelude ? courseLessons(before).filter((l) => l.track).at(-1) : null
    if (last) prev = { path: lessonHref(last), label: last.label, eyebrow: `End of ${tagOf(before)}` }
  }
  if (i >= 0 && i < lessons.length - 1) {
    next = { path: lessonHref(lessons[i + 1]), label: lessons[i + 1].label, eyebrow: 'Next lesson' }
  } else {
    const following = COURSES.slice(at + 1).find((c) => c.lessons.length)
    const first = following ? courseLessons(following).find((l) => l.track) : null
    if (first) next = { path: lessonHref(first), label: first.label, eyebrow: `Start ${tagOf(following)}` }
  }
  if (!next) next = { path: '/learn', label: 'All courses', eyebrow: 'Course complete' }
  return { course, index: i, prev, next }
}

/**
 * One section of the practice page, headed in the chapter's own furniture
 * (the part head: running head, billed title, lede) rather than in the
 * generic section card, so the last page of a chapter reads as part of it.
 */
function PracticeSection({ id, label, title, lede, headingId, children }) {
  return (
    <section id={id} className="chapter-practice-section" aria-labelledby={headingId}>
      <header className="chapter-part-head">
        <div>
          <p className="chapter-part-eyebrow">{label}</p>
          <h2 className="chapter-part-title" id={headingId}>{title}</h2>
        </div>
      </header>
      {lede && <p className="chapter-lede">{lede}</p>}
      {children}
    </section>
  )
}

function normalizeOpenQuestions(raw) {
  if (!raw) return []
  // flat array: [{question, importance}, ...]
  if (Array.isArray(raw)) return raw
  // object with .questions array: {section_type, questions: [...]}
  if (Array.isArray(raw.questions)) return raw.questions
  // object with .items array: {section_type, items: [...]}
  if (Array.isArray(raw.items)) return raw.items.map(it => ({ question: it.question || it.prompt || it.title, importance: it.importance || it.hint || '' }))
  return []
}

export default function Lesson() {
  const { id, part } = useParams()
  const location = useLocation()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [lock, setLock] = useState(null)
  const [reload, setReload] = useState(0)

  // Derived: the effect resets data/error before fetching, so we're "loading"
  // whenever neither has arrived yet. Avoids a synchronous setState inside the
  // fetch effect. The route sits under RequireAuth, so a reader here is signed
  // in; what is left to decide is the paywall, and the server decides it (402).
  const loading = !data && !error

  // A chapter is written into its component and never reads the lesson JSON;
  // only the lab and the knowledge check on its practice page do. So a
  // chapter is shown as soon as its code arrives, and the fetch gates only
  // that tail. A lesson without a chapter waits for the data, because the
  // generated renderer is built out of it.
  const isChapter = hasChapter(id)

  const headerState = resolveHeaderState(location.pathname)
  const lessonCtx = findLessonContext(id)
  const lessonTrackStyle = trackStyle(lessonCtx?.track.key || 'beginner')

  // A chapter-backed lesson is read a page at a time; `:part` names the page.
  // An unknown or absent segment resolves to the first page rather than a 404,
  // so every `/lesson/:id` link written before pagination still opens the
  // chapter at the top. The last page is always the practice page.
  const chapterPages = chapterPagesFor(id)
  const pageIndex = chapterPageIndex(id, part)
  const isLastChapterPage = !chapterPages || pageIndex === chapterPages.length - 1

  // Remember the page, so the overview and Learn can offer to resume here.
  useEffect(() => {
    recordLastRead(id, pageIndex)
  }, [id, pageIndex])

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
    // Clear the previous lesson's data when navigating to a new id so stale
    // content doesn't flash before the fetch resolves. This is a one-off reset
    // per navigation, not a render cascade.
    /* eslint-disable react-hooks/set-state-in-effect */
    setError(null)
    setData(null)
    setLock(null)
    /* eslint-enable react-hooks/set-state-in-effect */
    // The token is not optional here: /api/lessons/:id is a 401 without one,
    // and there is no global axios interceptor in this app, so every
    // authenticated call passes authHeaders() explicitly.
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
  }, [id, reload])

  // Opening a lesson does not complete it. The quiz tracks complete on a
  // passing knowledge check (QuizSection posts the answers and the server
  // grades them); research lessons complete via ExploredSentinel at the foot
  // of the practice page.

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

  const openQuestions = isResearch
    ? (normalizeOpenQuestions(data?.open_questions).length > 0
        ? normalizeOpenQuestions(data?.open_questions)
        : normalizeOpenQuestions(data?.thought_experiments))
    : []
  const hasOpenQuestions = openQuestions.length > 0
  const simTitle = data?.simulation?.section_title
    || (data?.simulation?.type === 'state_visualization' ? 'State visualizer' : 'Try it in the lab')
  const simSubtitle = data?.simulation?.section_subtitle
    || (data?.simulation?.type === 'state_visualization'
      ? 'Pick a state and read off its amplitudes and probabilities.'
      : 'Change the circuit and watch the amplitudes and measurement results respond.')

  // The lab and the knowledge check live on a chapter's practice page, its
  // last. Repeating them under every page would put the thing that completes
  // the lesson pages before the reading that earns it.
  const showTail = !isChapter || isLastChapterPage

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
    ? {
        path: chapterPagePath(id, nextChapterPage),
        label: nextChapterPage.title,
        eyebrow: nextChapterPage.practice ? 'Next: practice' : 'Next page',
      }
    : lessonNext

  const labColumn = (
    <div className="lesson-rail">
      {hasSimulation && (
        <PracticeSection id="simulation" label="Lab" title={simTitle} lede={simSubtitle} headingId="simulation-title">
          <SimulationSection topic={id} simulation={data?.simulation} theory={data?.theory} lesson={data} />
        </PracticeSection>
      )}

      {hasQuiz && (
        <PracticeSection
          id="quiz"
          label="Knowledge check"
          title="Check what you learned"
          headingId="quiz-title"
          lede={`${data.quiz.length} questions, answered from the chapter. Passing completes this lesson, and you can retry as often as you like.`}
        >
          <QuizSection quiz={data?.quiz} lessonId={id} />
        </PracticeSection>
      )}

      {hasOpenQuestions && (
        <PracticeSection
          id="open-questions"
          label="Investigate"
          title="Open questions"
          headingId="open-questions-title"
          lede="Research lessons have no quiz. These are questions the field has not settled yet. Write down what you would expect under any of them, then read to the end of this page to complete the lesson."
        >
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
                    <OpenQuestionNote lessonId={id} index={idx} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </PracticeSection>
      )}
    </div>
  )

  return (
    <div className="lesson-container" data-level={data?.level} style={lessonTrackStyle}>
      {!isChapter && (
        <div className="lesson-contents-bar">
          <CurriculumContents currentId={id} />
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

      {loading && !isChapter && (
        <StatusMessage kind="loading" className="lesson-status">Loading the lesson.</StatusMessage>
      )}

      {(data || isChapter) && (
        <div className="lesson-layout">
          {isChapter ? (
            /* The chapter carries its own cover and section rail; the lab
               and the check follow it on the practice page. */
            <>
              <ChapterPageNav
                lessonId={id}
                pages={chapterPages}
                index={pageIndex}
                leading={<CurriculumContents currentId={id} />}
              />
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
          ) : (
            <div className="lesson-sections">
              <header className="lesson-page-header">
                <Link to={around ? `/learn?course=${around.course.key}` : '/learn'} className="redirect-link redirect-link--back redirect-chip--sm lesson-page-back">
                  <ChevronLeft size={13} aria-hidden="true" />
                  {around ? around.course.title : 'All courses'}
                </Link>
                <h1 className="lesson-page-title">{data.title}</h1>
              </header>
              <Suspense fallback={<StatusMessage kind="loading" className="lesson-status">Loading the lesson.</StatusMessage>}>
                <TheorySection lesson={data} />
              </Suspense>
            </div>
          )}

          {showTail && (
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

          {/* Only at the real end, and only once the lab and the questions
              it sits under have arrived: mounted earlier, a short loading
              tail would put the sentinel on screen and complete the lesson
              before there was anything to read. */}
          {isResearch && isLastChapterPage && data && (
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
