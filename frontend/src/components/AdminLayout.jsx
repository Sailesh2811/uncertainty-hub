import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { ADMIN_MODULES } from '../lib/adminNav.js'
import { useAdminStatus } from '../lib/adminContext.js'
import { useAuthUser } from '../lib/authContext.js'
import ThemeToggle from './ThemeToggle.jsx'
import BrandWordmark from './ui/BrandWordmark.jsx'
import '../pages/admin/admin.css'

/**
 * The portal's shell.
 *
 * It is NOT the app's Layout, and that is the point. The learner chrome —
 * Overview, Learning, Projects, Tools, Assessment, the ambient motifs, the
 * paper grain — is a reading surface for a curriculum, and an operator here is
 * doing a different job: reading tables and changing someone's account. Nesting
 * the portal inside those tabs would put "Learning" one click from a suspend
 * button and make every admin screen look like a lesson.
 *
 * The rail keeps a permanent way back to the app, because this is the one
 * place in the product with no top tabs to escape through. Being outside
 * Layout, it brings its own skip link and its own theme toggle.
 */
export default function AdminLayout() {
  const status = useAdminStatus()
  const user = useAuthUser()

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main">Skip to content</a>
      <aside className="admin-rail">
        <div className="admin-rail-head">
          <span className="admin-rail-badge" aria-hidden="true">
            <ShieldCheck size={16} />
          </span>
          <span className="admin-rail-title">
            <strong><BrandWordmark className="admin-rail-wordmark" /></strong>
            <small>Admin portal</small>
          </span>
        </div>

        <nav className="admin-rail-nav" aria-label="Admin modules">
          {ADMIN_MODULES.map(module => {
            const Icon = module.icon
            return (
              <NavLink
                key={module.key}
                to={module.path}
                end={module.end}
                className={({ isActive }) => `admin-rail-link${isActive ? ' is-active' : ''}`}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{module.name}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="admin-rail-foot">
          <div className="admin-rail-row">
            <Link className="admin-rail-back" to="/">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to the app</span>
            </Link>
            <ThemeToggle />
          </div>
          <p className="admin-rail-who">
            Signed in as <strong>{user?.name || user?.email || 'administrator'}</strong>
            <span className="admin-role-chip">{status?.role || 'admin'}</span>
          </p>
        </div>
      </aside>

      <main className="admin-main" id="admin-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}

/**
 * The heading every admin screen opens with. Here rather than in each page so
 * the five cannot drift into five different heading sizes, and so a screen
 * that has an action (a refresh, a filter) has one place to put it.
 */
export function AdminPageHeader({ title, blurb, children }) {
  return (
    <header className="admin-page-head">
      <div>
        <h1 className="admin-page-title">{title}</h1>
        {blurb && <p className="admin-page-blurb">{blurb}</p>}
      </div>
      {children && <div className="admin-page-actions">{children}</div>}
    </header>
  )
}
