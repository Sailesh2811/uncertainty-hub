import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, CornerDownRight } from 'lucide-react'
import { CHECKPOINTS, REQUIRED_LENGTH, pathState } from '../lib/qpath.js'
import { opensLab, opensLesson, opensProject, useEntitlements } from '../lib/entitlements.js'
import { useCompleted } from '../lib/useCompleted.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import {
  fetchAssessmentAttempts, fetchChallengeAttempts,
  summariseChallengeAttempts, summariseTestAttempts,
} from '../lib/assessment/attempts.js'
import { getProjectProgress } from '../lib/engagement.js'
import { getLessonPosition } from '../lib/lastRead.js'
import { chapterPagePath, chapterPagesFor } from '../components/chapters/chapterPages.js'
import { getLenis } from '../lib/smoothScroll.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import Checkpoint from '../components/qpath/Checkpoint.jsx'
import './QPath.css'

/**
 * Q-Path — the whole course as one chain, and the one screen that answers
 * "where am I".
 *
 * User: a signed-in reader, on their second visit or their twentieth. Task:
 * find the next thing to do without reconstructing the syllabus. Outcome:
 * they press one button and are back in the work.
 *
 * /learn answers a different question, "what is in this course", with a grid
 * of subject cards. A grid is a good catalogue and a poor map: it has no
 * before and after, so the reader has to hold the order in their own head.
 * Q-Path is the order, drawn. The chain itself is lib/qpath.js, which derives
 * it from the rosters and knows nothing about any account; this page is the
 * other half, folding one reader's record on to it.
 *
 * Three decisions worth keeping:
 *
 *  - **One primary action, and it is on the path, not above it.** The
 *    masthead counts and orients, the current node carries the button. A
 *    "continue" band at the top plus a billed node in the chain would be two
 *    answers to one question, which is the thing the design rules forbid.
 *
 *  - **The page opens where the reader is, but only once they are somewhere.**
 *    A returning reader is scrolled to their node, because finished work
 *    above and open work below is the whole point of a path. A fresh account
 *    is left at the top, where the first checkpoint and the first lesson are
 *    already the first thing on screen. The scroll runs in an effect rather
 *    than a layout effect so it lands after Layout's own scroll reset, and it
 *    goes through Lenis when Lenis is driving, the same way Layout does.
 *
 *  - **Four reads, four different failure policies, and none of them blanks
 *    the page.** Lesson progress is the server's and the chain waits for it,
 *    because a path drawn from an empty set would bill lesson one at someone
 *    on lesson twenty. The other three are derived records: attempts and
 *    project rows degrade to a stated gap ("we could not read your practice
 *    results"), never to a silent "not attempted", and entitlements that have
 *    not answered lock nothing, since the route is what actually refuses.
 */

/** What the button on the current node says, by kind. */
const ACTION_LABELS = {
  lesson: 'Read the lesson',
  lab: 'Open the 3D lab',
  test: 'Take the practice test',
  challenge: 'Try the challenge',
  project: 'Open the project',
}

/**
 * Where this lesson was left on this device, so the button resumes rather
 * than restarting. A lesson already finished opens at the top: going back to
 * it is a re-read, not a resume. Same rule, same helpers, as /learn.
 */
function lessonResume(id) {
  const pages = chapterPagesFor(id)
  const pos = getLessonPosition(id)
  if (!pages || !pos || pos.pageIndex <= 0 || pos.pageIndex >= pages.length) return null
  return { page: pos.pageIndex + 1, of: pages.length, path: chapterPagePath(id, pages[pos.pageIndex]) }
}

function actionFor(node, locked) {
  if (!node) return null
  // The reader's next step can be one their plan does not open. The honest
  // action there is the price, and the route is the only place that knows it,
  // so the button still goes to the node and Paywall.jsx does the talking.
  if (locked) return { href: node.href, label: 'See what unlocks it' }
  if (node.kind === 'lesson') {
    const resume = lessonResume(node.key)
    if (resume) return { href: resume.path, label: `Resume on page ${resume.page} of ${resume.of}` }
  }
  return { href: node.href, label: ACTION_LABELS[node.kind] ?? 'Open it' }
}

/**
 * Test and challenge results, as one read.
 *
 * attempts.js swallows nothing by design, so a failure arrives as a thrown
 * message rather than an empty list. That matters more here than anywhere:
 * an empty map would draw every check on the path as never attempted, and a
 * reader who passed six of them would be told to go and take them again.
 */
function useAttempts(userId) {
  const [state, setState] = useState({ tests: {}, challenges: {}, loaded: false, error: null })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    if (!userId) return undefined
    let alive = true
    Promise.all([fetchAssessmentAttempts(), fetchChallengeAttempts()]).then(
      ([tests, challenges]) => {
        if (!alive) return
        setState({
          tests: summariseTestAttempts(tests),
          challenges: summariseChallengeAttempts(challenges),
          loaded: true,
          error: null,
        })
      },
      (err) => { if (alive) setState({ tests: {}, challenges: {}, loaded: true, error: err.message }) },
    )
    return () => { alive = false }
  }, [userId, attempt])

  return { ...state, retry }
}

