import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Lesson from './pages/Lesson'
import About from './pages/About'
import Compiler from './pages/Compiler'
import CircuitSandbox from './pages/CircuitSandbox'
import Papers from './pages/Papers'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="track/:level" element={<Navigate to="/" replace />} />
          <Route path="lesson/:id" element={<Lesson />} />
          <Route path="compiler" element={<Compiler />} />
          <Route path="sandbox" element={<CircuitSandbox />} />
          <Route path="papers" element={<Papers />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
