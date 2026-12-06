import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Coins, Menu, X, LogOut, LayoutDashboard, Settings, ShieldCheck } from 'lucide-react'
import ProductWordmark from './ui/ProductWordmark.jsx'
import BrandWordmark from './ui/BrandWordmark.jsx'
import { tabsFor, activeTab } from '../lib/nav.js'
import { getDueCount, loadDueCount, subscribeDueCount } from '../lib/reviewDue.js'
import { openReview } from '../lib/reviewDialog.js'
import { getCredits, onCreditsChanged } from '../lib/credits.js'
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
      // The visible "due" and its sr-only companions are hidden together on
      // narrow screens, so the name lives on the button itself.
      aria-label={`${due} Daily Five ${due === 1 ? 'question' : 'questions'} due today`}
    >
      <b>{due}</b>{' '}
      <span className="sr-only">review {due === 1 ? 'question' : 'questions'}</span>{' '}
      <span>due</span>
      <span className="sr-only"> today</span>
    </button>
  )
}

/**
 * The credit balance, linking to /credits. Hidden until it is known: a failed
 * read is not "0 credits" (the credits.js policy). Re-read when the tab
 * regains focus, when the page says credits moved, and at most once a minute
 * on navigation, since running code or the tutor can spend them.
 */
const CREDITS_REFRESH_MS = 60_000

function CreditBalance({ userId, pathname }) {
  // Keyed by account, so a sign-out and in never shows the last one's number.
  const [held, setHeld] = useState({ uid: null, balance: null })
  const last = useRef(0)
  const reload = useRef(null)

  useEffect(() => {
    last.current = 0
    if (!userId) return undefined
    let alive = true
    const load = () => {
      last.current = Date.now()
      getCredits()
        .then((c) => {
          if (alive && typeof c?.balance === 'number') setHeld({ uid: userId, balance: c.balance })
        })
        .catch(() => {})
    }
    load()
    const offChange = onCreditsChanged(load)
    window.addEventListener('focus', load)
    reload.current = () => { if (Date.now() - last.current > CREDITS_REFRESH_MS) load() }
    return () => {
      alive = false
      offChange()
      window.removeEventListener('focus', load)
      reload.current = null
    }
  }, [userId])

  useEffect(() => { reload.current?.() }, [pathname])

  const balance = held.uid === userId ? held.balance : null
  if (!userId || balance === null) return null
  const text = balance.toLocaleString('en-IN')
  return (
    <Link
      to="/credits"
      className="app-topbar-credits"
      aria-label={`${text} ${balance === 1 ? 'credit' : 'credits'}`}
    >
      <Coins size={16} aria-hidden="true" />
      <b>{text}</b>
      <span className="app-topbar-credits-word">credits</span>
    </Link>
  )
}

/**
 * The account menu is a disclosure, not an ARIA menu: a button that shows a
 * short list of links. role="menu" promises arrow-key navigation and menu
 * items, which this never had, so a screen reader announced a widget that
 * did not behave like one. Escape and a click outside close it, and focus
 * returns to the button.
 */
function UserMenu({ user, isAdmin, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const buttonRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    function handleKey(e) {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div className="app-topbar-user-wrap" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        className="app-topbar-user"
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
        aria-controls="account-menu"
      >
        <span className="app-topbar-user-copy">
          <span className="app-topbar-user-name">{user.name}</span>
        </span>
        <span className="sr-only"> account menu</span>
        {user.avatar
          ? <img src={user.avatar} alt="" className="app-topbar-avatar-img" referrerPolicy="no-referrer" />
          : <span className="app-topbar-avatar" aria-hidden="true">{user.initials}</span>
        }
      </button>

      {open && (
        <div className="app-topbar-user-dropdown" id="account-menu">
          <div className="app-topbar-dropdown-head">
            <p className="app-topbar-dropdown-name">{user.name}</p>
            <p className="app-topbar-dropdown-email">{user.email}</p>
          </div>
          <ul className="app-topbar-dropdown-list">
            <li>
              <Link className="app-topbar-dropdown-item" onClick={() => setOpen(false)} to="/dashboard">
                <LayoutDashboard size={16} aria-hidden="true" /> Dashboard
              </Link>
            </li>
            {/* Only for an admin, and only as an entrance. Hiding it from
                everyone else is about not advertising a door they cannot open;
                the door itself is held shut by RequireAdmin, by `require_admin`
                in the API, and by `public.is_admin()` in the policies. */}
            {isAdmin && (
              <li>
                <Link className="app-topbar-dropdown-item" onClick={() => setOpen(false)} to="/admin">
                  <ShieldCheck size={16} aria-hidden="true" /> Admin portal
                </Link>
              </li>
            )}
            <li>
              <Link className="app-topbar-dropdown-item" onClick={() => setOpen(false)} to="/settings">
                <Settings size={16} aria-hidden="true" /> Settings
              </Link>
            </li>
            <li>
              <button
                type="button"
                className="app-topbar-dropdown-item app-topbar-dropdown-item--danger"
                onClick={() => { setOpen(false); onSignOut() }}
              >
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </li>
          </ul>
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

  const hidden = isFloating && !isVisible
  const tabs = tabsFor(user)
  const current = activeTab(location.pathname, tabs)

  return (
    <header
      className={`app-topbar${isFloating ? ' app-topbar--floating' : ''}${hidden ? ' is-hidden' : ''}`}
      aria-hidden={hidden || undefined}
      inert={hidden}
    >
      <div className="app-topbar-brand">
        <button
          type="button"
          className="app-topbar-hamburger"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isSidebarOpen}
          aria-controls="mobile-menu"
        >
          {isSidebarOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>

        {/* A link, not a button: going home is navigation, and a link can be
            opened in a new tab. */}
        {/* The visible words are the name (voice control users say what they
            see); "home" is added for screen readers only. */}
        <Link className="app-topbar-brand-logo" to="/">
          <ProductWordmark className="app-topbar-brand-product" />
          <span className="app-topbar-brand-rule" aria-hidden="true" />
          <BrandWordmark className="app-topbar-brand-name" />
          <span className="sr-only">, home</span>
        </Link>
      </div>

      <div className="app-topbar-nav">
        <nav className="app-topbar-tabs" aria-label="Main">
          {tabs.map(tab => (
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
          <CreditBalance userId={user?.id} pathname={location.pathname} />
          <ThemeToggle />

          {user ? (
            <UserMenu user={user} isAdmin={isAdmin} onSignOut={onSignOut} />
          ) : (
            <button type="button" className="app-topbar-sign-in" onClick={onSignInClick}>
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
