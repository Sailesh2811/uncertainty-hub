import { Link } from 'react-router-dom'
import { ArrowLeft, Atom } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="not-found-page">
      <div className="not-found-icon">
        <Atom size={48} />
      </div>
      <span className="not-found-code">404</span>
      <h1 className="not-found-title">Qubits Not Found</h1>
      <p className="not-found-description">
        This qubit collapsed into an undefined state. The page you're looking for doesn't exist in this superposition.
      </p>
      <Link to="/" className="btn-cta">
        <ArrowLeft size={16} />
        Back to Home
      </Link>
    </div>
  )
}
