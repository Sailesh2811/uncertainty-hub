import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, Check, ChevronDown, Loader2, Lock,
} from 'lucide-react'

import { getProfile } from '../lib/auth.js'
import { openReview } from '../lib/reviewDialog.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCompletionsDB, getQuizScoresDB, PASS_MARK } from '../lib/progress.js'
import { getActivityDays, streaks } from '../lib/activity.js'
import {
  getAchievements, getProjectProgress, getStats, rankFromXp, syncAchievements,
} from '../lib/engagement.js'
import { badgeWall } from '../lib/badges.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { TRACKS, LESSON_TITLES } from '../lib/lessons.js'
import { COURSES, courseFor, courseLessons, courseSpan } from '../lib/courses.js'
import { getLenis } from '../lib/smoothScroll.js'
import ActivityCalendar from '../components/ActivityCalendar'
import ProfileAbout from '../components/ProfileAbout'
import { getCredits } from '../lib/credits.js'
import './lesson.css'
import './dashboard-sections.css'
import './Dashboard.css'

/**
 * The record: a signed-in reader's own sheet.
 *
 * Laid out as a sticky index beside one reading column. The index carries who
 * and how far (name, rank, the XP bar) and the list of sections, and stays put
 * while the column scrolls, so any part of the page is one click away from any
 * other. The column runs in the order a returning reader wants it: what to do
 * next, the figures, the courses, the habit, the badges, the checks, and the
 * profile last because it is the one part they edit rarely.
 *
 * What it reads, and why it can read all of it at once: independent requests,
 * each with its own fallback. progress.js falls back to localStorage,
 * engagement.js degrades to absence, the calendar to an empty strip, so one
 * slow or broken source costs its own panel and nothing else.
 *
 * The stats view is the source for anything derived (XP, streaks, counts).
 * Where it is unreachable the page falls back to what it can compute from the
 * rows it already holds.
 */

const LEVEL_WORD = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  hardware: 'Hardware',
  advance: 'Advanced',
  advanced: 'Advanced',
  research: 'Research',
}

/** One figure on the strip: a billed numeral over its caption. A link when it has somewhere to go. */
function Figure({ value, label, sub, to, href }) {
  const body = (
    <>
      <span className="record-figure-value">{value}</span>
      <span className="record-figure-label">{label}</span>
      {sub && <span className="record-figure-sub">{sub}</span>}
    </>
  )
  if (to) return <Link to={to} className="record-figure is-link">{body}</Link>
  if (href) return <a href={href} className="record-figure is-link">{body}</a>
  return <div className="record-figure">{body}</div>
}

/** "Course 1: Quantum Foundations · lesson 2 of 5", from the course model. */
function resumeMeta(next) {
  const course = courseFor(next.id)
  if (!course) return next.track.topic
  return `Course ${course.number}: ${course.title} · lesson ${course.lessons.indexOf(next.id) + 1} of ${course.lessons.length}`
}

/**
 * Scroll the shell to a section. The shell's scroller is a div driven by
 * Lenis when motion is allowed, so a bare hash jump would fight it.
 */
