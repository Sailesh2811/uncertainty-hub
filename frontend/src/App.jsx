import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'

const About = lazy(() => import('./pages/About'))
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
          <Route path="/" element={<Layout />}>
            <Route index element={<About />} />
            <Route path="about" element={<About />} />
            <Route path="lesson/:id" element={<Navigate to="/about" replace />} />
            <Route path="compiler" element={<Navigate to="/about" replace />} />
            <Route path="sandbox" element={<Navigate to="/about" replace />} />
            <Route path="papers" element={<Navigate to="/about" replace />} />
            <Route path="*" element={<Navigate to="/about" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
