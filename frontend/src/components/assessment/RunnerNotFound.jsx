import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import './Runner.css'

/** The page an unknown test or challenge id lands on, instead of a silent redirect. */
export default function RunnerNotFound({ title, back, children }) {
  return (
    <div className="qr-shell">
      <div className="qr-notfound">
        <h1 className="qr-title">{title}</h1>
        <p className="qr-notfound-copy">{children}</p>
        <Link to={back} className="btn-primary">
          <ArrowLeft size={15} aria-hidden="true" /> Back to Assessment
        </Link>
      </div>
    </div>
  )
}
