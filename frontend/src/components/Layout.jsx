import { useEffect, useState, useCallback, startTransition } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import { TABS } from '../lib/nav.js'
import { getUser, signOut, checkSession, onAuthChange } from '../lib/auth.js'
import { AmbientMotifs } from './QuantumMotifs'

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

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState(getUser)
  const isMobile = useIsMobile()
  const location = useLocation()
  const navigate = useNavigate()

  // The lesson sidebar belongs to the learning surfaces only. Note that '/' is
  // the overview, not the lesson index — the index is at '/learn'.
  const isLearningPage =
    location.pathname === '/learn' ||
    location.pathname.startsWith('/lesson/') ||
    location.pathname.startsWith('/compiler') ||
    location.pathname.startsWith('/sandbox') ||
    location.pathname.startsWith('/notebook')

  // The single-note editor is a distraction-free, full-width writing surface:
  // no sidebar, so the document uses the whole screen.
  const isNoteEditor = /^\/notebook\/[^/]+/.test(location.pathname)
  const showSidebar = isLearningPage && !isNoteEditor

  // Ambient quantum-motif backdrop on every page — except the distraction-free
  // note editor. Spans the full content width, so it also fills the wide edge
  // gutters that centered page content leaves blank.
  const showAmbient = !isNoteEditor

  // Check for Supabase session on mount (handles Google OAuth redirect)
  useEffect(() => {
    checkSession().then(u => setUser(u))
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

  // Single pitch-black theme — pin it once on mount.
  useEffect(() => {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.style.colorScheme = 'dark'
    const meta = document.querySelector("meta[name='theme-color']")
    if (meta) meta.setAttribute('content', '#000000')
  }, [])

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
        className={`app-shell-grid${isMobile ? ' is-mobile' : ''}${!showSidebar ? ' no-sidebar' : ''}`}
        style={{ '--sidebar-width': '280px' }}
      >
        <Header
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
          onSignInClick={() => navigate('/login')}
          onSignOut={handleSignOut}
        />

        {/* Desktop sidebar — learning pages, but not the full-screen note editor */}
        {!isMobile && showSidebar && (
          <aside className="app-shell-sidebar">
            <Sidebar
              isCollapsed={false}
              onNavigate={() => {}}
              onRequireAuth={() => navigate('/login')}
            />
          </aside>
        )}

        {/* Mobile sidebar — overlay, only on learning pages */}
        {isMobile && sidebarOpen && isLearningPage && (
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

              {isLearningPage && (
                <Sidebar
                  isCollapsed={false}
                  onToggleCollapse={() => {}}
                  onNavigate={() => setSidebarOpen(false)}
                  onRequireAuth={() => { setSidebarOpen(false); navigate('/login') }}
                />
              )}
            </aside>
          </>
        )}

        <section className="app-shell-content">
          {showAmbient && <AmbientMotifs />}
          <main className="app-shell-content-scroll">
            <Outlet />
          </main>
        </section>
      </div>
    </div>
  )
}
