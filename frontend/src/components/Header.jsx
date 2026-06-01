import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Menu, MoonStar, SunMedium, X, LogOut } from 'lucide-react'
import { BRAND_NAME, PRODUCT_NAME } from '../lib/branding.js'
import { LESSON_TITLES, findLessonContext } from '../lib/lessons.js'
import brandIcon from '../assets/Qaulium-icon.png'
import brandText from '../assets/Qaulium-text.png'

const TABS = [
  { label: 'About Us', path: '/about' },
  { label: 'Learning', path: '/' },
  { label: 'Research Papers', path: '/papers' },
]

export function resolveHeaderState(pathname) {
  const parts = pathname.split('/').filter(Boolean)

  if (pathname === '/') {
    return { eyebrow: 'Home', title: PRODUCT_NAME, nextLabel: 'Start Learning', nextPath: '/lesson/qubits_states' }
  }

  if (parts[0] === 'lesson' && parts[1]) {
    const ctx = findLessonContext(parts[1])
    if (ctx) {
      const nextLesson = ctx.track.lessons[ctx.index + 1]
      const suffix = ctx.track.suffix || ''
      return {
        eyebrow: 'Now Reading',
        title: ctx.lesson.label,
        nextLabel: nextLesson ? nextLesson.label : 'Choose Track',
        nextPath: nextLesson ? `/lesson/${nextLesson.id}${suffix}` : '/',
      }
    }
    return {
      eyebrow: 'Now Reading',
      title: LESSON_TITLES[parts[1]] ?? 'Lesson',
      nextLabel: 'Choose Track',
      nextPath: '/',
    }
  }

  return { eyebrow: 'Workspace', title: PRODUCT_NAME, nextLabel: 'Home', nextPath: '/' }
}

function UserMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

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
  theme,
  onToggleTheme,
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
          <img src={brandIcon} alt="" className="app-topbar-brand-icon" />
          <div className="app-topbar-brand-copy">
            <img src={brandText} alt={BRAND_NAME} className="app-topbar-brand-text" />
            <span className="app-topbar-brand-tagline">QLearn · Quantum Learning Platform</span>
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
            <button className="app-topbar-icon-button" onClick={onToggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <MoonStar size={16} /> : <SunMedium size={16} />}
            </button>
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
