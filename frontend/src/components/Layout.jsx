import { useEffect, useLayoutEffect, useState, useCallback, useRef, startTransition, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import { Link, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { X } from 'lucide-react'
import { PRODUCT_NAME } from '../lib/branding.js'
import { getLenis } from '../lib/smoothScroll.js'
import { useDialog } from '../lib/useDialog.js'
import ToolsSidebar from './ToolsSidebar'
import Header from './Header'
import { tabsFor, activeTab } from '../lib/nav.js'
import { pingActivity } from '../lib/activity.js'
import { getUser, signOut, checkSession, onAuthChange, getAccountStatus } from '../lib/auth.js'
import { initAccess } from '../lib/access.js'
import { startSmoothScroll } from '../lib/smoothScroll.js'
// Lazy: the dock renders math, so importing it here put KaTeX (74 kB) in the
// first-paint bundle of every page, including pages that never show it. It
// appears only after /api/tutor/status answers, so nothing waits on it.
const TutorDock = lazy(() => import('./TutorDock'))
const ReviewDialog = lazy(() => import('./ReviewDialog'))
const NoteLimitDialog = lazy(() => import('./NoteLimitDialog'))
import { resetDueCount } from '../lib/reviewDue.js'
import { closeReview, isReviewOpen, openReview, subscribeReview } from '../lib/reviewDialog.js'
import { NOTE_LIMIT_EVENT } from '../lib/notebook/noteAllowance.js'

const MOBILE_BREAKPOINT = 768

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth < MOBILE_BREAKPOINT
  )

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = (e) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return isMobile
}

/**
 * The page scrolls inside <main>, not the window, so the browser's own scroll
 * restoration never runs: a new page used to open at whatever depth the last
 * one was left at. A forward navigation starts at the top; Back and Forward
 * return to where that entry was left. Positions are keyed by history entry.
 */
const scrollPositions = new Map()

function scrollShellTo(scroller, y) {
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else if (scroller) scroller.scrollTop = y
}

function useScrollReset(scrollRef) {
  const location = useLocation()
  const navType = useNavigationType()
  const lastKey = useRef(location.key)
  const lastPath = useRef(location.pathname)

  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return
    // Remember where the entry we are leaving was left.
    scrollPositions.set(lastKey.current, scroller.scrollTop)
    const samePath = lastPath.current === location.pathname
    lastKey.current = location.key
    lastPath.current = location.pathname
    // A query or hash change on the same page (a tab, a filter) keeps its place.
    if (samePath) return
    if (navType === 'POP' && scrollPositions.has(location.key)) {
      const y = scrollPositions.get(location.key)
      requestAnimationFrame(() => scrollShellTo(scroller, y))
    } else {
      scrollShellTo(scroller, 0)
    }
  }, [location.key, location.pathname, navType, scrollRef])
}

/**
 * Say which page loaded. A screen reader does not notice a client-side route
 * change, so without this a reader who follows a link hears nothing at all.
 * RouteMeta sets document.title first; the title is read a frame later.
 */
function RouteAnnouncer() {
  const location = useLocation()
  const [message, setMessage] = useState('')
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return undefined }
    const id = setTimeout(() => {
      setMessage(document.title.split('|')[0].trim() || 'Page loaded')
    }, 150)
    return () => clearTimeout(id)
  }, [location.pathname])
  return <p className="sr-only" aria-live="polite" aria-atomic="true">{message}</p>
}

