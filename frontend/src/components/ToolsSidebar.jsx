import { NavLink } from 'react-router-dom'
import { LayoutGrid } from 'lucide-react'
import { TOOLS } from '../lib/tools.js'

/**
 * The rail for the workbench routes. It is deliberately not the lesson
 * Sidebar: the tools are not a track, they have no order and no completion,
 * so the only thing worth carrying here is the way back to the index and the
 * two tools you are not currently in.
 */
//
// It used to draw a padlock on the Compiler for signed-out readers. Every
// workbench route is under RequireAuth now (App.jsx), so this rail is only
// ever shown to a signed-in reader and the padlock was unreachable.
export default function ToolsSidebar({ onNavigate, isCollapsed = false }) {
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
                  onClick={onNavigate}
                  title={tool.name}
                  aria-label={tool.name}
                >
                  <Icon size={18} aria-hidden="true" style={{ color: 'var(--accent)' }} />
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
              return (
                <NavLink
                  key={tool.key}
                  to={tool.path}
                  className={({ isActive }) =>
                    `app-sidebar-link${isActive ? ' is-active' : ''}`
                  }
                  onClick={onNavigate}
                >
                  <Icon size={18} aria-hidden="true" style={{ flexShrink: 0, color: 'var(--accent)' }} />
                  <span>{tool.name}</span>
                </NavLink>
              )
            })}
          </div>
        </section>
      </div>
    </nav>
  )
}