function jumpTo(id) {
  const el = document.getElementById(id)
  if (!el) return
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(el, { offset: -16 })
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

export default function Dashboard() {
  // RequireAuth resolved the session before this route mounted, so the page
  // only has its own data to load.
  const user = useAuthUser()
  const [profile, setProfile] = useState(null)
  const [completions, setCompletions] = useState([])
  const [scores, setScores] = useState([])
  const [activeDays, setActiveDays] = useState([])
  const [stats, setStats] = useState(null)
  const [badges, setBadges] = useState([])
  const [projects, setProjects] = useState([])
  const [credits, setCredits] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      // Badges are synced before they are read, not after: the sync is
      // idempotent and derives every rule from the stats view, so asking on
      // open is the whole scheduling strategy. Only the badge read depends on
      // it, so the sync runs alongside everything else.
      const [prof, comp, qs, days, st, earned, projs, cr] = await Promise.all([
        getProfile().catch(() => null),
        getCompletionsDB(),
        getQuizScoresDB(),
        getActivityDays(365),
        getStats(),
        syncAchievements().then(() => getAchievements()),
        getProjectProgress(),
        getCredits().catch(() => null),
      ])
      if (!alive) return
      setProfile(prof)
      setCompletions(comp || [])
      setScores(qs || [])
      setActiveDays(days || [])
      setStats(st)
      setBadges(earned || [])
      setProjects(projs || [])
      setCredits(cr)
      setLoading(false)
    })()
    return () => { alive = false }
  }, [user])

  // Stable identity so ProfileAbout does not re-render on every dashboard tick.
  const handleProfileSaved = useCallback(saved => {
    if (saved) setProfile(saved)
  }, [])

  // Best quiz score per lesson.
  const bestByLesson = {}
  for (const s of scores) {
    const pct = s.total ? s.score / s.total : 0
    if (!(s.lesson_id in bestByLesson) || pct > bestByLesson[s.lesson_id].pct) {
      bestByLesson[s.lesson_id] = { pct, ...s }
    }
  }
  const quizzesTaken = Object.keys(bestByLesson).length

  const sections = [
    { id: 'continue', label: 'Continue' },
    { id: 'courses', label: 'Courses' },
    { id: 'activity', label: 'Activity' },
    { id: 'badges', label: 'Badges' },
    ...(quizzesTaken > 0 ? [{ id: 'checks', label: 'Knowledge checks' }] : []),
    { id: 'profile', label: 'Profile' },
  ]
  const activeSection = useActiveSection(sections.map(s => s.id), !loading)

  if (loading) {
    return (
      <div className="dash-loading">
        <Loader2 size={22} className="spin" /> Loading your record…
      </div>
    )
  }

  const completed = new Set(completions.map(c => c.lesson_id))
  const totalLessons = TRACKS.reduce((n, t) => n + t.lessons.length, 0)
  const doneCount = TRACKS.reduce(
    (n, t) => n + t.lessons.filter(l => completed.has(l.id)).length, 0,
  )
  const overallPct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0

  const { current: localStreak, longest: localLongest } = streaks(activeDays)
  // Prefer the view: it counts every login day the account has, where the
  // calendar only asked for a year.
  const streak = stats?.current_streak ?? localStreak
  const longest = stats?.longest_streak ?? localLongest

  // Without the view there is no XP to read, so the fallback re-uses the one
  // term of the formula this page can see: 100 a lesson. It understates, which
  // is the right direction to be wrong in.
  const rank = rankFromXp(stats?.xp ?? doneCount * 100)
  const wall = badgeWall(badges)
  const badgesEarned = wall.filter(b => b.earned).length

  // The rule for "what comes next" belongs to curriculum.js.
  const { next } = curriculumProgress(completed, { signedIn: true })
  const currentCourse = next ? courseFor(next.id) : null

  const projectsDone = stats?.projects_completed
    ?? projects.filter(p => p.status === 'completed').length
  const projectsOpen = stats?.projects_in_progress
    ?? projects.filter(p => p.status === 'in_progress').length
  const notes = stats?.notes_count ?? 0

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

        <div className="record-rank">
          <p className="record-rank-line">
            <span className="record-rank-level">Rank {rank.level}</span>
            <span className="record-rank-name">{rank.name}</span>
          </p>
          <div
            className="record-rank-bar"
            role="img"
            aria-label={rank.next ? `${rank.pct}% of the way to ${rank.next.name}` : 'Highest rank'}
          >
            <span style={{ width: `${rank.pct}%` }} />
          </div>
          <p className="record-rank-xp">
            {rank.xp.toLocaleString()} XP
            {rank.next ? ` · ${rank.toNext.toLocaleString()} to ${rank.next.name}` : ' · highest rank'}
          </p>
        </div>

        <nav className="record-index" aria-label="On this page">
          <ul>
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
          <Link to="/certificate">Certificate</Link>
          <Link to="/credits">Credits</Link>
          <Link to="/settings">Settings</Link>
        </nav>
      </aside>

      <div className="record-main">
        {/* ── Continue, with the figures hung beneath it ─────── */}
        <div className="record-lead">
        <section id="continue" className="record-resume" aria-label="Continue">
          <div className="record-resume-text">
            <span className="record-resume-cap">
              {next ? (doneCount === 0 ? 'Start here' : 'Pick up where you left off') : 'Course complete'}
            </span>
            <span className="record-resume-title">
              {next ? next.label : 'You have read every lesson in the course'}
            </span>
            <span className="record-resume-sub">
              {next ? resumeMeta(next) : 'The projects are where the course goes next.'}
            </span>
          </div>

          {next
            ? (
              <Link to={`/lesson/${next.id}${next.track.suffix || ''}`} className="record-resume-go">
                {doneCount === 0 ? 'Start' : 'Continue'} <ArrowRight size={20} />
              </Link>
            )
            : (
              <Link to="/projects" className="record-resume-go">
                Open projects <ArrowRight size={20} />
              </Link>
            )}

          <div className="record-resume-meter" aria-hidden="true">
            <span style={{ width: `${overallPct}%` }} />
          </div>
        </section>

        {/* ── Figures ──────────────────────────────────────── */}
        <section className="record-figures" aria-label="Summary figures">
          <Figure value={rank.xp.toLocaleString()} label="Experience"
            sub={rank.next ? `Rank ${rank.level + 1} at ${rank.next.at.toLocaleString()}` : 'Top rank'} />
          <Figure value={streak || '·'} label="Day streak"
            sub={longest > 1 ? `Best ${longest} days` : 'Study today to start one'} href="#activity" />
          <Figure value={`${overallPct}%`} label="Course"
            sub={`${doneCount} of ${totalLessons} lessons`} href="#courses" />
          <Figure value={projectsDone} label="Projects done"
            sub={projectsOpen ? `${projectsOpen} in progress` : 'None open'} to="/projects" />
          <Figure value={notes} label="Notes"
            sub={notes === 0 ? 'Notebook is empty' : 'In your notebook'} to="/notebook" />
          <Figure value={`${badgesEarned}/${wall.length}`} label="Badges"
            sub={badgesEarned === wall.length ? 'All earned' : 'Earned'} href="#badges" />
          <Figure value={credits ? credits.balance : '·'} label="Credits"
            sub={credits ? 'Spend on perks' : 'Win them in contests'} to="/credits" />
        </section>
        </div>

        {/* ── Courses ──────────────────────────────────────── */}
        <section id="courses" className="record-section">
          <header className="record-section-head">
            <h2 className="record-section-title">Courses</h2>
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
                        <span className="record-course-title">{course.title}</span>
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
                      Course page <ArrowUpRight size={14} />
                    </Link>
                  </details>
                </li>
              )
            })}
          </ul>
        </section>

        {/* ── Activity ─────────────────────────────────────── */}
        <section id="activity" className="record-section">
          <header className="record-section-head">
            <h2 className="record-section-title">Activity</h2>
            <span className="record-section-count">
              {streak > 0 ? `${streak} day streak` : 'No current streak'}
            </span>
          </header>

          <div className="record-activity">
            <ActivityCalendar
              days={activeDays}
              completions={completions}
              lessonTitles={LESSON_TITLES}
            />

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
        <section id="badges" className="record-section">
          <header className="record-section-head">
            <h2 className="record-section-title">Badges</h2>
            <span className="record-section-count">{badgesEarned} of {wall.length} earned</span>
          </header>

          <ul className="record-badges">
            {wall.map(badge => (
              <li
                key={badge.key}
                className={`record-badge${badge.earned ? ' is-earned' : ''}`}
                title={badge.earned
                  ? (badge.earnedAt ? `Earned ${new Date(badge.earnedAt).toLocaleDateString()}` : 'Earned')
                  : badge.hint}
              >
                <span className="record-badge-icon" aria-hidden="true">
                  {badge.earned ? <badge.icon size={18} /> : <Lock size={14} />}
                </span>
                <span className="record-badge-text">
                  <span className="record-badge-title">{badge.title}</span>
                  <span className="record-badge-hint">
                    {badge.earned && badge.earnedAt
                      ? new Date(badge.earnedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
                      : badge.hint}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Knowledge checks ─────────────────────────────── */}
        {quizzesTaken > 0 && (
          <section id="checks" className="record-section">
            <header className="record-section-head">
              <h2 className="record-section-title">Knowledge checks</h2>
              <span className="record-section-count">
                {quizzesTaken} taken · pass mark {Math.round(PASS_MARK * 100)}%
              </span>
            </header>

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
                        <span style={{ width: `${Math.round(q.pct * 100)}%` }} />
                      </span>
                      <span className="record-check-score">
                        {q.score}/{q.total} · {Math.round(q.pct * 100)}%
                      </span>
                      <span className="record-check-action">
                        {passed
                          ? <span className="record-check-pass">Passed</span>
                          : (
                            <Link to={`/lesson/${q.lesson_id}`} className="record-check-retry">
                              Retry <ArrowRight size={13} />
                            </Link>
                          )}
                      </span>
                    </li>
                  )
                })}
            </ul>
          </section>
        )}

        {/* ── Profile ──────────────────────────────────────── */}
        <section id="profile" className="record-section">
          <header className="record-section-head">
            <h2 className="record-section-title">Profile</h2>
            <Link to="/settings" className="record-section-link">
              Account settings <ArrowUpRight size={14} />
            </Link>
          </header>
          <div className="record-profile">
            <ProfileAbout profile={profile} onSaved={handleProfileSaved} />
          </div>
        </section>
      </div>
    </div>
  )
}
