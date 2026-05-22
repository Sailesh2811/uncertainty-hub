import { useState } from 'react'
import { X } from 'lucide-react'

export default function AuthModal({ onClose, onSignIn }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!name.trim()) return setError('Name is required')
    if (!email.trim() || !email.includes('@')) return setError('Valid email is required')

    onSignIn({ name: name.trim(), email: email.trim() })
  }

  return (
    <div className="auth-backdrop" onClick={onClose}>
      <div className="auth-modal" onClick={e => e.stopPropagation()}>
        <button className="auth-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <div className="auth-header">
          <h2 className="auth-title">Welcome to Quantum Codebook</h2>
          <p className="auth-subtitle">Sign in to track your learning progress</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="auth-name" className="auth-label">Name</label>
            <input
              id="auth-name"
              type="text"
              className="auth-input"
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-email" className="auth-label">Email</label>
            <input
              id="auth-email"
              type="email"
              className="auth-input"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="btn-cta auth-submit">
            Sign in
          </button>

          <p className="auth-note">
            Your data stays on this device. No password needed.
          </p>
        </form>
      </div>
    </div>
  )
}
