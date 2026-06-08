import { useState, useMemo, useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  Home,
  Check,
  Code2,
  Lock,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react'
import { TRACKS } from '../lib/lessons.js'
import { getVisitedLessons, getProgressDB } from '../lib/progress.js'
import { isLessonFree, canAccessCompiler } from '../lib/access.js'
import { getUser } from '../lib/auth.js'

function TrackSection({
  track,
  isOpen,
  onToggle,
  onNavigate,
  visited,
  user,
  onRequireAuth,
  isCollapsed
}) {
  const TrackIcon = track.icon
  const completedCount = track.lessons.filter((l) => visited.has(l.id)).length
  const total = track.lessons.length

  if (isCollapsed) {
    return (
      <div className="flex flex-col items-center" style={{ marginBottom: 28 }}>
        <button
          onClick={onToggle}
          title={track.label}
          style={{ width: 44, height: 44 }}
          className={`rounded-xl flex items-center justify-center transition-all ${
            isOpen
              ? 'bg-accent text-text-inverse shadow-sm'
              : 'bg-surface-soft text-text-secondary hover:bg-surface-muted border border-border'
          }`}
        >
          <TrackIcon size={18} />
        </button>

        {isOpen && (
          <div className="flex flex-col items-center gap-3.5 py-3 mt-2 border-t border-border/30 w-full">
            {track.lessons.map(({ id, label }, index) => {
              const done = visited.has(id)
              const free = isLessonFree(id)
              const locked = !user && !free

              if (locked) {
                return (
                  <button
                    key={id}
                    style={{ width: 34, height: 34 }}
                    className="rounded-lg flex items-center justify-center bg-surface-soft text-text-muted cursor-pointer hover:bg-surface-muted border border-border/50"
                    onClick={onRequireAuth}
                    title={`${label} (Locked)`}
                  >
                    <Lock size={10} />
                  </button>
                )
              }

              return (
                <NavLink
                  key={id}
                  to={`${track.linkPrefix}${id}${track.suffix || ''}`}
                  style={{ width: 34, height: 34 }}
                  className={({ isActive }) =>
                    `rounded-lg flex items-center justify-center text-[10px] font-bold font-mono transition-all ${
                      isActive
                        ? 'bg-accent text-text-inverse shadow-sm'
                        : done
                          ? 'bg-success/15 text-success border border-success/30'
                          : 'bg-surface-muted text-text-secondary hover:bg-surface-soft border border-border/50'
                    }`
                  }
                  onClick={onNavigate}
                  title={label}
                >
                  {done ? (
                    <Check size={10} className="stroke-[3]" />
                  ) : (
                    String(index + 1).padStart(2, '0')
                  )}
                </NavLink>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <section className="app-sidebar-section" data-track={track.key}>
      <button className="app-sidebar-section-toggle" onClick={onToggle}>
        <span className="app-sidebar-section-toggle-copy">
          <TrackIcon size={18} style={{ flexShrink: 0 }} />
          <span>{track.label}</span>
        </span>
        <span className="app-sidebar-toggle-right">
          {completedCount > 0 && (
            <span className="app-sidebar-progress-count">
              {completedCount}/{total}
            </span>
          )}
          {isOpen ? (
            <ChevronDown size={14} className="app-sidebar-chevron" />
          ) : (
            <ChevronRight size={14} className="app-sidebar-chevron" />
          )}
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
                  {done ? (
                    <Check size={12} className="app-sidebar-check" />
                  ) : (
                    String(index + 1).padStart(2, '0')
                  )}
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
  const open = {
    beginner: true,
    intermediate: false,
    advance: false,
    research: false
  }

  if (pathname.startsWith('/lesson/')) {
    const lessonId = pathname.split('/lesson/')[1]?.split('?')[0]
    for (const track of TRACKS) {
      if (track.lessons.some((l) => lessonId === l.id)) {
        Object.keys(open).forEach((k) => {
          open[k] = false
        })
        open[track.key] = true
        break
      }
    }
  }

  return open
}

export default function Sidebar({
  onNavigate,
  onRequireAuth,
  isCollapsed,
  onToggleCollapse
}) {
  const location = useLocation()
  const [openTracks, setOpenTracks] = useState(() =>
    getInitialOpenTracks(location.pathname)
  )
  const [visited, setVisited] = useState(() => getVisitedLessons())
  const [viewMode, setViewMode] = useState('all') // 'all' or 'courses'
  const user = getUser()

  // Fetch progress from DB when signed in, otherwise use localStorage
  useEffect(() => {
    if (user?.email) {
      getProgressDB(user.email).then(setVisited)
    } else {
      setVisited(getVisitedLessons())
    }
  }, [location.pathname, user?.email])

  const toggle = (key) =>
    setOpenTracks((prev) => ({ ...prev, [key]: !prev[key] }))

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
      {/* Sidebar View Mode Toggle (only if expanded) */}
      {!isCollapsed && (
        <div style={{ padding: 'var(--space-md) var(--space-lg) 0' }}>
          <div className="flex bg-surface-soft p-1 rounded-xl border border-border">
            <button
              onClick={() => setViewMode('all')}
              className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'all'
                  ? 'bg-accent text-text-inverse shadow-sm'
                  : 'text-text-secondary hover:bg-surface-muted'
              }`}
            >
              All Views
            </button>
            <button
              onClick={() => setViewMode('courses')}
              className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'courses'
                  ? 'bg-accent text-text-inverse shadow-sm'
                  : 'text-text-secondary hover:bg-surface-muted'
              }`}
            >
              Courses
            </button>
          </div>
        </div>
      )}

      {/* Main Sidebar Scroll Area */}
      <div
        className="app-sidebar-scroll"
        style={{
          padding: isCollapsed ? '16px 8px' : 'var(--space-lg)'
        }}
      >
        {/* Navigation Section */}
        {viewMode === 'all' && (
          <>
            {isCollapsed ? (
              <div className="flex flex-col items-center gap-2 mb-4">
                <NavLink
                  to="/"
                  end
                  style={{ width: 44, height: 44 }}
                  className={({ isActive }) =>
                    `rounded-xl flex items-center justify-center border transition-all ${
                      isActive
                        ? 'bg-accent text-text-inverse shadow-sm border-accent'
                        : 'bg-surface-soft text-text-secondary hover:bg-surface-muted border-border'
                    }`
                  }
                  onClick={onNavigate}
                  title="Choose Track"
                >
                  <Home size={18} />
                </NavLink>
              </div>
            ) : (
              <section className="app-sidebar-section">
                <p className="app-sidebar-section-label">Navigation</p>
                <div className="app-sidebar-link-stack">
                  <NavLink
                    to="/"
                    end
                    className={({ isActive }) =>
                      `app-sidebar-link${isActive ? ' is-active' : ''}`
                    }
                    onClick={onNavigate}
                  >
                    <Home size={18} style={{ flexShrink: 0 }} />
                    <span>Choose Track</span>
                  </NavLink>
                </div>
              </section>
            )}

            {!isCollapsed && <div className="app-sidebar-divider" />}
          </>
        )}

        {/* Tracks Section Label (if expanded) */}
        {!isCollapsed && (
          <p className="app-sidebar-section-label">Learning Tracks</p>
        )}

        {/* Learning Tracks */}
        {TRACKS.map((track) => (
          <TrackSection
            key={track.key}
            track={track}
            isOpen={openTracks[track.key]}
            onToggle={() => toggle(track.key)}
            onNavigate={onNavigate}
            visited={visited}
            user={user}
            onRequireAuth={onRequireAuth}
            isCollapsed={isCollapsed}
          />
        ))}

        {/* Tools Section */}
        {viewMode === 'all' && (
          <>
            {!isCollapsed && <div className="app-sidebar-divider" />}

            {isCollapsed ? (
              <div
                className="flex flex-col items-center gap-4 pt-4 border-t border-border/30"
                style={{ marginTop: 20 }}
              >
                {/* Compiler Link */}
                <NavLink
                  to="/compiler"
                  style={{ width: 44, height: 44 }}
                  className={({ isActive }) =>
                    `rounded-xl flex items-center justify-center border transition-all ${
                      isActive
                        ? 'bg-[#292524] text-[#FFF8E7] border-[#292524] shadow-sm'
                        : 'bg-surface-soft text-text-secondary hover:bg-surface-muted border-border'
                    }`
                  }
                  onClick={handleCompilerClick}
                  title="IDE Compiler"
                >
                  {!user ? (
                    <Lock size={14} style={{ color: 'var(--text-muted)' }} />
                  ) : (
                    <Code2 size={18} style={{ color: 'var(--cta)' }} />
                  )}
                </NavLink>

                {/* Circuit Sandbox Link */}
                <NavLink
                  to="/sandbox"
                  style={{ width: 44, height: 44 }}
                  className={({ isActive }) =>
                    `rounded-xl flex items-center justify-center border transition-all ${
                      isActive
                        ? 'bg-accent text-text-inverse border-accent shadow-sm'
                        : 'bg-surface-soft text-text-secondary hover:bg-surface-muted border-border'
                    }`
                  }
                  onClick={onNavigate}
                  title="Circuit Sandbox"
                >
                  <Sparkles size={18} className="text-accent" />
                </NavLink>
              </div>
            ) : (
              <div
                className="app-sidebar-section"
                style={{ padding: '12px 0 0' }}
              >
                <p className="app-sidebar-section-label">Tools</p>
                <div className="app-sidebar-link-stack">
                  <NavLink
                    to="/compiler"
                    className={({ isActive }) =>
                      `app-sidebar-link${isActive ? ' is-active' : ''}${!user ? ' is-locked' : ''}`
                    }
                    onClick={handleCompilerClick}
                  >
                    {!user ? (
                      <Lock
                        size={14}
                        style={{ flexShrink: 0, color: 'var(--text-muted)' }}
                      />
                    ) : (
                      <Code2
                        size={18}
                        style={{ flexShrink: 0, color: 'var(--cta)' }}
                      />
                    )}
                    <span>Compiler</span>
                  </NavLink>

                  <NavLink
                    to="/sandbox"
                    className={({ isActive }) =>
                      `app-sidebar-link${isActive ? ' is-active' : ''}`
                    }
                    onClick={onNavigate}
                  >
                    <Sparkles
                      size={18}
                      style={{ flexShrink: 0, color: 'var(--accent)' }}
                    />
                    <span>Circuit Sandbox</span>
                  </NavLink>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Collapse/Expand Sidebar Toggle Button */}
      <div
        style={{
          borderTop: '1px solid var(--border)',
          padding: '12px',
          display: 'flex',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          alignItems: 'center'
        }}
      >
        <button
          onClick={onToggleCollapse}
          className="flex items-center gap-2.5 text-xs font-semibold py-2 px-3 rounded-lg text-text-secondary hover:bg-surface-soft transition-all w-full justify-center"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen size={16} />
          ) : (
            <>
              <PanelLeftClose size={16} />
              <span>Collapse Menu</span>
            </>
          )}
        </button>
      </div>

      {/* Sidebar Footer (only if expanded) */}
      {!isCollapsed && (
        <div className="app-sidebar-footer">
          <p className="app-sidebar-footer-title">Q Dojo</p>
          <p className="app-sidebar-footer-copy">
            Navigation stays fixed while lesson content scrolls independently.
          </p>
        </div>
      )}
    </div>
  )
}
