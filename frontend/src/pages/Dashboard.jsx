import { useState, useEffect, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, Check, ChevronDown, Lock,
} from 'lucide-react'

import { getProfile } from '../lib/auth.js'
import { openReview } from '../lib/reviewDialog.js'
import { getDueCount, loadDueCount, subscribeDueCount } from '../lib/reviewDue.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCompletionsDB, getQuizScoresDB, PASS_MARK } from '../lib/progress.js'
import { getActivityDays, streaks } from '../lib/activity.js'
import {
  getAchievements, loadProjectProgress, getStats, rankFromXp, syncAchievements,
} from '../lib/engagement.js'
import { badgeWall } from '../lib/badges.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { opensLesson, useEntitlements } from '../lib/entitlements.js'
import { TRACKS, LESSON_TITLES } from '../lib/lessons.js'
import { COURSES, courseFor, courseLessons, courseNumber, courseSpan } from '../lib/courses.js'
import { getLenis } from '../lib/smoothScroll.js'
import ActivityCalendar from '../components/ActivityCalendar'
import ProfileAbout from '../components/ProfileAbout'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { getCredits } from '../lib/credits.js'
import { effectivePlan, planUntilLabel } from '../lib/plan.js'
import './dashboard-sections.css'
import './Dashboard.css'

/**
 * The record: a signed-in reader's own sheet.
 *
 * Laid out as a sticky index beside one reading column. The index carries who
 * and how far (name, a quiet rank line) and the list of sections, and stays
 * put while the column scrolls. The column runs in the order a returning
 * reader acts on it: what to do next, today's review if any is due, the
 * courses, the knowledge checks (the only other place with a learning action),
 * the habit, the badges, and the profile last because it is edited rarely.
 *
 * What it reads, and in what order: independent requests, drawn as each one
 * lands. Only lesson completions gate the page, because Continue, the course
 * list and the standfirst are all derived from them and they cannot fail
 * (see below). Every other source has its own status (loading, ok, failed)
 * and its section draws its own placeholder or its own error with a retry,
 * so one slow request no longer holds up the one action a returning reader
 * came for. A failed source is drawn as "could not load", never as a zero:
 * "0 badges" or "notebook is empty" over a network error reads exactly like a
 * new account, which is a false statement about someone's work.
 *
 * Badges are read as held, then the server is asked to award anything newly
 * earned (idempotent, derived from the stats view) and they are read again
 * only if it awarded something. The sync never blocks a section.
 *
 * Two sources still cannot report a failure: lesson completions fall back to
 * localStorage (progress.js, on purpose) and the activity days to an empty
 * list (activity.js). Both are noted where they are drawn.
 */

const LEVEL_WORD = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  hardware: 'Hardware',
  advance: 'Advanced',
  advanced: 'Advanced',
  research: 'Research',
}

/** One figure on the strip: a billed numeral over its caption, linking to where it lives. */
function Figure({ value, label, sub, to }) {
  return (
    <Link to={to} className="record-figure is-link">
      <span className="record-figure-value">{value}</span>
      <span className="record-figure-label">{label}</span>
      {sub && <span className="record-figure-sub">{sub}</span>}
    </Link>
  )
}

/** "Qubits and Gates: Quantum Computation 1, lesson 2 of 7", from the course model. */
function resumeMeta(next) {
  const course = courseFor(next.id)
  if (!course) return next.track.topic
  return `${course.short}: ${course.title} · lesson ${course.lessons.indexOf(next.id) + 1} of ${course.lessons.length}`
}

/**
 * Scroll the shell to a section. The shell's scroller is a div driven by
 * Lenis when motion is allowed, so a bare hash jump would fight it. The
 * offset clears the sticky index strip on narrow screens.
 */
function jumpTo(id) {
  const el = document.getElementById(id)
  if (!el) return
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 63.999rem)').matches
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(el, { offset: narrow ? -64 : -16 })
  else el.scrollIntoView({ block: 'start' })
}

function scrollerOf(el) {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll') return node
  }
  return document.scrollingElement || document.documentElement
}

/**
 * The last section whose top has passed a reading line a third of the way
 * down. Near the end of the page the line slides towards the bottom edge, so
 * the closing sections, which can never scroll up to a third of the way, still
 * take the highlight in turn. A click pins its section until the reader
 * scrolls by hand, because a jump to a short closing section can stop short of
 * the line, or not move at all when the page is already at its end.
 */
