import { useEffect, useState, useCallback } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Sidebar from './Sidebar'
import Header from './Header'
import AuthModal from './AuthModal'
import { getUser, signIn, signOut, checkSession, onAuthChange } from '../lib/auth.js'
import brandLogo from '../assets/Qualium-AI-Logo.png'

const THEME_STORAGE_KEY = 'quantum-codebook-theme'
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
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [theme, setTheme] = useState(getInitialTheme)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState(getUser)
  const [showAuth, setShowAuth] = useState(false)
  const isMobile = useIsMobile()
  const location = useLocation()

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

  // Close mobile sidebar on route change
  useEffect(() => {
    if (isMobile) setSidebarOpen(false)
  }, [location.pathname, isMobile])

  // Close mobile sidebar when switching to desktop
  useEffect(() => {
    if (!isMobile) setSidebarOpen(false)
  }, [isMobile])

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
      return
    }
    document.exitFullscreen().catch(() => {})
  }

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    const meta = document.querySelector("meta[name='theme-color']")
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1C1917' : '#FFF8E7')
  }, [theme])

  useEffect(() => {
    const favicon = document.querySelector("link[rel='icon']") || document.createElement('link')
    favicon.setAttribute('rel', 'icon')
    favicon.setAttribute('type', 'image/png')
    favicon.setAttribute('href', brandLogo)
    if (!favicon.parentNode) document.head.appendChild(favicon)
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
      <div className={`app-shell-grid${isMobile ? ' is-mobile' : ''}`}>
        <Header
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          theme={theme}
          onToggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
          onSignInClick={() => setShowAuth(true)}
          onSignOut={handleSignOut}
        />

        {/* Desktop sidebar — always visible, no toggle */}
        {!isMobile && (
          <aside className="app-shell-sidebar">
            <Sidebar onRequireAuth={() => setShowAuth(true)} />
          </aside>
        )}

        {/* Mobile sidebar — overlay */}
        {isMobile && sidebarOpen && (
          <>
            <div className="mobile-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
            <aside className="mobile-sidebar">
              <Sidebar onNavigate={() => setSidebarOpen(false)} onRequireAuth={() => { setSidebarOpen(false); setShowAuth(true) }} />
            </aside>
          </>
        )}

        <section className="app-shell-content">
          <main className="app-shell-content-scroll">
            <Outlet />
          </main>
        </section>
      </div>

      <button className="chatbot-trigger" aria-label="Open Chatbot">
        <MessageCircle />
      </button>

      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} onSignIn={handleSignIn} />
      )}
    </div>
  )
}
