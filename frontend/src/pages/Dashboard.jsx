import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Trophy, BookOpen, Target, Sparkles, Settings as SettingsIcon, Loader2 } from 'lucide-react'
import { checkSession, getProfile } from '../lib/auth.js'
import { getProgressDB, getQuizScoresDB } from '../lib/progress.js'
import { TRACKS, LESSON_TITLES } from '../lib/lessons.js'

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="dash-stat soft-panel" style={{ '--_c': color }}>
      <div className="dash-stat-icon"><Icon size={18} /></div>
      <div>
        <div className="dash-stat-value">{value}</div>
        <div className="dash-stat-label">{label}</div>
        {sub && <div className="dash-stat-sub">{sub}</div>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [completed, setCompleted] = useState(new Set())
  const [scores, setScores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    checkSession().then(async u => {
      if (!alive) return
      if (!u) { navigate('/login', { state: { from: '/dashboard' }, replace: true }); return }
      setUser(u)
      const [prof, prog, qs] = await Promise.all([
        getProfile().catch(() => null),
        getProgressDB(u.email),
        getQuizScoresDB(u.email),
      ])
      if (!alive) return
      setProfile(prof)
      setCompleted(prog)
      setScores(qs || [])
      setLoading(false)
    })
    return () => { alive = false }
  }, [navigate])

  if (loading) {
    return (
      <div className="dash-loading">
        <Loader2 size={22} className="spin" /> Loading your dashboard…
      </div>
    )
  }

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
  const avgQuiz = quizzesTaken
    ? Math.round(
        (Object.values(bestByLesson).reduce((a, b) => a + b.pct, 0) / quizzesTaken) * 100
      )
    : 0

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
          <SettingsIcon size={15} /> Edit profile
        </Link>
      </div>

      {profile?.bio && <p className="dash-bio soft-panel">{profile.bio}</p>}

      {/* Stats */}
      <div className="dash-stats">
        <StatCard icon={Target} label="Overall progress" value={`${overallPct}%`}
          sub={`${doneCount} / ${totalLessons} lessons`} color="#2DD4BF" />
        <StatCard icon={BookOpen} label="Lessons completed" value={doneCount} color="#06B6D4" />
        <StatCard icon={Trophy} label="Quizzes taken" value={quizzesTaken} color="#0891B2" />
        <StatCard icon={Sparkles} label="Avg. quiz score" value={quizzesTaken ? `${avgQuiz}%` : '—'} color="#EC4899" />
      </div>

      {/* Per-track progress */}
      <h2 className="dash-section-title">Your tracks</h2>
      <div className="dash-tracks">
        {TRACKS.map(track => {
          const done = track.lessons.filter(l => completed.has(l.id)).length
          const pct = track.lessons.length ? Math.round((done / track.lessons.length) * 100) : 0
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
          <h2 className="dash-section-title">Quiz results</h2>
          <div className="dash-quizzes soft-panel">
            {Object.values(bestByLesson)
              .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))
              .map(q => (
                <div key={q.lesson_id} className="dash-quiz-row">
                  <span className="dash-quiz-name">{LESSON_TITLES[q.lesson_id] || q.lesson_id}</span>
                  <span className={`dash-quiz-score${q.pct >= 0.7 ? ' is-good' : q.pct >= 0.4 ? ' is-mid' : ' is-low'}`}>
                    {q.score}/{q.total} · {Math.round(q.pct * 100)}%
                  </span>
                </div>
              ))}
          </div>
        </>
      )}
    </div>
  )
}
