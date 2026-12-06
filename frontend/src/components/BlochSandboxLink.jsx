import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useBlochSandboxPath } from '../lib/quantum/blochHandoff.js'

/**
 * Redirector from the Bloch sphere to the Circuit Sandbox. The link carries the
 * sphere's current state as a two-gate circuit on q0 (RY for the odds, RZ for
 * the phase), so the reader lands on the state they were looking at.
 * Lazy-loaded by the page: it pulls in the circuit model, which the first
 * paint does not need.
 */
export default function BlochSandboxLink({ className = 'redirect-chip' }) {
  const to = useBlochSandboxPath()
  return (
    <Link to={to} className={className}>
      Continue this state in the Sandbox <ArrowRight size={14} aria-hidden="true" />
    </Link>
  )
}
