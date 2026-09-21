import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Coins, Flame, FolderGit2, Loader2, Lock, Notebook,
  Settings as SettingsIcon, Sparkles,
} from 'lucide-react'

import { getProfile } from '../lib/auth.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCompletionsDB, getQuizScoresDB, PASS_MARK } from '../lib/progress.js'
import { getActivityDays, streaks } from '../lib/activity.js'
import {
  getAchievements, getProjectProgress, getStats, rankFromXp, syncAchievements,
} from '../lib/engagement.js'
import { badgeWall } from '../lib/badges.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { TRACKS, LESSON_TITLES } from '../lib/lessons.js'
import ActivityCalendar from '../components/ActivityCalendar'
import ProfileAbout from '../components/ProfileAbout'
import ProgressRing from '../components/ProgressRing'
import DailyFive from '../components/DailyFive'
import { getCredits } from '../lib/credits.js'
import './lesson.css'
import './dashboard-sections.css'
import './Dashboard.css'

/**
 * The record — the fourth sheet of the publication, beside the atlas (/learn),
 * the schedule (/projects) and the bench (/tools). Same furniture: a masthead,
 * ruled bars, mono figures, serif prose. It is a study record, so it is set
 * like one rather than as a wall of widgets.
 *
 * What it reads, and why it can read all of it at once: seven independent
 * requests, each with its own fallback. progress.js falls back to localStorage,
 * engagement.js degrades to absence, and the calendar to an empty month — so
 * one slow or broken panel costs its own panel and nothing else.
 *
 * The stats view is the source for anything derived (XP, streaks, counts).
 * Where it is unreachable the page falls back to what it can compute from the
 * rows it already holds, which is why `figure()` below takes both.
 */

