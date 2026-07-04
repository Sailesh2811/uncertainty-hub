import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'

// Route components are code-split so heavy, route-specific dependencies (the
// Monaco editor on /compiler and /sandbox, the MDX + KaTeX lesson renderer on
// /lesson) are only downloaded when that route is actually visited. This keeps
// the initial bundle for the home page small.
const Home = lazy(() => import('./pages/Home'))
const Lesson = lazy(() => import('./pages/Lesson'))
const About = lazy(() => import('./pages/About'))
const Compiler = lazy(() => import('./pages/Compiler'))
const CircuitSandbox = lazy(() => import('./pages/CircuitSandbox'))
const Notebook = lazy(() => import('./pages/Notebook'))
const NotebookNote = lazy(() => import('./pages/NotebookNote'))
const Papers = lazy(() => import('./pages/Papers'))
const Projects = lazy(() => import('./pages/Projects'))
const ProjectWorkspace = lazy(() => import('./pages/ProjectWorkspace'))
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
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="settings" element={<Settings />} />
            <Route path="track/:level" element={<Navigate to="/" replace />} />
            <Route path="lesson/:id" element={<Lesson />} />
            <Route path="compiler" element={<Compiler />} />
            <Route path="sandbox" element={<CircuitSandbox />} />
            <Route path="notebook" element={<Notebook />} />
            <Route path="notebook/:id" element={<NotebookNote />} />
            <Route path="papers" element={<Papers />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:slug" element={<ProjectWorkspace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
