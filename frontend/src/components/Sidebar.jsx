import { useState, useMemo, useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronRight, Home, Check, Code2, Lock } from 'lucide-react'
import { TRACKS } from '../lib/lessons.js'
import { getVisitedLessons, getProgressDB } from '../lib/progress.js'
import { isLessonFree, canAccessCompiler } from '../lib/access.js'
import { getUser } from '../lib/auth.js'

function TrackSection({ track, isOpen, onToggle, onNavigate, visited, user, onRequireAuth }) {
  const TrackIcon = track.icon
  const completedCount = track.lessons.filter(l => visited.has(l.id)).length
  const total = track.lessons.length

  return (
    <section className="app-sidebar-section" data-track={track.key}>
      <button className="app-sidebar-section-toggle" onClick={onToggle}>
        <span className="app-sidebar-section-toggle-copy">
          <TrackIcon size={18} style={{ flexShrink: 0 }} />
          <span>{track.label}</span>
        </span>
        <span className="app-sidebar-toggle-right">
          {completedCount > 0 && (
            <span className="app-sidebar-progress-count">{completedCount}/{total}</span>
          )}
          {isOpen
            ? <ChevronDown size={14} className="app-sidebar-chevron" />
            : <ChevronRight size={14} className="app-sidebar-chevron" />
          }
        </span>
      </button>

      {isOpen && (
        <div className="app-sidebar-link-stack">
          {track.lessons.map(({ id, label }, index) => {
            const done = visited.has(id)
            const free = isLessonFree(id)
            const locked = !user && !free

            if (locked) {
              return (
                <button
                  key={id}
                  className="app-sidebar-lesson-link is-locked"
                  onClick={onRequireAuth}
                >
                  <span className="app-sidebar-lesson-index">
                    <Lock size={11} className="app-sidebar-lock" />
                  </span>
                  <span>{label}</span>
                </button>
              )
            }

            return (
              <NavLink
                key={id}
                to={`${track.linkPrefix}${id}${track.suffix || ''}`}
                className={({ isActive }) =>
                  `app-sidebar-lesson-link${isActive ? ' is-active' : ''}${done ? ' is-visited' : ''}`
                }
                onClick={onNavigate}
              >
                <span className="app-sidebar-lesson-index">
                  {done
                    ? <Check size={12} className="app-sidebar-check" />
                    : String(index + 1).padStart(2, '0')
                  }
                </span>
                <span>{label}</span>
              </NavLink>
            )
          })}
        </div>
      )}
    </section>
  )
}

function getInitialOpenTracks(pathname) {
  const open = { beginner: true, intermediate: false, advance: false, research: false }

  if (pathname.startsWith('/lesson/')) {
    const lessonId = pathname.split('/lesson/')[1]?.split('?')[0]
    for (const track of TRACKS) {
      if (track.lessons.some(l => lessonId === l.id)) {
        Object.keys(open).forEach(k => { open[k] = false })
        open[track.key] = true
        break
      }
    }
  }

  return open
}

export default function Sidebar({ onNavigate, onRequireAuth }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [openTracks, setOpenTracks] = useState(() => getInitialOpenTracks(location.pathname))
  const [visited, setVisited] = useState(() => getVisitedLessons())
  const user = getUser()

  // Fetch progress from DB when signed in, otherwise use localStorage
  useEffect(() => {
    if (user?.email) {
      getProgressDB(user.email).then(setVisited)
    } else {
      setVisited(getVisitedLessons())
    }
  }, [location.pathname, user?.email])

  const toggle = (key) => setOpenTracks(prev => ({ ...prev, [key]: !prev[key] }))

  function handleCompilerClick(e) {
    if (!canAccessCompiler(user)) {
      e.preventDefault()
      onRequireAuth?.()
    } else {
      onNavigate?.()
    }
  }

  return (
    <div className="app-sidebar-shell">
      <div className="app-sidebar-scroll">
        <section className="app-sidebar-section">
          <p className="app-sidebar-section-label">Navigation</p>
          <div className="app-sidebar-link-stack">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `app-sidebar-link${isActive ? ' is-active' : ''}`}
              onClick={onNavigate}
            >
              <Home size={18} style={{ flexShrink: 0 }} />
              <span>Choose Track</span>
            </NavLink>
          </div>
        </section>

        <div className="app-sidebar-divider" />

        <p className="app-sidebar-section-label">Learning Tracks</p>

        {TRACKS.map(track => (
          <TrackSection
            key={track.key}
            track={track}
            isOpen={openTracks[track.key]}
            onToggle={() => toggle(track.key)}
            onNavigate={onNavigate}
            visited={visited}
            user={user}
            onRequireAuth={onRequireAuth}
          />
        ))}
      </div>

      <div className="app-sidebar-divider" />

      <div className="app-sidebar-section" style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
        <p className="app-sidebar-section-label">Tools</p>
        <div className="app-sidebar-link-stack">
          <NavLink
            to="/compiler"
            className={({ isActive }) => `app-sidebar-link${isActive ? ' is-active' : ''}${!user ? ' is-locked' : ''}`}
            onClick={handleCompilerClick}
          >
            {!user
              ? <Lock size={14} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
              : <Code2 size={18} style={{ flexShrink: 0, color: 'var(--cta)' }} />
            }
            <span>Compiler</span>
          </NavLink>
        </div>
      </div>

      <div className="app-sidebar-footer">
        <p className="app-sidebar-footer-title">Quantum Codebook</p>
        <p className="app-sidebar-footer-copy">Navigation stays fixed while lesson content scrolls independently.</p>
      </div>
    </div>
  )
}