/** One figure on the ledger strip: a mono numeral over a small caption. */
function Figure({ icon: Icon, value, label, sub, accent }) {
  return (
    <div className="record-figure" style={accent ? { '--_c': accent } : undefined}>
      <span className="record-figure-icon"><Icon size={14} /></span>
      <span className="record-figure-value">{value}</span>
      <span className="record-figure-label">{label}</span>
      {sub && <span className="record-figure-sub">{sub}</span>}
    </div>
  )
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
      // open is the whole scheduling strategy — and reading first would show a
      // wall one badge out of date on the visit that earned it. Only the badge
      // read depends on it, so the sync runs alongside everything else rather
      // than holding six unrelated requests back by a round trip.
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
    (n, t) => n + t.lessons.filter(l => completed.has(l.id)).length, 0
  )
  const overallPct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0

  // Best quiz score per lesson.
  const bestByLesson = {}
  for (const s of scores) {
    const pct = s.total ? s.score / s.total : 0
    if (!(s.lesson_id in bestByLesson) || pct > bestByLesson[s.lesson_id].pct) {
      bestByLesson[s.lesson_id] = { pct, ...s }
    }
  }
  const quizzesTaken = Object.keys(bestByLesson).length
  const passPercent = Math.round(PASS_MARK * 100)

  const { current: localStreak, longest: localLongest } = streaks(activeDays)
  // Prefer the view: it counts every login day the account has, where the
  // calendar only asked for a year. Fall back to what the calendar can see.
  const streak = stats?.current_streak ?? localStreak
  const longest = stats?.longest_streak ?? localLongest

  // Without the view there is no XP to read, so the fallback re-uses the one
  // term of the formula this page can see: 100 a lesson. It understates a user
  // with projects or badges, which is the right direction to be wrong in — the
  // number climbs when the view comes back, it never drops.
  const rank = rankFromXp(stats?.xp ?? doneCount * 100)
  const wall = badgeWall(badges)
  const badgesEarned = wall.filter(b => b.earned).length

  // The dashboard is behind RequireAuth, so everything in the roster is
  // reachable — but the rule for "what comes next" still belongs to
  // curriculum.js, which is the one place that knows it.
  const { next } = curriculumProgress(completed, { signedIn: true })

  const projectsDone = stats?.projects_completed
    ?? projects.filter(p => p.status === 'completed').length
  const projectsOpen = stats?.projects_in_progress
    ?? projects.filter(p => p.status === 'in_progress').length
  const notes = stats?.notes_count ?? 0

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null

  return (
    <div className="record-page">
      {/* ── Masthead ─────────────────────────────────────────── */}
      <header className="record-masthead">
        <p className="record-eyebrow">The record · {user.email}</p>

        <div className="record-masthead-top">
          <div className="record-id">
            {user.avatar
              ? <img src={user.avatar} alt="" className="record-avatar-img" referrerPolicy="no-referrer" />
              : <span className="record-avatar">{user.initials}</span>}
            <div className="record-id-text">
              <h1 className="record-title">{profile?.full_name || user.name}</h1>
              <p className="record-standfirst">
                {doneCount === 0
                  ? 'Nothing recorded yet. Everything below fills in as you work through the course.'
                  : `${doneCount} of ${totalLessons} lessons complete${memberSince ? `, since ${memberSince}` : ''}.`}
              </p>
            </div>
          </div>

          {/* The rank block is the masthead's right column rather than a card
              in the grid below: it is the one number that summarises every
              other number on the page. */}
          <div className="record-rank">
            <ProgressRing
              value={rank.pct}
              size={78}
              thickness={5}
              label={`Rank ${rank.level}, ${rank.pct}% to the next`}
              className="record-rank-ring"
            >
              <span className="record-rank-num">{rank.level}</span>
            </ProgressRing>
            <div className="record-rank-text">
              <span className="record-rank-cap">Rank {rank.level}</span>
              <span className="record-rank-name">{rank.name}</span>
              <span className="record-rank-xp">
                {rank.xp.toLocaleString()} XP
                {rank.next
                  ? ` · ${rank.toNext.toLocaleString()} to ${rank.next.name}`
                  : ' · highest rank'}
              </span>
            </div>
          </div>
        </div>

        <nav className="record-contents">
          <span className="record-contents-cap">On this page</span>
          <a href="#review">Daily review</a>
          <a href="#tracks">Tracks</a>
          <a href="#calendar">Calendar</a>
          <a href="#badges">Badges</a>
          {quizzesTaken > 0 && <a href="#checks">Knowledge checks</a>}
          <Link to="/certificate">Certificate</Link>
          <Link to="/credits">Credits</Link>
          <Link to="/settings" className="record-account">
            <SettingsIcon size={12} /> Account
          </Link>
        </nav>
      </header>

      {/* ── Ledger strip ─────────────────────────────────────── */}
      <section className="record-figures" aria-label="Summary figures">
        <Figure icon={Sparkles} value={rank.xp.toLocaleString()} label="Experience"
          sub={rank.next ? `Rank ${rank.level + 1} at ${rank.next.at.toLocaleString()}` : 'Top rank'} />
        <Figure icon={Flame} value={streak || '·'} label="Day streak"
          sub={longest > 1 ? `Best ${longest} days` : 'Study today to start one'}
          accent="var(--danger)" />
        <Figure icon={FolderGit2} value={projectsDone} label="Projects done"
          sub={projectsOpen ? `${projectsOpen} in progress` : 'None open'} />
        <Figure icon={Notebook} value={notes} label="Research notes"
          sub={notes === 0 ? 'Notebook is empty' : 'In your notebook'} />
        <Figure icon={Sparkles} value={`${badgesEarned}/${wall.length}`} label="Badges"
          sub={badgesEarned === wall.length ? 'All earned' : 'Earned'} />
        <Figure icon={Coins} value={credits ? credits.balance : '·'} label="Credits"
          sub={credits ? (credits.perks?.some(p => p.owned) ? 'Perks unlocked' : 'Spend on the credits page') : 'Win them in contests'} />
        <Figure icon={ArrowRight} value={`${overallPct}%`} label="Course complete"
          sub={`${doneCount} of ${totalLessons} lessons`} />
      </section>

      {/* ── Resume ───────────────────────────────────────────── */}
      <section className="record-resume">
        <div className="record-resume-text">
          <span className="record-resume-cap">
            {next ? (doneCount === 0 ? 'Start here' : 'Pick up where you left off') : 'Course complete'}
          </span>
          <span className="record-resume-title">
            {next ? next.label : 'You have read every lesson in the course'}
          </span>
          <span className="record-resume-sub">
            {next
              ? `${next.track.topic} · lesson ${next.track.lessons.findIndex(l => l.id === next.id) + 1} of ${next.track.lessons.length}`
              : 'The projects are where the course goes next.'}
          </span>
        </div>

        <div className="record-resume-meter" aria-hidden="true">
          <div className="record-resume-bar">
            <div className="record-resume-fill" style={{ width: `${overallPct}%` }} />
          </div>
          <span className="record-resume-pct">{overallPct}%</span>
        </div>

        {next
          ? (
            <Link to={`/lesson/${next.id}${next.track.suffix || ''}`} className="record-resume-go">
              {doneCount === 0 ? 'Start' : 'Continue'} <ArrowRight size={15} />
            </Link>
          )
          : (
            <Link to="/projects" className="record-resume-go">
              Open projects <ArrowRight size={15} />
            </Link>
          )}
      </section>

      {/* ── Daily Five ───────────────────────────────────────── */}
      <section id="review" className="record-section">
        <h2 className="record-section-title">
          <span className="record-section-num">01</span> Daily review
        </h2>
        <DailyFive />
      </section>

      {/* ── Tracks ───────────────────────────────────────────── */}
      <section id="tracks" className="record-section">
        <h2 className="record-section-title">
          <span className="record-section-num">02</span> Tracks
        </h2>

        <div className="record-tracks">
          {TRACKS.map((track, ti) => {
            const done = track.lessons.filter(l => completed.has(l.id)).length
            const pct = track.lessons.length ? Math.round((done / track.lessons.length) * 100) : 0
            // The research track has no knowledge check — those lessons
            // complete by reading to the end, and saying so here stops an empty
            // meter reading as a bug.
            const rule = track.key === 'research'
              ? 'Completed by reading to the end'
              : `Completed at ${passPercent}% on the knowledge check`

            return (
              <article key={track.key} className="record-track" style={{ '--_c': track.color }}>
                <header className="record-track-head">
                  <ProgressRing
                    value={pct}
                    size={54}
                    thickness={4}
                    label={`${track.topic}: ${done} of ${track.lessons.length} complete`}
                  >
                    <track.icon size={18} />
                  </ProgressRing>
                  <div className="record-track-id">
                    <span className="record-track-level">Level {ti + 1}</span>
                    <h3 className="record-track-title">{track.topic}</h3>
                    <span className="record-track-count">
                      {done}/{track.lessons.length} complete
                    </span>
                  </div>
                </header>

                <p className="record-track-rule">{rule}</p>

                <ul className="record-track-lessons">
                  {track.lessons.map(l => (
                    <li key={l.id}>
                      <Link
                        to={`/lesson/${l.id}${track.suffix || ''}`}
                        className={`record-chip${completed.has(l.id) ? ' is-done' : ''}`}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </section>

      {/* ── Calendar and profile ─────────────────────────────── */}
      <section id="calendar" className="record-section">
        <h2 className="record-section-title">
          <span className="record-section-num">03</span> Activity
        </h2>

        <div className="record-columns">
          <div className="record-col-main">
            <ActivityCalendar
              days={activeDays}
              completions={completions}
              lessonTitles={LESSON_TITLES}
              streak={streak}
            />
          </div>
          <div className="record-col-side">
            <ProfileAbout profile={profile} onSaved={handleProfileSaved} />
          </div>
        </div>
      </section>

      {/* ── Badges ───────────────────────────────────────────── */}
      <section id="badges" className="record-section">
        <h2 className="record-section-title">
          <span className="record-section-num">04</span> Badges
          <span className="record-section-count">{badgesEarned} of {wall.length}</span>
        </h2>

        <ul className="record-badges">
          {wall.map(badge => (
            <li
              key={badge.key}
              className={`record-badge${badge.earned ? ' is-earned' : ''}`}
              title={badge.earned
                ? (badge.earnedAt ? `Earned ${new Date(badge.earnedAt).toLocaleDateString()}` : 'Earned')
                : badge.hint}
            >
              <span className="record-badge-icon">
                {badge.earned ? <badge.icon size={17} /> : <Lock size={14} />}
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

      {/* ── Knowledge checks ─────────────────────────────────── */}
      {quizzesTaken > 0 && (
        <section id="checks" className="record-section">
          <h2 className="record-section-title">
            <span className="record-section-num">05</span> Knowledge checks
            <span className="record-section-count">{quizzesTaken} taken</span>
          </h2>

          <ul className="record-checks">
            {Object.values(bestByLesson)
              .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))
              .map(q => (
                <li key={q.lesson_id} className="record-check">
                  <span className="record-check-name">
                    {LESSON_TITLES[q.lesson_id] || q.lesson_id}
                  </span>
                  <span className="record-check-meta">
                    {/* Graded against the pass mark, not an arbitrary scale —
                        the row must agree with whether the lesson is green. */}
                    <span className={`record-check-score${q.pct >= PASS_MARK ? ' is-good' : ' is-low'}`}>
                      {q.score}/{q.total} · {Math.round(q.pct * 100)}%
                    </span>
                    {q.pct < PASS_MARK && (
                      <Link to={`/lesson/${q.lesson_id}`} className="record-check-retry">
                        Retry <ArrowRight size={12} />
                      </Link>
                    )}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  )
}