function useActiveSection(ids, ready) {
  const [active, setActive] = useState(ids[0])
  const pinned = useRef(false)
  const key = ids.join(' ')
  useEffect(() => {
    if (!ready || typeof window === 'undefined') return undefined
    // Resolved once: this runs on every scrolled frame, and neither the
    // sections nor the scroller change while the page is ready.
    const els = key.split(' ').map(id => document.getElementById(id)).filter(Boolean)
    if (!els.length) return undefined
    const scroller = scrollerOf(els[0])
    let frame = 0
    const measure = () => {
      frame = 0
      if (pinned.current) return
      const view = window.innerHeight
      const left = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop
      const base = view * 0.3
      const line = left < view - base ? view - Math.max(left, 0) : base
      let current = els[0].id
      for (const el of els) if (el.getBoundingClientRect().top <= line) current = el.id
      setActive(current)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure) }
    const onHand = () => { pinned.current = false }
    const hand = ['wheel', 'touchmove', 'keydown', 'pointerdown']
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', onScroll)
    for (const type of hand) window.addEventListener(type, onHand, { capture: true, passive: true })
    measure()
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
      for (const type of hand) window.removeEventListener(type, onHand, { capture: true })
      if (frame) cancelAnimationFrame(frame)
    }
  }, [key, ready])
  const pin = useCallback(id => {
    pinned.current = true
    setActive(id)
  }, [])
  return [active, pin]
}

/**
 * Whether a horizontally scrolling list has more to its right, so the strip
 * can fade its edge. A hidden scrollbar with no cue hides the last tabs.
 */
function useMoreToTheRight(ref, ready) {
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!ready || !el) return undefined
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
    check()
    el.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      el.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [ref, ready])
  return more
}

/** Today's review count from the shared store the header reads too. */
function useDueCount() {
  const [due, setDue] = useState(getDueCount)
  useEffect(() => {
    const off = subscribeDueCount(setDue)
    loadDueCount()
    return off
  }, [])
  return due
}

/** The lib helpers answer null for a failed read; here a failure must reject. */
const orFail = value => {
  if (value === null || value === undefined) throw new Error('not loaded')
  return value
}

/** Every source the record reads besides completions, one request each. */
const SOURCES = {
  profile: () => getProfile(),
  scores: () => getQuizScoresDB().then(orFail),
  activity: () => getActivityDays(365).then(orFail),
  stats: () => getStats().then(orFail),
  badges: () => getAchievements().then(orFail),
  projects: () => loadProjectProgress().then(orFail),
  credits: () => getCredits(),
}
const SOURCE_KEYS = Object.keys(SOURCES)
const ALL_LOADING = Object.fromEntries(SOURCE_KEYS.map(k => [k, 'loading']))

