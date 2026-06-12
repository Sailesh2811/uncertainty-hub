import { useEffect, useState, useCallback, startTransition } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import AuthModal from './AuthModal'
import { getUser, signIn, signOut, checkSession, onAuthChange } from '../lib/auth.js'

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
    <div className="app-shell-frame" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div
        className={`app-shell-grid no-sidebar${isMobile ? ' is-mobile' : ''}`}
      >
        <Header
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
          onSignInClick={() => setShowAuth(true)}
          onSignOut={handleSignOut}
        />


        <section className="app-shell-content">
          <main className="app-shell-content-scroll" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'flex-start', marginRight: 'auto', marginLeft: 'auto' }}>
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
