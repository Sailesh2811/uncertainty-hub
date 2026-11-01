import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import RouteMeta from './components/RouteMeta'

// Route components are code-split so heavy, route-specific dependencies (the
// Monaco editor on /compiler and /sandbox, the MDX + KaTeX lesson renderer on
// /lesson) are only downloaded when that route is actually visited. This keeps
// the initial bundle for the home page small.
const Learn = lazy(() => import('./pages/Learn'))
const QPathHome = lazy(() => import('./pages/QPathHome'))
const QPathChapter = lazy(() => import('./pages/QPathChapter'))
const Lesson = lazy(() => import('./pages/Lesson'))
const About = lazy(() => import('./pages/About'))
const Compiler = lazy(() => import('./pages/Compiler'))
const CircuitSandbox = lazy(() => import('./pages/CircuitSandbox'))
const Notebook = lazy(() => import('./pages/Notebook'))
const NotebookNote = lazy(() => import('./pages/NotebookNote'))
const SharedNote = lazy(() => import('./pages/SharedNote'))
const Projects = lazy(() => import('./pages/Projects'))
const Tools = lazy(() => import('./pages/Tools'))
const Labs = lazy(() => import('./pages/Labs'))
const LabHandoff = lazy(() => import('./pages/Labs').then((m) => ({ default: m.LabHandoff })))
const ProjectWorkspace = lazy(() => import('./pages/ProjectWorkspace'))
const Assessment = lazy(() => import('./pages/Assessment'))
const TestRunner = lazy(() => import('./pages/TestRunner'))
const ChallengeRunner = lazy(() => import('./pages/ChallengeRunner'))
const ContestRunner = lazy(() => import('./pages/ContestRunner'))
const Login = lazy(() => import('./pages/Login'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Settings = lazy(() => import('./pages/Settings'))
const Certificate = lazy(() => import('./pages/Certificate'))
const CourseCertificate = lazy(() => import('./pages/CourseCertificate'))
const Credits = lazy(() => import('./pages/Credits'))
const Pricing = lazy(() => import('./pages/Pricing'))
const NotFound = lazy(() => import('./pages/NotFound'))

// The admin portal. Lazy like every other route, and lazy for a second reason
// here: none of it is downloaded by a reader who is not an administrator, so
// the operator screens cost the curriculum nothing.
const RequireAdmin = lazy(() => import('./components/RequireAdmin'))
const AdminLayout = lazy(() => import('./components/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminUserDetail = lazy(() => import('./pages/admin/AdminUserDetail'))
const AdminLessons = lazy(() => import('./pages/admin/AdminLessons'))
const AdminProjects = lazy(() => import('./pages/admin/AdminProjects'))
const AdminContent = lazy(() => import('./pages/admin/AdminContent'))
const AdminContests = lazy(() => import('./pages/admin/AdminContests'))
const AdminContestDetail = lazy(() => import('./pages/admin/AdminContestDetail'))

// The page-shaped placeholder shown while a route's code downloads: a title
// bar and three lines of text, where the page's own title and copy will land.
function RouteFallback() {
  return (
    <div className="route-fallback" role="status" aria-busy="true">
      <span className="sr-only">Loading the page</span>
      <div className="skeleton-line skeleton-title-short" />
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text-mid" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteMeta />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Standalone full-screen auth routes (no app chrome) */}
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* The admin portal, outside the app Layout on purpose: the learner
              chrome is a reading surface for a curriculum, and an operator
              here is reading tables and changing accounts. Two guards, in
              order — RequireAuth resolves the session, RequireAdmin resolves
              the role and renders the 404 page for anyone who does not hold
              it. Neither is the protection: `public.is_admin()` in migration
              0008 gates every admin policy, and `require_admin` re-checks the
              profile on every API request. */}
          <Route element={<RequireAuth />}>
            <Route element={<RequireAdmin />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="users/:userId" element={<AdminUserDetail />} />
                <Route path="lessons" element={<AdminLessons />} />
                <Route path="projects" element={<AdminProjects />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="contests" element={<AdminContests />} />
                <Route path="contests/:contestId" element={<AdminContestDetail />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<Layout />}>
            {/* The overview is the landing page: it makes the argument for why
                any of this matters before offering a curriculum. The lesson
                index lives at /learn, and /about is kept as a permanent
                redirect so existing links and bookmarks still resolve. */}
            <Route index element={<About />} />
            <Route path="about" element={<Navigate to="/" replace />} />
            {/* Public: a price is something to read before signing up. Buying
                needs an account, which the page asks for at the button. */}
            <Route path="pricing" element={<Pricing />} />
            {/* A note its author published is meant to be read by anyone with
                the link, so it stays outside the sign-in wall. Before the
                guarded notebook/:id, or "shared" would be read as a note id. */}
            <Route path="notebook/shared/:slug" element={<SharedNote />} />

            {/* Everything else needs an account (2026-10). The overview,
                pricing and a shared note are what a signed-out visitor sees;
                every other path goes to /login and back with ?next=. What a
                signed-in free account may open past that is the paywall's
                question (lib/entitlements.js, app/services/entitlements.py). */}
            <Route element={<RequireAuth />}>
              {/* Q-Path (2026-10-31 redesign) is its own visual course for
                  complete beginners, not a map over /learn. The old map page
                  (pages/QPath.jsx) is kept but no longer routed. */}
              <Route path="path" element={<QPathHome />} />
              <Route path="path/:chapter" element={<QPathChapter />} />
              <Route path="learn" element={<Learn />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="settings" element={<Settings />} />
              <Route path="certificate" element={<Certificate />} />
              <Route path="certificate/:course" element={<CourseCertificate />} />
              <Route path="credits" element={<Credits />} />
              <Route path="track/:level" element={<Navigate to="/learn" replace />} />
              <Route path="lesson/:id" element={<Lesson />} />
              {/* A long-form chapter is read a page at a time, and each page
                  has its own address so it can be linked, bookmarked and paged
                  back to. The segment is optional: /lesson/:id still opens
                  page one. See components/chapters/chapterPages.js. */}
              <Route path="lesson/:id/:part" element={<Lesson />} />
              {/* The workbench. The three tools are their own destination
                  rather than a shelf on the lesson sidebar, see lib/tools.js. */}
              <Route path="tools" element={<Tools />} />
              <Route path="compiler" element={<Compiler />} />
              <Route path="sandbox" element={<CircuitSandbox />} />
              <Route path="notebook" element={<Notebook />} />
              <Route path="notebook/:id" element={<NotebookNote />} />
              <Route path="projects" element={<Projects />} />
              <Route path="projects/:slug" element={<ProjectWorkspace />} />
              {/* The 3D hardware labs are their own page entries (see
                  lib/hardwareLabs.js); /labs/:lab only hands over to them,
                  and each lab page checks its own entitlement before boot. */}
              <Route path="labs" element={<Labs />} />
              <Route path="labs/:lab" element={<LabHandoff />} />
              {/* The assessment platform: open to every signed-in account for
                  now. Challenge routes carry :kind because circuit/code/
                  hardware challenge ids are not unique against each other. */}
              <Route path="assessment" element={<Assessment />} />
              <Route path="assessment/test/:testId" element={<TestRunner />} />
              <Route path="assessment/challenge/:kind/:challengeId" element={<ChallengeRunner />} />
              <Route path="assessment/contest/:slug" element={<ContestRunner />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
