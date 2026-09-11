import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Menu, X, LogOut, LayoutDashboard, Settings, ShieldCheck, Sun, Moon } from 'lucide-react'
import { BRAND_NAME, PRODUCT_NAME, TAGLINE } from '../lib/branding.js'
import { TABS } from '../lib/nav.js'
import { useTheme } from '../lib/useTheme.js'

function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()
  // The icon shows the theme you would switch *to*, which is what a single
  // toggle button is asking about. Labelling it with the current theme instead
  // reads as a status indicator and gets clicked by accident.
  const target = isDark ? 'light' : 'dark'

  return (
    <button
      className="app-topbar-icon-button app-topbar-theme-toggle"
      onClick={toggleTheme}
      aria-label={`Switch to ${target} theme`}
      title={`Switch to ${target} theme`}
    >
      {isDark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}

function UserMenu({ user, isAdmin, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  function go(path) {
    setOpen(false)
    navigate(path)
  }

  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div className="app-topbar-user-wrap" ref={ref}>
      <button
        className="app-topbar-user"
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="app-topbar-user-copy">
          <span className="app-topbar-user-name">{user.name}</span>
          <span className="app-topbar-user-role">{isAdmin ? 'Administrator' : 'Reader'}</span>
        </span>
        {user.avatar
          ? <img src={user.avatar} alt="" className="app-topbar-avatar-img" referrerPolicy="no-referrer" />
          : <span className="app-topbar-avatar" aria-hidden="true">{user.initials}</span>
        }
      </button>

      {open && (
        <div className="app-topbar-user-dropdown" role="menu">
          <div className="app-topbar-dropdown-head">
            <span className="app-topbar-dropdown-label">Signed in as</span>
            <p className="app-topbar-dropdown-name">{user.name}</p>
            <p className="app-topbar-dropdown-email">{user.email}</p>
          </div>
          <button className="app-topbar-dropdown-item" onClick={() => go('/dashboard')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <LayoutDashboard size={14} /> Dashboard
            </span>
          </button>
          {/* Only for an admin, and only as an entrance. Hiding it from
              everyone else is about not advertising a door they cannot open;
              the door itself is held shut by RequireAdmin, by `require_admin`
              in the API, and by `public.is_admin()` in the policies. */}
          {isAdmin && (
            <button className="app-topbar-dropdown-item" onClick={() => go('/admin')}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={14} /> Admin portal
              </span>
            </button>
          )}
          <button className="app-topbar-dropdown-item" onClick={() => go('/settings')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Settings size={14} /> Settings
            </span>
          </button>
          <button
            className="app-topbar-dropdown-item app-topbar-dropdown-item--danger"
            onClick={() => { onSignOut(); setOpen(false) }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <LogOut size={14} /> Sign out
            </span>
          </button>
        </div>
      )}
    </div>
  )
}

export default function Header({
  isSidebarOpen,
  onToggleSidebar,
  user,
  isAdmin = false,
  onSignInClick,
  onSignOut,
  // On the landing page the bar is lifted out of the grid and floated over the
  // hero, so the first screen is the page itself. `isVisible` then slides it
  // down once the reader has scrolled past that first screen.
  isFloating = false,
  isVisible = true,
}) {
  const location = useLocation()
  const navigate = useNavigate()

  const hidden = isFloating && !isVisible

  return (
    <header
      className={`app-topbar${isFloating ? ' app-topbar--floating' : ''}${hidden ? ' is-hidden' : ''}`}
      aria-hidden={hidden || undefined}
      inert={hidden}
    >
      <div className="app-topbar-brand">
        <button
          className="app-topbar-hamburger"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <button className="app-topbar-brand-logo" onClick={() => navigate('/')}>
          <div className="app-topbar-brand-copy">
            <span className="app-topbar-brand-name">{PRODUCT_NAME}</span>
            <span className="app-topbar-brand-tagline">{BRAND_NAME} · {TAGLINE}</span>
          </div>
        </button>
      </div>

      <div className="app-topbar-nav">
        <nav className="app-topbar-tabs">
          {TABS.map(tab => (
            <button
              key={tab.label}
              className={`app-topbar-tab${location.pathname === tab.path ? ' is-active' : ''}`}
              onClick={() => navigate(tab.path)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="app-topbar-actions">
          <div className="app-topbar-icon-group">
            <ThemeToggle />
            <button className="app-topbar-icon-button" aria-label="Notifications" title="Notifications coming soon" style={{ opacity: 0.5, cursor: 'default' }}>
              <Bell size={16} />
            </button>
          </div>

          {user ? (
            <UserMenu user={user} isAdmin={isAdmin} onSignOut={onSignOut} />
          ) : (
            <button className="app-topbar-sign-in" onClick={onSignInClick}>
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
