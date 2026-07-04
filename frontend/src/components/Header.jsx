import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Menu, X, LogOut, Sun, Moon, LayoutDashboard, Settings } from 'lucide-react'
import { BRAND_NAME, PRODUCT_NAME, TAGLINE } from '../lib/branding.js'
import { getThemeMode, toggleThemeMode } from '../lib/theme.js'
import { TABS } from '../lib/nav.js'
import brandText from '../assets/Qaulium-text.png'

// Light/dark toggle. Reads the current mode on mount and flips it on click.
function ThemeToggle() {
  const [mode, setMode] = useState(getThemeMode)
  const isLight = mode === 'light'
  return (
    <button
      className="app-topbar-icon-button"
      onClick={() => setMode(toggleThemeMode())}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
    >
      {isLight ? <Moon size={16} /> : <Sun size={16} />}
    </button>
  )
}

function UserMenu({ user, onSignOut }) {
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
      <button className="app-topbar-user" onClick={() => setOpen(prev => !prev)}>
        <span className="app-topbar-user-name">{user.name}</span>
        {user.avatar
          ? <img src={user.avatar} alt={user.name} className="app-topbar-avatar-img" referrerPolicy="no-referrer" />
          : <span className="app-topbar-avatar">{user.initials}</span>
        }
      </button>

      {open && (
        <div className="app-topbar-user-dropdown">
          <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)' }}>
            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{user.name}</p>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</p>
          </div>
          <button className="app-topbar-dropdown-item" onClick={() => go('/dashboard')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <LayoutDashboard size={14} /> Dashboard
            </span>
          </button>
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
  onSignInClick,
  onSignOut,
}) {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <header className="app-topbar">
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
            <img src={brandText} alt={BRAND_NAME} className="app-topbar-brand-text" />
            <span className="app-topbar-brand-tagline">{PRODUCT_NAME} · {TAGLINE}</span>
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
            <UserMenu user={user} onSignOut={onSignOut} />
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
