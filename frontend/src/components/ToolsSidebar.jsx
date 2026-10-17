import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutGrid, Lock } from 'lucide-react'
import { TOOLS } from '../lib/tools.js'
import { canAccessCompiler } from '../lib/access.js'
import { useSessionUser } from '../lib/useSessionUser.js'

/**
 * The rail for the workbench routes. It is deliberately not the lesson
 * Sidebar: the tools are not a track, they have no order and no completion,
 * so the only thing worth carrying here is the way back to the index and the
 * two tools you are not currently in.
 */
export default function ToolsSidebar({ onNavigate, onRequireAuth, isCollapsed = false }) {
  const user = useSessionUser()
  const navigate = useNavigate()

  // The compiler is the one gated tool; the padlock has to agree with what
  // happens on click, so both read the same predicate.
  function handleClick(tool) {
    return (e) => {
      if (tool.requiresAuth && !canAccessCompiler(user)) {
        e.preventDefault()
        if (onRequireAuth) onRequireAuth()
        else navigate('/login')
        return
      }
      onNavigate?.()
    }
  }

  if (isCollapsed) {
    return (
      <div className="app-sidebar-shell">
        <div className="app-sidebar-scroll" style={{ padding: '16px 8px' }}>
          <div className="flex flex-col items-center gap-3">
            <NavLink
              to="/tools"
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
              title="All tools"
              aria-label="All tools"
            >
              <LayoutGrid size={18} aria-hidden="true" />
            </NavLink>

            {TOOLS.map((tool) => {
              const Icon = tool.icon
              const locked = tool.requiresAuth && !canAccessCompiler(user)
              return (
                <NavLink
                  key={tool.key}
                  to={tool.path}
                  style={{ width: 44, height: 44 }}
                  className={({ isActive }) =>
                    `rounded-xl flex items-center justify-center border transition-all ${
                      isActive
                        ? 'bg-accent text-text-inverse border-accent shadow-sm'
                        : 'bg-surface-soft text-text-secondary hover:bg-surface-muted border-border'
                    }`
                  }
                  onClick={handleClick(tool)}
                  title={locked ? `${tool.name} (sign in required)` : tool.name}
                  aria-label={locked ? `${tool.name}, sign in required` : tool.name}
                >
                  {locked
                    ? <Lock size={14} aria-hidden="true" style={{ color: 'var(--text-muted)' }} />
                    : <Icon size={18} aria-hidden="true" style={{ color: 'var(--accent)' }} />}
                </NavLink>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <nav className="app-sidebar-shell" aria-label="Workbench">
      <div className="app-sidebar-scroll" style={{ padding: 'var(--space-lg)' }}>
        <section className="app-sidebar-section">
          <div className="app-sidebar-link-stack">
            <NavLink
              to="/tools"
              end
              className={({ isActive }) => `app-sidebar-link${isActive ? ' is-active' : ''}`}
              onClick={onNavigate}
            >
              <LayoutGrid size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>All tools</span>
            </NavLink>
          </div>
        </section>

        <div className="app-sidebar-divider" />

        <section className="app-sidebar-section">
          <p className="app-sidebar-section-label">Workbench</p>
          <div className="app-sidebar-link-stack">
            {TOOLS.map((tool) => {
              const Icon = tool.icon
              const locked = tool.requiresAuth && !canAccessCompiler(user)
              return (
                <NavLink
                  key={tool.key}
                  to={tool.path}
                  className={({ isActive }) =>
                    `app-sidebar-link${isActive ? ' is-active' : ''}${locked ? ' is-locked' : ''}`
                  }
                  onClick={handleClick(tool)}
                >
                  {locked
                    ? <Lock size={14} aria-hidden="true" style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
                    : <Icon size={18} aria-hidden="true" style={{ flexShrink: 0, color: 'var(--accent)' }} />}
                  <span>{tool.name}</span>
                  {locked && <span className="sr-only"> (sign in required)</span>}
                </NavLink>
              )
            })}
          </div>
        </section>
      </div>
    </nav>
  )
}