export default function Dashboard() {
  // RequireAuth resolved the session before this route mounted, so the page
  // only has its own data to load.
  const user = useAuthUser()
  const [completions, setCompletions] = useState(null)
  const [data, setData] = useState({})
  const [status, setStatus] = useState(ALL_LOADING)
  const { ent } = useEntitlements(user)
  const due = useDueCount()
  const stripRef = useRef(null)
  // Bumped per user (and on unmount), so an answer for a previous load is dropped.
  const generation = useRef(0)

  // Sets state only once the request answers; a retry marks the section
  // loading itself, before calling this.
  const load = useCallback((key, gen) => {
    return SOURCES[key]().then(
      value => {
        if (generation.current !== gen) return
        setData(d => ({ ...d, [key]: value }))
        setStatus(s => ({ ...s, [key]: 'ok' }))
      },
      () => {
        if (generation.current === gen) setStatus(s => ({ ...s, [key]: 'failed' }))
      },
    )
  }, [])

  useEffect(() => {
    const gen = ++generation.current
    getCompletionsDB().then(rows => {
      if (generation.current === gen) setCompletions(rows || [])
    })
    for (const key of SOURCE_KEYS) load(key, gen)
    syncAchievements().then(awarded => {
      if (generation.current === gen && awarded?.length) load('badges', gen)
    })
    return () => { generation.current += 1 }
  }, [user, load])

  const retryOne = useCallback(key => {
    setStatus(s => ({ ...s, [key]: 'loading' }))
    load(key, generation.current)
  }, [load])
  const retryFailed = useCallback(() => {
    for (const key of SOURCE_KEYS) if (status[key] === 'failed') retryOne(key)
  }, [retryOne, status])

  // Stable identity so ProfileAbout does not re-render on every dashboard tick.
  const handleProfileSaved = useCallback(saved => {
    if (saved) setData(d => ({ ...d, profile: saved }))
  }, [])

  const failed = Object.fromEntries(SOURCE_KEYS.map(k => [k, status[k] === 'failed']))
  const pending = Object.fromEntries(SOURCE_KEYS.map(k => [k, status[k] === 'loading']))
  const profile = data.profile ?? null
  const scores = data.scores ?? null
  const activeDays = data.activity ?? []
  const stats = data.stats ?? null
  const badges = data.badges ?? null
  const projects = data.projects ?? null
  const credits = data.credits ?? null
  // The plan is read off the profile (0020), so it lands with the name and
  // is drawn only once the profile has: null draws nothing, never 'free'.
  const plan = effectivePlan(profile)
  const planUntil = planUntilLabel(profile)

  // Best quiz score per lesson.
  const bestByLesson = {}
  for (const s of scores || []) {
    const pct = s.total ? s.score / s.total : 0
    if (!(s.lesson_id in bestByLesson) || pct > bestByLesson[s.lesson_id].pct) {
      bestByLesson[s.lesson_id] = { pct, ...s }
    }
  }
  const quizzesTaken = Object.keys(bestByLesson).length
  const showChecks = quizzesTaken > 0 || failed.scores

  const sections = [
    { id: 'continue', label: 'Continue' },
    { id: 'courses', label: 'Courses' },
    ...(showChecks ? [{ id: 'checks', label: 'Knowledge checks' }] : []),
    { id: 'activity', label: 'Activity' },
    { id: 'badges', label: 'Badges' },
    { id: 'profile', label: 'Profile' },
  ]
  const ready = completions !== null
  const [activeSection, pinSection] = useActiveSection(sections.map(s => s.id), ready)
  const moreInStrip = useMoreToTheRight(stripRef, ready)

  if (!ready) {
    return (
      <div className="dash-loading">
        <StatusMessage kind="loading">Loading your record.</StatusMessage>
      </div>
    )
  }

  const completed = new Set(completions.map(c => c.lesson_id))
  const totalLessons = TRACKS.reduce((n, t) => n + t.lessons.length, 0)
  const doneCount = TRACKS.reduce(
    (n, t) => n + t.lessons.filter(l => completed.has(l.id)).length, 0,
  )
  const overallPct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0

  const { current: localStreak } = streaks(activeDays)
  // Prefer the view: it counts every login day the account has, where the
  // calendar only asked for a year.
  const streak = stats?.current_streak ?? localStreak

  // Without the view there is no XP to read, so the fallback re-uses the one
  // term of the formula this page can see: 100 a lesson. It understates, which
  // is the right direction to be wrong in.
  const rank = rankFromXp(stats?.xp ?? doneCount * 100)
  const wall = badgeWall(badges || [])
  const earnedBadges = wall.filter(b => b.earned)
  const lockedBadges = wall.filter(b => !b.earned)

  // The rule for "what comes next" belongs to curriculum.js; the paywall's
  // answer goes in with it, so Continue never points into a locked lesson.
  // While the plan loads nothing counts as locked (the lesson route refuses).
  const { next, lockedAhead } = curriculumProgress(completed, {
    signedIn: true,
    canOpen: id => opensLesson(ent, id) !== false,
  })
  const currentCourse = next ? courseFor(next.id) : null
  const freeTierDone = !next && lockedAhead > 0

  // Counts from the view first, then from the rows this page holds; when
  // neither answered the figure says so rather than printing a zero.
  const projectsDone = stats?.projects_completed
    ?? projects?.filter(p => p.status === 'completed').length
    ?? null
  const projectsOpen = stats?.projects_in_progress
    ?? projects?.filter(p => p.status === 'in_progress').length
    ?? null
  const notes = stats?.notes_count ?? null
  // A figure is still loading while any source it could be read from is.
  const projectsPending = projectsDone === null && (pending.stats || pending.projects)
  const notesPending = notes === null && pending.stats

  const anyFailed = Object.values(failed).some(Boolean)

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null

  const recent = [...completions]
    .filter(c => c?.completed_at)
    .sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)))
    .slice(0, 5)

  function onIndexClick(e, id) {
    e.preventDefault()
    pinSection(id)
    jumpTo(id)
  }

  let resumeCap = 'Course complete'
  let resumeTitle = 'You have completed every lesson in the course'
  let resumeSub = 'The projects are where the course goes next.'
  if (next) {
    resumeCap = doneCount === 0 ? 'Start here' : 'Pick up where you left off'
    resumeTitle = next.label
    resumeSub = resumeMeta(next)
  } else if (freeTierDone) {
    resumeCap = 'Free lessons complete'
    resumeTitle = 'You have finished the free lessons'
    resumeSub = `${lockedAhead} more ${lockedAhead === 1 ? 'lesson opens' : 'lessons open'} with Pro or a course unlock.`
  }

  return (
    <div className="record-page">
      {/* ── Index rail ─────────────────────────────────────── */}
      <aside className="record-rail">
        <div className="record-id">
          {user.avatar
            ? <img src={user.avatar} alt="" className="record-avatar" referrerPolicy="no-referrer" />
            : <span className="record-avatar" aria-hidden="true">{user.initials}</span>}
          <div className="record-id-text">
            <h1 className="record-title">{profile?.full_name || user.name}</h1>
            {plan && (
              <p className="record-plan">
                <span className={`record-plan-tag is-${plan}`}>{plan === 'pro' ? 'Pro' : 'Free plan'}</span>
                {plan === 'pro' && planUntil && <span className="record-plan-until">until {planUntil}</span>}
                {plan === 'free' && ent?.paywall && <Link to="/pricing" className="redirect-chip redirect-chip--sm record-plan-link">See Pro <ArrowRight size={14} aria-hidden="true" /></Link>}
              </p>
            )}
            <p className="record-standfirst">
              {doneCount === 0
                ? 'Nothing recorded yet.'
                : `${doneCount} of ${totalLessons} lessons complete${memberSince ? `, since ${memberSince}` : ''}.`}
            </p>
          </div>
        </div>

        {/* Motivation is quiet: one line and a thin bar, not a billed title.
            Held until the stats view answers, so the rank does not jump from
            the fallback to the real one. */}
        {pending.stats ? (
          <p className="record-rank record-rank-line" role="status">Working out your rank.</p>
        ) : (
          <div className="record-rank">
            <p className="record-rank-line">
              Rank {rank.level}, <strong className="record-rank-name">{rank.name}</strong>.{' '}
              <span className="record-rank-xp">
                {rank.xp.toLocaleString()} XP
                {rank.next ? `, ${rank.toNext.toLocaleString()} to ${rank.next.name}` : ', the highest rank'}
              </span>
            </p>
            <div
              className="record-rank-bar"
              role="img"
              aria-label={rank.next ? `${rank.pct}% of the way to ${rank.next.name}` : 'Highest rank'}
            >
              <span style={{ transform: `scaleX(${rank.pct / 100})` }} />
            </div>
          </div>
        )}

        <nav
          className={`record-index${moreInStrip ? ' has-more' : ''}`}
          aria-label="On this page"
        >
          <ul ref={stripRef}>
            {sections.map(s => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={e => onIndexClick(e, s.id)}
                  className={activeSection === s.id ? 'is-active' : undefined}
                  aria-current={activeSection === s.id ? 'location' : undefined}
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="record-elsewhere" aria-label="Your account">
          <button type="button" className="record-elsewhere-button" onClick={openReview} aria-haspopup="dialog">Daily Five</button>
          <Link to="/certificate">Certificates</Link>
          <Link to="/credits">Credits</Link>
          <Link to="/settings">Settings</Link>
        </nav>
      </aside>

      <div className="record-main">
        {anyFailed && (
          <StatusMessage kind="error" onRetry={retryFailed} className="record-failed">
            Some of your record did not load. What did load is shown; the rest says so.
          </StatusMessage>
        )}

        {/* ── Continue, with today's review and the figures beneath it ── */}
        <div className="record-lead">
          <section id="continue" className="record-resume" aria-labelledby="record-resume-title">
            <div className="record-resume-text">
              <span className="record-resume-cap">{resumeCap}</span>
              <h2 id="record-resume-title" className="record-resume-title">{resumeTitle}</h2>
              <span className="record-resume-sub">{resumeSub}</span>
            </div>

            {next && (
              <Link to={`/lesson/${next.id}${next.track.suffix || ''}`} className="record-resume-go">
                {doneCount === 0 ? 'Start' : 'Continue'} <ArrowRight size={20} aria-hidden="true" />
              </Link>
            )}
            {!next && freeTierDone && (
              <Link to="/learn" className="record-resume-go">
                Unlock the next course <ArrowRight size={20} aria-hidden="true" />
              </Link>
            )}
            {!next && !freeTierDone && (
              <Link to="/projects" className="record-resume-go">
                Open projects <ArrowRight size={20} aria-hidden="true" />
              </Link>
            )}

            <div className="record-resume-meter" aria-hidden="true">
              <span style={{ transform: `scaleX(${overallPct / 100})` }} />
            </div>
          </section>

          {due > 0 && (
            <div className="record-review" role="status">
              <p className="record-review-text">
                <strong>{due} review {due === 1 ? 'question' : 'questions'} due today.</strong>{' '}
                Answering them on separate days is what the certificate counts.
              </p>
              <button type="button" className="btn-secondary btn-sm" onClick={openReview} aria-haspopup="dialog">
                Start review
              </button>
            </div>
          )}

          {/* ── Figures: only the ones that lead somewhere and appear nowhere else ── */}
          <section className="record-figures" aria-label="Summary figures">
            <Figure
              to="/projects"
              label="Projects done"
              value={projectsDone ?? '·'}
              sub={projectsPending
                ? 'Loading'
                : projectsDone === null
                  ? 'Could not load'
                  : projectsOpen ? `${projectsOpen} in progress` : 'None open'}
            />
            <Figure
              to="/notebook"
              label="Notes"
              value={notes ?? '·'}
              sub={notesPending ? 'Loading' : notes === null ? 'Could not load' : notes === 0 ? 'Notebook is empty' : 'In your notebook'}
            />
            <Figure
              to="/credits"
              label="Credits"
              value={credits ? credits.balance.toLocaleString() : '·'}
              sub={credits ? 'Earned or bought' : pending.credits ? 'Loading' : 'Could not load'}
            />
          </section>
        </div>

        {/* ── Courses ──────────────────────────────────────── */}
        <section id="courses" className="record-section" aria-labelledby="courses-title">
          <header className="record-section-head">
            <h2 id="courses-title" className="record-section-title">Courses</h2>
            <span className="record-section-count">{doneCount} of {totalLessons} lessons</span>
          </header>

          <ul className="record-courses">
            {COURSES.filter(course => course.lessons.length).map(course => {
              const lessons = courseLessons(course)
              const done = lessons.filter(l => completed.has(l.id)).length
              const span = courseSpan(course).map(k => LEVEL_WORD[k] || k)
              const levels = span.length > 1 ? `${span[0]} to ${span[span.length - 1]}` : span[0]
              const isCurrent = currentCourse?.key === course.key
              const isDone = done === lessons.length && !course.planned.length
              return (
                <li key={course.key}>
                  <details
                    className={`record-course${isCurrent ? ' is-current' : ''}${isDone ? ' is-done' : ''}`}
                    open={isCurrent || undefined}
                  >
                    <summary>
                      <span className="record-course-num">{courseNumber(course)}</span>
                      <span className="record-course-id">
                        <span className="record-course-title">
                          {course.title}
                          {isDone && <span className="sr-only"> (complete)</span>}
                        </span>
                        <span className="record-course-meta">
                          {levels}
                          {isCurrent && <b> · in progress</b>}
                        </span>
                      </span>
                      <span className="record-course-bar" aria-hidden="true">
                        {lessons.map(l => (
                          <i key={l.id} className={completed.has(l.id) ? 'is-done' : undefined} />
                        ))}
                      </span>
                      <span className="record-course-count">
                        {isDone ? <Check size={16} aria-hidden="true" /> : null}
                        {done}/{lessons.length}
                        <span className="sr-only"> lessons complete</span>
                      </span>
                      <ChevronDown size={18} className="record-course-chev" aria-hidden="true" />
                    </summary>

                    <ol className="record-lessons">
                      {lessons.map((l, i) => {
                        const isDoneLesson = completed.has(l.id)
                        const isNext = next?.id === l.id
                        return (
                          <li key={l.id} className={`${isDoneLesson ? 'is-done' : ''}${isNext ? ' is-next' : ''}`.trim() || undefined}>
                            <span className="record-lesson-n">{i + 1}</span>
                            <Link to={`/lesson/${l.id}${l.track?.suffix || ''}`} className="record-lesson-name">
                              {isDoneLesson ? <s>{l.label}</s> : l.label}
                              {isDoneLesson && <span className="sr-only"> (complete)</span>}
                            </Link>
                            <span className="record-lesson-level">{LEVEL_WORD[l.level] || ''}</span>
                            <span className="record-lesson-state">
                              {isDoneLesson ? 'Done' : isNext ? 'Up next' : ''}
                            </span>
                          </li>
                        )
                      })}
                    </ol>
                    <Link to={`/learn?course=${course.key}`} className="redirect-link record-course-open">
                      Course page <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  </details>
                </li>
              )
            })}
          </ul>
        </section>

        {/* ── Knowledge checks ─────────────────────────────── */}
        {showChecks && (
          <section id="checks" className="record-section" aria-labelledby="checks-title">
            <header className="record-section-head">
              <h2 id="checks-title" className="record-section-title">Knowledge checks</h2>
              {!failed.scores && (
                <span className="record-section-count">
                  {quizzesTaken} taken · pass mark {Math.round(PASS_MARK * 100)}%
                </span>
              )}
            </header>

            {failed.scores
              ? (
                <StatusMessage kind="error" onRetry={() => retryOne('scores')}>
                  Your knowledge check scores did not load. Your results are safe; try again.
                </StatusMessage>
              )
              : (
                <ul className="record-checks">
                  {Object.values(bestByLesson)
                    .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))
                    .map(q => {
                      const passed = q.pct >= PASS_MARK
                      return (
                        <li key={q.lesson_id} className={`record-check${passed ? ' is-good' : ' is-low'}`}>
                          <span className="record-check-name">
                            {LESSON_TITLES[q.lesson_id] || q.lesson_id}
                          </span>
                          {/* Graded against the pass mark, not an arbitrary scale:
                              the row must agree with whether the lesson is done. */}
                          <span className="record-check-bar" aria-hidden="true" style={{ '--_pass': `${PASS_MARK * 100}%` }}>
                            <span style={{ transform: `scaleX(${q.pct})` }} />
                          </span>
                          <span className="record-check-score">
                            {q.score}/{q.total} · {Math.round(q.pct * 100)}%
                          </span>
                          <span className="record-check-action">
                            {passed
                              ? <span className="record-check-pass">Passed</span>
                              : (
                                <Link to={`/lesson/${q.lesson_id}`} className="redirect-link">
                                  Retry <span className="sr-only">{LESSON_TITLES[q.lesson_id] || q.lesson_id}</span>
                                  <ArrowRight size={13} aria-hidden="true" />
                                </Link>
                              )}
                          </span>
                        </li>
                      )
                    })}
                </ul>
              )}
          </section>
        )}

        {/* ── Activity ─────────────────────────────────────── */}
        <section id="activity" className="record-section" aria-labelledby="activity-title">
          <header className="record-section-head">
            <h2 id="activity-title" className="record-section-title">Activity</h2>
            <span className="record-section-count">
              {(pending.stats || pending.activity) && stats?.current_streak == null
                ? 'Loading streak'
                : failed.activity && stats?.current_streak == null
                  ? 'Streak did not load'
                  : streak > 0 ? `${streak} day streak` : 'No current streak'}
            </span>
          </header>

          <div className="record-activity">
            {pending.activity ? (
              <StatusMessage kind="loading">Loading your activity.</StatusMessage>
            ) : failed.activity ? (
              <StatusMessage kind="error" onRetry={() => retryOne('activity')}>
                Your activity calendar did not load. Lessons you completed are still listed.
              </StatusMessage>
            ) : (
              <ActivityCalendar
                days={activeDays}
                completions={completions}
                lessonTitles={LESSON_TITLES}
              />
            )}

            <div className="record-recent">
              <h3 className="record-sub-title">Recently completed</h3>
              {recent.length === 0
                ? <p className="record-empty">Lessons you finish are listed here with the day you finished them.</p>
                : (
                  <ol>
                    {recent.map(row => (
                      <li key={`${row.lesson_id}-${row.completed_at}`}>
                        <Link to={`/lesson/${row.lesson_id}`}>{LESSON_TITLES[row.lesson_id] || row.lesson_id}</Link>
                        <time dateTime={String(row.completed_at).slice(0, 10)}>
                          {new Date(row.completed_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                        </time>
                      </li>
                    ))}
                  </ol>
                )}
            </div>
          </div>
        </section>

        {/* ── Badges ───────────────────────────────────────── */}
        <section id="badges" className="record-section" aria-labelledby="badges-title">
          <header className="record-section-head">
            <h2 id="badges-title" className="record-section-title">Badges</h2>
            {status.badges === 'ok' && (
              <span className="record-section-count">{earnedBadges.length} of {wall.length} earned</span>
            )}
          </header>

          {pending.badges
            ? <StatusMessage kind="loading">Loading your badges.</StatusMessage>
            : failed.badges
            ? (
              <StatusMessage kind="error" onRetry={() => retryOne('badges')}>
                Your badges did not load. Any badge you hold is still yours; try again.
              </StatusMessage>
            )
            : (
              <>
                {earnedBadges.length > 0
                  ? (
                    <ul className="record-badges">
                      {earnedBadges.map(badge => <BadgeRow key={badge.key} badge={badge} />)}
                    </ul>
                  )
                  : <p className="record-empty">No badges yet. Each one below says what earns it.</p>}

                {lockedBadges.length > 0 && (
                  <details className="record-badges-more" open={earnedBadges.length === 0 || undefined}>
                    <summary>
                      {earnedBadges.length === 0
                        ? `All ${lockedBadges.length} badges`
                        : `${lockedBadges.length} badges still to earn`}
                      <ChevronDown size={16} className="record-course-chev" aria-hidden="true" />
                    </summary>
                    <ul className="record-badges">
                      {lockedBadges.map(badge => <BadgeRow key={badge.key} badge={badge} />)}
                    </ul>
                  </details>
                )}
              </>
            )}
        </section>

        {/* ── Profile ──────────────────────────────────────── */}
        <section id="profile" className="record-section" aria-labelledby="profile-title">
          <header className="record-section-head">
            <h2 id="profile-title" className="record-section-title">Profile</h2>
            <Link to="/settings" className="redirect-link">
              Account settings <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </header>
          <div className="record-profile">
            {/* Mounted only once the profile has answered: the editor seeds
                its fields from it once, and an empty seed would overwrite
                the stored bio on Save. */}
            {pending.profile
              ? <StatusMessage kind="loading">Loading your profile.</StatusMessage>
              : (
                <ProfileAbout
                  profile={profile}
                  loadFailed={failed.profile}
                  onRetry={() => retryOne('profile')}
                  onSaved={handleProfileSaved}
                />
              )}
          </div>
        </section>
      </div>
    </div>
  )
}

/** One badge: earned is inverted and says so in words too, not only by colour. */
function BadgeRow({ badge }) {
  return (
    <li
      className={`record-badge${badge.earned ? ' is-earned' : ''}`}
      title={badge.earned
        ? (badge.earnedAt ? `Earned ${new Date(badge.earnedAt).toLocaleDateString()}` : 'Earned')
        : badge.hint}
    >
      <span className="record-badge-icon" aria-hidden="true">
        {badge.earned ? <badge.icon size={18} /> : <Lock size={14} />}
      </span>
      <span className="record-badge-text">
        <span className="record-badge-title">
          {badge.title}
          <span className="sr-only">{badge.earned ? ' (earned)' : ' (not earned yet)'}</span>
        </span>
        <span className="record-badge-hint">
          {badge.hint}
          {badge.earned && badge.earnedAt && (
            <>
              {' '}
              <span className="record-badge-date">
                Earned {new Date(badge.earnedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}.
              </span>
            </>
          )}
        </span>
      </span>
    </li>
  )
}
