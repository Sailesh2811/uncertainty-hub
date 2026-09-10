import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'

// Route components are code-split so heavy, route-specific dependencies (the
// Monaco editor on /compiler and /sandbox, the MDX + KaTeX lesson renderer on
// /lesson) are only downloaded when that route is actually visited. This keeps
// the initial bundle for the home page small.
const Learn = lazy(() => import('./pages/Learn'))
const Lesson = lazy(() => import('./pages/Lesson'))
const About = lazy(() => import('./pages/About'))
const Compiler = lazy(() => import('./pages/Compiler'))
const CircuitSandbox = lazy(() => import('./pages/CircuitSandbox'))
const Notebook = lazy(() => import('./pages/Notebook'))
const NotebookNote = lazy(() => import('./pages/NotebookNote'))
const SharedNote = lazy(() => import('./pages/SharedNote'))
const Projects = lazy(() => import('./pages/Projects'))
const Tools = lazy(() => import('./pages/Tools'))
const ProjectWorkspace = lazy(() => import('./pages/ProjectWorkspace'))
const Assessment = lazy(() => import('./pages/Assessment'))
const TestRunner = lazy(() => import('./pages/TestRunner'))
const ChallengeRunner = lazy(() => import('./pages/ChallengeRunner'))
const Login = lazy(() => import('./pages/Login'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Settings = lazy(() => import('./pages/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))

function RouteFallback() {
  return (
    <div className="soft-panel" aria-busy="true" aria-label="Loading" style={{ margin: '2rem' }}>
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text-mid" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Standalone full-screen auth routes (no app chrome) */}
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/" element={<Layout />}>
            {/* The overview is the landing page: it makes the argument for why
                any of this matters before offering a curriculum. The lesson
                index lives at /learn, and /about is kept as a permanent
                redirect so existing links and bookmarks still resolve. */}
            <Route index element={<About />} />
            <Route path="learn" element={<Learn />} />
            <Route path="about" element={<Navigate to="/" replace />} />
            {/* Account surfaces: nothing here renders without a verified
                session, so the guard sits on the route rather than inside
                each page. Learning routes stay open — lib/access.js gates
                those by lesson count, not by a session. */}
            <Route element={<RequireAuth />}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="track/:level" element={<Navigate to="/learn" replace />} />
            <Route path="lesson/:id" element={<Lesson />} />
            {/* A long-form chapter is read a page at a time, and each page has
                its own address so it can be linked, bookmarked and paged back
                to. The segment is optional: /lesson/:id still opens page one.
                See components/chapters/chapterPages.js. */}
            <Route path="lesson/:id/:part" element={<Lesson />} />
            {/* The workbench. The three tools are their own destination rather
                than a shelf on the lesson sidebar — see lib/tools.js. Their
                individual paths are unchanged, so every link the lessons,
                notebook and project workspaces already carry still resolves. */}
            <Route path="tools" element={<Tools />} />
            <Route path="compiler" element={<Compiler />} />
            <Route path="sandbox" element={<CircuitSandbox />} />
            <Route path="notebook" element={<Notebook />} />
            {/* Before :id, or "shared" would be read as a note id. */}
            <Route path="notebook/shared/:slug" element={<SharedNote />} />
            <Route path="notebook/:id" element={<NotebookNote />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:slug" element={<ProjectWorkspace />} />
            {/* The assessment platform: a grid of tests plus a grid of
                single-question challenges (see pages/Assessment.jsx), each
                opening into its own runner. Challenge routes carry :kind
                because circuit/code/hardware challenge ids are not unique
                against each other — see lib/assessment/challenges.js. */}
            <Route path="assessment" element={<Assessment />} />
            <Route path="assessment/test/:testId" element={<TestRunner />} />
            <Route path="assessment/challenge/:kind/:challengeId" element={<ChallengeRunner />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
