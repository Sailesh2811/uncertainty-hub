import { useEffect, useState, useCallback, useRef, startTransition } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import ToolsSidebar from './ToolsSidebar'
import Header from './Header'
import { TABS } from '../lib/nav.js'
import { pingActivity } from '../lib/activity.js'
import { getUser, signOut, checkSession, onAuthChange } from '../lib/auth.js'
import { initAccess } from '../lib/access.js'
import { AmbientMotifs } from './QuantumMotifs'

const MOBILE_BREAKPOINT = 768

// How far down the landing page the reader has to scroll before the top bar
// slides in. Roughly one thumb-flick: far enough that the first screen stays
// uncluttered, short enough that the bar is never hard to get back.
const TOPBAR_REVEAL_AT = 120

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

  // The landing page opens on a bare first screen: the top bar is floated out
  // of the grid and hidden until the reader scrolls. Every other route keeps
  // the bar docked in row 1 as before.
  const isHome = location.pathname === '/'
  const scrollRef = useRef(null)
  const [scrolledPast, setScrolledPast] = useState(false)
  // Off the landing page the bar is always docked and always visible; the
  // scroll position only decides anything on '/'.
  const topbarVisible = !isHome || scrolledPast

  useEffect(() => {
    if (!isHome) return undefined
    const el = scrollRef.current
    if (!el) return undefined

    let frame = 0
    const read = () => setScrolledPast(el.scrollTop > TOPBAR_REVEAL_AT)
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => { frame = 0; read() })
    }

    read()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [isHome])

  // Ambient quantum-motif backdrop on every page.
  const showAmbient = true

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

  async function handleSignOut() {
    await signOut()
    setUser(null)
    navigate('/')
  }

  const toggleSidebar = useCallback(() => setSidebarOpen(prev => !prev), [])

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
      <div 
        className={`app-shell-grid${isMobile ? ' is-mobile' : ''}${!showSidebar ? ' no-sidebar' : ''}${isHome ? ' has-floating-topbar' : ''}`}
        style={{ '--sidebar-width': '280px' }}
      >
        <Header
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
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
              onRequireAuth={() => navigate('/login')}
            />
          </aside>
        )}

        {/* Mobile menu — the top-level tabs always, plus the workbench rail on
            the surfaces that have one. Gated on showSidebar this would be a
            hamburger that does nothing on every page but the tools. */}
        {isMobile && sidebarOpen && (
          <>
            <div className="mobile-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
            <aside className="mobile-sidebar">
              <nav className="mobile-nav">
                {TABS.map(tab => (
                  <button
                    key={tab.path}
                    className={`mobile-nav-link${location.pathname === tab.path ? ' is-active' : ''}`}
                    onClick={() => { setSidebarOpen(false); navigate(tab.path) }}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>

              {showSidebar && (
                <ToolsSidebar
                  isCollapsed={false}
                  onNavigate={() => setSidebarOpen(false)}
                  onRequireAuth={() => { setSidebarOpen(false); navigate('/login') }}
                />
              )}
            </aside>
          </>
        )}

        {/* The sheet the whole application is printed on: a seamless crop of
            the paper the product's artwork was made on, fixed to the viewport
            so the texture stays put while the page scrolls over it, and
            blended in soft-light so it grains both themes without tinting
            either. Sits under the top bar, over everything else. */}
        <div className="paper-grain" aria-hidden="true" />

        <section className="app-shell-content">
          {showAmbient && <AmbientMotifs />}
          <main className="app-shell-content-scroll" ref={scrollRef}>
            <Outlet />
          </main>
        </section>
      </div>
    </div>
  )
}