/** Capstone rows, keyed by slug. engagement.js warns and returns [] on failure. */
function useProjectRows(userId) {
  const [rows, setRows] = useState({})
  useEffect(() => {
    if (!userId) return undefined
    let alive = true
    getProjectProgress().then((list) => {
      if (alive) setRows(Object.fromEntries(list.map((r) => [r.project_slug, r])))
    })
    return () => { alive = false }
  }, [userId])
  return rows
}

/** Scroll the app shell so `el` sits a little below the top of the view. */
function scrollShellTo(el, { smooth }) {
  const scroller = el?.closest('.app-shell-content-scroll')
  if (!el || !scroller) return
  const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
  const y = Math.max(0, scroller.scrollTop + top - 140)
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(y, { immediate: !smooth, force: true })
  else scroller.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' })
}

export default function QPath() {
  const user = useSessionUser()
  const userId = user?.id
  const completed = useCompleted(userId)
  const { ent, error: entError, retry: retryEnt } = useEntitlements(user ?? null)
  const attempts = useAttempts(userId)
  const projects = useProjectRows(userId)

  const currentRef = useRef(null)
  const landed = useRef(false)

  /* The paywall's answer per node. Null while the plan is loading or after a
     failed read, and null is not locked: the route refuses, and a padlock
     that disappears a second later on a Pro account is the worse flash. This
     is the rule lib/useResume.js already follows. */
  const opens = useMemo(() => {
    if (!ent) return null
    return (node) => {
      switch (node.kind) {
        case 'lesson': return opensLesson(ent, node.key)
        case 'project': return opensProject(ent, node.key)
        case 'lab': return opensLab(ent, node.key)
        default: return true
      }
    }
  }, [ent])

  const path = useMemo(
    () => pathState(
      { completed: completed ?? new Set(), tests: attempts.tests, challenges: attempts.challenges, projects },
      opens,
    ),
    [completed, attempts.tests, attempts.challenges, projects, opens],
  )

  const ready = completed !== null
  /* Named rather than read as `path.current` at each use: the hooks lint rule
     reads any `.current` in a dependency list as a ref, which this is not. */
  const here = path.current
  const hereLocked = here ? path.state[here.id] === 'locked' : false
  const action = useMemo(() => actionFor(here, hereLocked), [here, hereLocked])

  /* Open on the reader's own node, once, and only once they have one worth
     opening on. A fresh account stays at the top: there, the first node is
     already the first thing on screen and the checkpoint above it is the
     introduction they need. */
  useEffect(() => {
    if (landed.current || !ready || !attempts.loaded) return
    landed.current = true
    if (path.doneCount === 0 || !currentRef.current) return
    scrollShellTo(currentRef.current, { smooth: false })
  }, [ready, attempts.loaded, path.doneCount])

  const jump = useCallback(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollShellTo(currentRef.current, { smooth: !reduce })
  }, [])

  return (
    <div className="qpath-page">
      <header className="qp-masthead">
        <p className="qp-eyebrow">Q-Path</p>
        <h1 className="qp-title">One chain, start to frontier</h1>
        <p className="qp-standfirst">
          Every lesson, 3D lab, check and capstone on the course, in the order they are
          meant to be met. What you have finished is behind you, the next thing is marked,
          and nothing further down is closed off: read ahead whenever you want to.
        </p>

        <div className="qp-stand">
          {!ready ? (
            <p className="qp-stand-count" aria-live="polite">Reading your record.</p>
          ) : here ? (
            <>
              <p className="qp-stand-count">
                <strong>{path.doneCount}</strong> of {REQUIRED_LENGTH} done
                <span aria-hidden="true"> {'·'} </span>
                {path.checkpoint ? `Checkpoint ${path.checkpoint.number}, ${path.checkpoint.short}` : null}
              </p>
              <button type="button" className="qp-jump" onClick={jump}>
                <CornerDownRight size={15} aria-hidden="true" />
                Jump to {here.label}
              </button>
            </>
          ) : (
            <>
              <p className="qp-stand-count">
                <strong>{path.doneCount}</strong> of {REQUIRED_LENGTH} done. You have finished the path.
              </p>
              <Link className="qp-jump" to="/certificate">
                <Award size={15} aria-hidden="true" />
                Open your certificate
              </Link>
            </>
          )}
        </div>

        {entError && (
          <StatusMessage kind="error" onRetry={retryEnt} className="qp-notice">
            We could not read what your plan opens, so nothing below is marked as locked.
            A lesson you have not bought will say so when you open it.
          </StatusMessage>
        )}
        {attempts.error && (
          <StatusMessage kind="error" onRetry={attempts.retry} className="qp-notice">
            We could not read your practice results, so the checks below may look unattempted.
          </StatusMessage>
        )}
      </header>

      {!ready ? (
        <StatusMessage kind="loading" className="qp-notice">Drawing your path.</StatusMessage>
      ) : (
        <div className="qp-chain">
          {CHECKPOINTS.map((checkpoint) => (
            <Checkpoint
              key={checkpoint.key}
              checkpoint={checkpoint}
              state={path.state}
              done={path.done}
              currentId={here?.id ?? null}
              currentRef={currentRef}
              action={action}
            />
          ))}
        </div>
      )}
    </div>
  )
}
