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
import { COURSES, courseFor, courseLessons, courseSpan } from '../lib/courses.js'
import { getLenis } from '../lib/smoothScroll.js'
import ActivityCalendar from '../components/ActivityCalendar'
import ProfileAbout from '../components/ProfileAbout'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { getCredits } from '../lib/credits.js'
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
 * What it reads, and why it can read all of it at once: independent requests.
 * Each source that can fail reports the failure (null) rather than an empty
 * answer, and the page tracks which ones failed. A failed source is drawn as
 * "could not load" with one retry for the page, never as a zero: "0 badges"
 * or "notebook is empty" over a network error reads exactly like a new
 * account, which is a false statement about someone's work.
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

/** "Course 1: Quantum Foundations, lesson 2 of 5", from the course model. */
function resumeMeta(next) {
  const course = courseFor(next.id)
  if (!course) return next.track.topic
  return `Course ${course.number}: ${course.title} · lesson ${course.lessons.indexOf(next.id) + 1} of ${course.lessons.length}`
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

/** The section currently under the top third of the viewport. */
function useActiveSection(ids, ready) {
  const [active, setActive] = useState(ids[0])
  const key = ids.join(' ')
  useEffect(() => {
    if (!ready || typeof IntersectionObserver === 'undefined') return undefined
    const seen = new Map()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting)
      const first = key.split(' ').find(id => seen.get(id))
      if (first) setActive(first)
    }, { rootMargin: '-15% 0px -70% 0px' })
    for (const id of key.split(' ')) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [key, ready])
  return active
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

/** Wrap a request so its failure is recorded instead of thrown or hidden. */
const settle = (promise) => promise.then(
  value => ({ ok: true, value }),
  () => ({ ok: false, value: null }),
)

export default function Dashboard() {
  // RequireAuth resolved the session before this route mounted, so the page
  // only has its own data to load.
  const user = useAuthUser()
  const [profile, setProfile] = useState(null)
  const [completions, setCompletions] = useState([])
  const [scores, setScores] = useState(null)
  const [activeDays, setActiveDays] = useState([])
  const [stats, setStats] = useState(null)
  const [badges, setBadges] = useState(null)
  const [projects, setProjects] = useState(null)
  const [credits, setCredits] = useState(null)
  const [failed, setFailed] = useState({})
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const { ent } = useEntitlements(user)
  const due = useDueCount()
  const stripRef = useRef(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      // Badges are synced before they are read, not after: the sync is
      // idempotent and derives every rule from the stats view, so asking on
      // open is the whole scheduling strategy.
      const [prof, comp, qs, days, st, earned, projs, cr] = await Promise.all([
        settle(getProfile()),
        getCompletionsDB(),
        getQuizScoresDB(),
        getActivityDays(365),
        getStats(),
        syncAchievements().then(() => getAchievements()),
        loadProjectProgress(),
        settle(getCredits()),
      ])
      if (!alive) return
      setProfile(prof.value)
      setCompletions(comp || [])
      setScores(qs)
      setActiveDays(days || [])
      setStats(st)
      setBadges(earned)
      setProjects(projs)
      setCredits(cr.value)
      setFailed({
        profile: !prof.ok,
        scores: qs === null,
        stats: st === null,
        badges: earned === null,
        projects: projs === null,
        credits: !cr.ok,
        activity: days === null,
      })
      setLoading(false)
    })()
    return () => { alive = false }
  }, [user, attempt])

  const retry = useCallback(() => {
    setLoading(true)
    setAttempt(n => n + 1)
  }, [])

  // Stable identity so ProfileAbout does not re-render on every dashboard tick.
  const handleProfileSaved = useCallback(saved => {
    if (saved) setProfile(saved)
  }, [])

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
  const activeSection = useActiveSection(sections.map(s => s.id), !loading)
  const moreInStrip = useMoreToTheRight(stripRef, !loading)

  if (loading) {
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
            <p className="record-standfirst">
              {doneCount === 0
                ? 'Nothing recorded yet.'
                : `${doneCount} of ${totalLessons} lessons complete${memberSince ? `, since ${memberSince}` : ''}.`}
            </p>
          </div>
        </div>

        {/* Motivation is quiet: one line and a thin bar, not a billed title. */}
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
          <button type="button" className="record-elsewhere-button" onClick={openReview} aria-haspopup="dialog">Today's review</button>
          <Link to="/certificate">Certificates</Link>
          <Link to="/credits">Credits</Link>
          <Link to="/settings">Settings</Link>
        </nav>
      </aside>

      <div className="record-main">
        {anyFailed && (
          <StatusMessage kind="error" onRetry={retry} className="record-failed">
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
              <Link to="/pricing" className="record-resume-go">
                See what unlocks the rest <ArrowRight size={20} aria-hidden="true" />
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
              sub={projectsDone === null
                ? 'Could not load'
                : projectsOpen ? `${projectsOpen} in progress` : 'None open'}
            />
            <Figure
              to="/notebook"
              label="Notes"
              value={notes ?? '·'}
              sub={notes === null ? 'Could not load' : notes === 0 ? 'Notebook is empty' : 'In your notebook'}
            />
            <Figure
              to="/credits"
              label="Credits"
              value={credits ? credits.balance.toLocaleString() : '·'}
              sub={credits ? 'Earned in daily review and contests' : 'Could not load'}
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
            {COURSES.map(course => {
              const lessons = courseLessons(course)
              const done = lessons.filter(l => completed.has(l.id)).length
              const span = courseSpan(course).map(k => LEVEL_WORD[k] || k)
              const levels = span.length > 1 ? `${span[0]} to ${span[span.length - 1]}` : span[0]
              const isCurrent = currentCourse?.key === course.key
              const isDone = done === lessons.length
              return (
                <li key={course.key}>
                  <details
                    className={`record-course${isCurrent ? ' is-current' : ''}${isDone ? ' is-done' : ''}`}
                    open={isCurrent || undefined}
                  >
                    <summary>
                      <span className="record-course-num">{course.number}</span>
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
                    <Link to={`/learn?course=${course.key}`} className="record-course-open">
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
                <StatusMessage kind="error" onRetry={retry}>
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
                                <Link to={`/lesson/${q.lesson_id}`} className="record-check-retry">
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
              {failed.activity && stats?.current_streak == null
                ? 'Streak did not load'
                : streak > 0 ? `${streak} day streak` : 'No current streak'}
            </span>
          </header>

          <div className="record-activity">
            {failed.activity ? (
              <StatusMessage kind="error" onRetry={retry}>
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
            {!failed.badges && (
              <span className="record-section-count">{earnedBadges.length} of {wall.length} earned</span>
            )}
          </header>

          {failed.badges
            ? (
              <StatusMessage kind="error" onRetry={retry}>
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
            <Link to="/settings" className="record-section-link">
              Account settings <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </header>
          <div className="record-profile">
            <ProfileAbout
              profile={profile}
              loadFailed={failed.profile}
              onRetry={retry}
              onSaved={handleProfileSaved}
            />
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
          {badge.earned && badge.earnedAt
            ? new Date(badge.earnedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
            : badge.hint}
        </span>
      </span>
    </li>
  )
}
