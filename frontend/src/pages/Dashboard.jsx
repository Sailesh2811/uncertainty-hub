import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, BookOpen, Target, Flame, Settings as SettingsIcon, Loader2 } from 'lucide-react'
import { getProfile } from '../lib/auth.js'
import { useAuthUser } from '../lib/authContext.js'
import { getCompletionsDB, getQuizScoresDB, PASS_MARK } from '../lib/progress.js'
import { getActivityDays, streaks } from '../lib/activity.js'
import { TRACKS, LESSON_TITLES } from '../lib/lessons.js'
import ActivityCalendar from '../components/ActivityCalendar'
import ProfileAbout from '../components/ProfileAbout'

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="dash-stat soft-panel">
      <div className="dash-stat-icon"><Icon size={17} /></div>
      <div>
        <div className="dash-stat-value">{value}</div>
        <div className="dash-stat-label">{label}</div>
        {sub && <div className="dash-stat-sub">{sub}</div>}
      </div>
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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      // Four independent reads. Each already has its own fallback, so one slow
      // or failing panel does not hold up the other three.
      const [prof, comp, qs, days] = await Promise.all([
        getProfile().catch(() => null),
        getCompletionsDB(),
        getQuizScoresDB(),
        getActivityDays(365),
      ])
      if (!alive) return
      setProfile(prof)
      setCompletions(comp || [])
      setScores(qs || [])
      setActiveDays(days || [])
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
        <Loader2 size={22} className="spin" /> Loading your dashboard…
      </div>
    )
  }

  const completed = new Set(completions.map(c => c.lesson_id))
  const totalLessons = TRACKS.reduce((n, t) => n + t.lessons.length, 0)
  const doneCount = TRACKS.reduce(
    (n, t) => n + t.lessons.filter(l => completed.has(l.id)).length, 0
  )
  const overallPct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0

  // Best quiz score per lesson
  const bestByLesson = {}
  for (const s of scores) {
    const pct = s.total ? s.score / s.total : 0
    if (!(s.lesson_id in bestByLesson) || pct > bestByLesson[s.lesson_id].pct) {
      bestByLesson[s.lesson_id] = { pct, ...s }
    }
  }
  const quizzesTaken = Object.keys(bestByLesson).length
  const passPercent = Math.round(PASS_MARK * 100)

  const { current: streak, longest } = streaks(activeDays)

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : null

  return (
    <div className="dash">
      {/* Header / profile */}
      <div className="dash-hero soft-panel">
        <div className="dash-hero-id">
          {user.avatar
            ? <img src={user.avatar} alt={user.name} className="dash-avatar-img" referrerPolicy="no-referrer" />
            : <span className="dash-avatar">{user.initials}</span>}
          <div>
            <h1 className="dash-name">{profile?.full_name || user.name}</h1>
            <p className="dash-email">{user.email}</p>
            {memberSince && <p className="dash-since">Member since {memberSince}</p>}
          </div>
        </div>
        <Link to="/settings" className="dash-settings-btn">
          <SettingsIcon size={15} /> Account
        </Link>
      </div>

      {/* Stats */}
      <div className="dash-stats">
        <StatCard icon={Target} label="Overall progress" value={`${overallPct}%`}
          sub={`${doneCount} / ${totalLessons} lessons`} />
        <StatCard icon={BookOpen} label="Lessons completed" value={doneCount} />
        <StatCard icon={Trophy} label="Quizzes taken" value={quizzesTaken}
          sub={quizzesTaken ? `${passPercent}% to pass` : null} />
        <StatCard icon={Flame} label="Current streak"
          value={streak ? `${streak}d` : '—'}
          sub={longest > 1 ? `Best ${longest} days` : null} />
      </div>

      <div className="dash-columns">
        <div className="dash-col-main">
          <ActivityCalendar
            days={activeDays}
            completions={completions}
            lessonTitles={LESSON_TITLES}
            streak={streak}
          />
        </div>
        <div className="dash-col-side">
          <ProfileAbout profile={profile} onSaved={handleProfileSaved} />
        </div>
      </div>

      {/* Per-track progress */}
      <h2 className="dash-section-title">Your tracks</h2>
      <div className="dash-tracks">
        {TRACKS.map(track => {
          const done = track.lessons.filter(l => completed.has(l.id)).length
          const pct = track.lessons.length ? Math.round((done / track.lessons.length) * 100) : 0
          // The research track has no knowledge check — those lessons complete
          // by reading to the end, and saying so here stops the empty progress
          // bar reading as a bug.
          const rule = track.key === 'research'
            ? 'Completed by reading to the end'
            : `Completed at ${passPercent}% on the knowledge check`
          return (
            <div key={track.key} className="dash-track soft-panel" style={{ '--_c': track.color }}>
              <div className="dash-track-head">
                <div className="dash-track-title">
                  <track.icon size={16} />
                  <span>{track.topic}</span>
                </div>
                <span className="dash-track-count">{done}/{track.lessons.length}</span>
              </div>
              <div className="dash-bar"><div className="dash-bar-fill" style={{ width: `${pct}%` }} /></div>
              <p className="dash-track-rule">{rule}</p>
              <div className="dash-track-lessons">
                {track.lessons.map(l => (
                  <Link key={l.id} to={`/lesson/${l.id}${track.suffix || ''}`}
                    className={`dash-chip${completed.has(l.id) ? ' is-done' : ''}`}>
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Recent quiz results */}
      {quizzesTaken > 0 && (
        <>
          <h2 className="dash-section-title">Knowledge checks</h2>
          <div className="dash-quizzes soft-panel">
            {Object.values(bestByLesson)
              .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))
              .map(q => (
                <div key={q.lesson_id} className="dash-quiz-row">
                  <span className="dash-quiz-name">{LESSON_TITLES[q.lesson_id] || q.lesson_id}</span>
                  <span className="dash-quiz-meta">
                    {/* Graded against the pass mark, not an arbitrary scale —
                        the row must agree with whether the lesson is green. */}
                    <span className={`dash-quiz-score${q.pct >= PASS_MARK ? ' is-good' : ' is-low'}`}>
                      {q.score}/{q.total} · {Math.round(q.pct * 100)}%
                    </span>
                    {q.pct < PASS_MARK && (
                      <Link to={`/lesson/${q.lesson_id}`} className="dash-quiz-retry">Retry</Link>
                    )}
                  </span>
                </div>
              ))}
          </div>
        </>
      )}
    </div>
  )
}