function MobileMenu({ user, showSidebar, onClose, onSignIn, onSignOut, children }) {
  const panel = useRef(null)
  const location = useLocation()
  useDialog(panel, { onClose })
  const tabs = tabsFor(user)
  const current = activeTab(location.pathname, tabs)
  return createPortal(
    <>
      <div className="mobile-sidebar-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        ref={panel}
        id="mobile-menu"
        className="mobile-sidebar"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
      >
        {/* The panel slides over the header's menu button, so it carries its
            own way out. A tap where the button was used to land on the first
            nav link and navigate away. */}
        <div className="mobile-sidebar-head">
          <Link className="mobile-sidebar-brand" to="/" onClick={onClose}>{PRODUCT_NAME}</Link>
          <button type="button" className="mobile-sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <nav className="mobile-nav" aria-label="Main">
          {tabs.map(tab => (
            <Link
              key={tab.path}
              to={tab.path}
              className={`mobile-nav-link${current === tab ? ' is-active' : ''}`}
              aria-current={current === tab ? 'page' : undefined}
              onClick={onClose}
            >
              {tab.label}
            </Link>
          ))}
          {!user && (
            <button type="button" className="mobile-nav-sign-in" onClick={onSignIn}>
              Sign in
            </button>
          )}
        </nav>
        {/* The account menu's avatar is easy to miss on a phone, so its
            entries are repeated here. */}
        {user && (
          <nav className="mobile-nav mobile-nav--account" aria-label="Account">
            {[['/dashboard', 'Dashboard'], ['/settings', 'Settings']].map(([path, label]) => (
              <Link
                key={path}
                to={path}
                className={`mobile-nav-link${location.pathname === path ? ' is-active' : ''}`}
                aria-current={location.pathname === path ? 'page' : undefined}
                onClick={onClose}
              >
                {label}
              </Link>
            ))}
            <button type="button" className="mobile-nav-link" onClick={onSignOut}>
              Sign out
            </button>
          </nav>
        )}
        {showSidebar && children}
      </aside>
    </>,
    document.body,
  )
}

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState(getUser)
  const isMobile = useIsMobile()
  const location = useLocation()
  const navigate = useNavigate()

  // Record the day for the dashboard calendar. Here rather than on the
  // dashboard itself, because a streak should count days the user came to
  // learn, not days they came to look at their streak. pingActivity() is
  // idempotent and self-throttles to one request per UTC day.
  const userId = user?.id
  useEffect(() => {
    if (userId) pingActivity()
  }, [userId])

  // The account's role and suspension, resolved once per signed-in session.
  //
  // TWO THINGS DEPEND ON IT, AND THEY ARE NOT THE SAME KIND OF THING.
  //
  // The admin entry in the user menu is chrome: it decides what is advertised,
  // and the portal's own guard plus the database decide what actually opens.
  //
  // The suspension check is enforcement, and this is the level it is enforced
  // at. A suspended account is signed out on its next page load. That is the
  // whole of it, stated plainly: it does not revoke an access token already in
  // flight, and it does not stop a write the notebook makes straight to
  // PostgREST. Making it airtight means an `is_active()` test in the WITH
  // CHECK of every user-owned table's write policy, which is a schema change
  // and not this. Here rather than in RequireAuth because RequireAuth only
  // covers the dashboard and the settings page, and a suspended reader should
  // not keep the run of the lessons either.
  //
  // The stored value carries the uid it was resolved for. Clearing it on sign
  // out would mean writing state from the effect body, and the check below is
  // the same answer without the extra render: a status belonging to the
  // previous account is not this account's status.
  const [account, setAccount] = useState(null)
  const activeAccount = account?.forUserId === userId ? account : null

  useEffect(() => {
    if (!userId) return undefined

    let alive = true
    getAccountStatus()
      .then(status => {
        if (!alive || !status) return
        setAccount({ ...status, forUserId: userId })
        if (status.isSuspended) {
          // Global scope: a suspension should not leave the account signed in
          // on the other three devices it was signed in on.
          signOut('global')
            .catch(() => {})
            .finally(() => { if (alive) navigate('/login?suspended=1', { replace: true }) })
        }
      })
      // A failed check leaves the chrome as it is. It is not a licence to
      // suspend somebody because the network blinked, and it is not a licence
      // to show an admin link either: `account` stays null and both fall to
      // their signed-in-learner defaults.
      .catch(() => {})

    return () => { alive = false }
  }, [userId, navigate])

  // The learning surfaces have no rail at all any more. The track sidebar that
  // used to run down every lesson page was a second, permanent copy of the
  // curriculum hierarchy — which meant the concept maps on /learn could only
  // ever be a decorative restatement of it, and the rail won every time
  // because it was on every page. The maps are the navigation now; a lesson
  // keeps its prev/next pager and a link back to the map it came from.
  //
  // The workbench keeps a rail, because it is not a hierarchy: three tools
  // with no order between them are exactly what a short list is for.
  const isToolsPage =
    location.pathname === '/tools' ||
    location.pathname.startsWith('/compiler') ||
    location.pathname.startsWith('/sandbox') ||
    location.pathname.startsWith('/notebook')

  const showSidebar = isToolsPage

  // The overview opens on a bare first screen for a visitor: the top bar is
  // floated out of the grid and hidden until they scroll. A signed-in reader
  // gets the Today strip at the top of the same page and needs the bar from
  // the start, so it stays docked for them, as on every other route.
  const isHome = location.pathname === '/' && !user
  const scrollRef = useRef(null)
  const contentRef = useRef(null)
  useScrollReset(scrollRef)
  // The floating topbar on the signed-out landing used to hide until the
  // reader scrolled past the hero, then slide down. That handoff left new
  // visitors without the brand, the nav or the theme toggle on first paint,
  // so the bar now stays visible on every page (still visually floating on
  // '/'; just no longer scroll-gated).
  const topbarVisible = true

  // Premium easing on the shell scroller. Mounted once for the life of the
  // shell: the scroller element is stable across routes, so re-creating it per
  // navigation would only drop the reader's momentum mid-flick.
  useEffect(
    () => startSmoothScroll(scrollRef.current, contentRef.current),
    []
  )

  // Check for Supabase session on mount (handles Google OAuth redirect).
  // A rejection means unreachable or timed out; the header falls back to the
  // signed-out state rather than leaving an unhandled promise behind.
  useEffect(() => {
    checkSession().then(u => setUser(u)).catch(() => setUser(null))
  }, [])

  useEffect(() => {
    initAccess()
  }, [])

  // Listen for Supabase auth state changes
  useEffect(() => {
    const subscription = onAuthChange((u) => setUser(u))
    return () => subscription?.unsubscribe()
  }, [])

  // Today's review is a popup any page can open (lib/reviewDialog.js). It
  // closes on navigation, so following a question's "from lesson" link lands
  // on the lesson rather than under the popup. `#review` is the address the
  // review used to have on the home page; an old link to it still opens it.
  const [reviewOpen, setReviewOpen] = useState(isReviewOpen)
  useEffect(() => subscribeReview(setReviewOpen), [])
  // The notebook's note limit (0017): the store announces it, this draws it.
  const [noteLimitOpen, setNoteLimitOpen] = useState(false)
  useEffect(() => {
    const open = () => setNoteLimitOpen(true)
    window.addEventListener(NOTE_LIMIT_EVENT, open)
    return () => window.removeEventListener(NOTE_LIMIT_EVENT, open)
  }, [])
  const closeNoteLimit = useCallback(() => setNoteLimitOpen(false), [])
  useEffect(() => { closeReview() }, [location.pathname])
  useEffect(() => {
    if (location.hash !== '#review') return
    if (user) openReview()
    navigate({ pathname: location.pathname, search: location.search }, { replace: true })
  }, [location.hash, location.pathname, location.search, user, navigate])

  async function handleSignOut() {
    await signOut()
    resetDueCount()
    closeReview()
    setUser(null)
    navigate('/')
  }

  const toggleSidebar = useCallback(() => setSidebarOpen(prev => !prev), [])
  const closeSidebar = useCallback(() => setSidebarOpen(false), [])

  // Close sidebar on route change or when switching to desktop
  useEffect(() => {
    startTransition(() => setSidebarOpen(false))
  }, [location.pathname, isMobile])

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (isMobile && sidebarOpen) {
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = '' }
    }
  }, [isMobile, sidebarOpen])

  return (
    <div className="app-shell-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <RouteAnnouncer />
      <div
        className={`app-shell-grid${isMobile ? ' is-mobile' : ''}${!showSidebar ? ' no-sidebar' : ''}${isHome ? ' has-floating-topbar' : ''}`}
      >
        <Header
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
          isAdmin={Boolean(activeAccount?.isAdmin)}
          onSignInClick={() => navigate('/login')}
          onSignOut={handleSignOut}
          isFloating={isHome}
          isVisible={topbarVisible}
        />

        {/* Desktop rail — the workbench only */}
        {!isMobile && showSidebar && (
          <aside className="app-shell-sidebar">
            <ToolsSidebar
              isCollapsed={false}
              onNavigate={() => {}}
            />
          </aside>
        )}

        {/* Mobile menu — the top-level tabs always, plus the workbench rail on
            the surfaces that have one. Gated on showSidebar this would be a
            hamburger that does nothing on every page but the tools. */}
        {isMobile && sidebarOpen && (
          <MobileMenu
            user={user}
            showSidebar={showSidebar}
            onClose={closeSidebar}
            onSignIn={() => { setSidebarOpen(false); navigate('/login') }}
            onSignOut={() => { setSidebarOpen(false); handleSignOut() }}
          >
            <ToolsSidebar
              isCollapsed={false}
              onNavigate={closeSidebar}
            />
          </MobileMenu>
        )}

        <section className="app-shell-content">
          <main className="app-shell-content-scroll" ref={scrollRef} id="main-content" tabIndex={-1}>
            <div className="app-shell-content-inner" ref={contentRef}>
              {/* Sindhu, on every page. Inside a lesson she gets that lesson;
                  elsewhere the server hands her the site map instead. */}
              <Suspense fallback={null}>
                <TutorDock lessonId={location.pathname.match(/^\/lesson\/([a-z0-9_]+)/)?.[1] || null} />
              </Suspense>
              {/* A boundary here, not only at the app root: without it a lazy
                  page suspending replaced the whole shell, so the header and
                  menu blinked out on every navigation to an unvisited page. */}
              <Suspense
                fallback={
                  <div className="route-fallback" role="status" aria-busy="true">
                    <div className="route-progress" aria-hidden="true" />
                    <span className="sr-only">Loading the page</span>
                    <div className="skeleton-line skeleton-title-short" />
                    <div className="skeleton-line skeleton-text" />
                    <div className="skeleton-line skeleton-text" />
                    <div className="skeleton-line skeleton-text-mid" />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
              {user && reviewOpen && (
                <Suspense fallback={null}>
                  <ReviewDialog />
                </Suspense>
              )}
              {user && noteLimitOpen && (
                <Suspense fallback={null}>
                  <NoteLimitDialog onClose={closeNoteLimit} />
                </Suspense>
              )}
            </div>
          </main>
        </section>
      </div>
    </div>
  )
}
