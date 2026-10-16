import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut, LayoutDashboard, Settings, ShieldCheck } from 'lucide-react'
import { BRAND_NAME, PRODUCT_NAME } from '../lib/branding.js'
import { TABS, activeTab } from '../lib/nav.js'
import { getDueCount, loadDueCount, subscribeDueCount } from '../lib/reviewDue.js'
import { openReview } from '../lib/reviewDialog.js'
import ThemeToggle from './ThemeToggle.jsx'

/**
 * Reviews due, as the one number in the bar. Hidden until it is known and
 * above zero: an unknown count is not "0 due", and nothing due is not news.
 */
function DueCount({ userId }) {
  const [due, setDue] = useState(getDueCount)

  useEffect(() => {
    const off = subscribeDueCount(setDue)
    if (userId) loadDueCount()
    return off
  }, [userId])

  if (!userId || !due) return null
  return (
    <button
      type="button"
      className="app-topbar-due"
      onClick={openReview}
      aria-haspopup="dialog"
      aria-label={`${due} review ${due === 1 ? 'question' : 'questions'} due today`}
    >
      <b>{due}</b> <span>due</span>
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
              <LayoutDashboard size={14} /> Your record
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
  const current = activeTab(location.pathname)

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

        <button
          className="app-topbar-brand-logo"
          onClick={() => navigate('/')}
          aria-label={`${BRAND_NAME}, home`}
        >
          <span className="app-topbar-brand-name">{BRAND_NAME}</span>
          <span className="app-topbar-brand-product">{PRODUCT_NAME}</span>
        </button>
      </div>

      <div className="app-topbar-nav">
        <nav className="app-topbar-tabs" aria-label="Main">
          {TABS.map(tab => (
            <Link
              key={tab.label}
              to={tab.path}
              className={`app-topbar-tab${current === tab ? ' is-active' : ''}`}
              aria-current={current === tab ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <div className="app-topbar-actions">
          <DueCount userId={user?.id} />
          <ThemeToggle />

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
