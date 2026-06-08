import { useEffect, useState, useCallback, startTransition } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import AuthModal from './AuthModal'
import { getUser, signIn, signOut, checkSession, onAuthChange } from '../lib/auth.js'

const THEME_STORAGE_KEY = 'qlearn-theme'
const MOBILE_BREAKPOINT = 768

function getInitialTheme() {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    return 'dark'
  }
  return 'dark'
}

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
  const [theme, setTheme] = useState(getInitialTheme)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('qlearn-sidebar-collapsed') === 'true'
    } catch {
      return false
    }
  })
  const [user, setUser] = useState(getUser)
  const [showAuth, setShowAuth] = useState(false)
  const isMobile = useIsMobile()
  const location = useLocation()

  const isLearningPage =
    location.pathname === '/' ||
    location.pathname.startsWith('/lesson/') ||
    location.pathname.startsWith('/compiler') ||
    location.pathname.startsWith('/sandbox')

  // Check for Supabase session on mount (handles Google OAuth redirect)
  useEffect(() => {
    checkSession().then(u => {
      if (u) { setUser(u); setShowAuth(false) }
    })
  }, [])

  // Listen for Supabase auth state changes
  useEffect(() => {
    const subscription = onAuthChange((u) => {
      setUser(u)
      if (u) setShowAuth(false)
    })
    return () => subscription?.unsubscribe()
  }, [])

  function handleSignIn(credentials) {
    const u = signIn(credentials)
    setUser(u)
    setShowAuth(false)
  }

  async function handleSignOut() {
    await signOut()
    setUser(null)
  }

  const toggleSidebar = useCallback(() => setSidebarOpen(prev => !prev), [])
  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem('qlearn-sidebar-collapsed', String(next))
      } catch {}
      return next
    })
  }, [])

  // Close sidebar on route change or when switching to desktop
  useEffect(() => {
    startTransition(() => setSidebarOpen(false))
  }, [location.pathname, isMobile])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    const meta = document.querySelector("meta[name='theme-color']")
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1C1917' : '#FFF8E7')
  }, [theme])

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
        className={`app-shell-grid${isMobile ? ' is-mobile' : ''}${!isLearningPage ? ' no-sidebar' : ''}`}
        style={{ '--sidebar-width': sidebarCollapsed && !isMobile ? '84px' : '280px' }}
      >
        <Header
          theme={theme}
          onToggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
          onSignInClick={() => setShowAuth(true)}
          onSignOut={handleSignOut}
        />

        {/* Desktop sidebar — only on learning pages */}
        {!isMobile && isLearningPage && (
          <aside className="app-shell-sidebar">
            <Sidebar
              isCollapsed={sidebarCollapsed}
              onToggleCollapse={toggleSidebarCollapse}
              onNavigate={() => {}}
              onRequireAuth={() => setShowAuth(true)}
            />
          </aside>
        )}

        {/* Mobile sidebar — overlay, only on learning pages */}
        {isMobile && sidebarOpen && isLearningPage && (
          <>
            <div className="mobile-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
            <aside className="mobile-sidebar">
              <Sidebar
                isCollapsed={false}
                onToggleCollapse={() => {}}
                onNavigate={() => setSidebarOpen(false)}
                onRequireAuth={() => { setSidebarOpen(false); setShowAuth(true) }}
              />
            </aside>
          </>
        )}

        <section className="app-shell-content">
          <main className="app-shell-content-scroll">
            <Outlet />
          </main>
        </section>
      </div>

      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} onSignIn={handleSignIn} />
      )}
    </div>
  )
}
