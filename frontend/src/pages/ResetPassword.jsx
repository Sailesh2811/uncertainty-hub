import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, CheckCircle2 } from 'lucide-react'
import { supabase, updatePassword } from '../lib/auth.js'
import { BRAND_NAME } from '../lib/branding.js'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)   // recovery session present?
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  // Supabase parses the recovery token from the URL and emits PASSWORD_RECOVERY.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) setReady(true)
    })
    return () => subscription?.unsubscribe()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('Password must be at least 6 characters')
    if (password !== confirm) return setError('Passwords do not match')
    setBusy(true)
    try {
      await updatePassword(password)
      setDone(true)
      setTimeout(() => navigate('/dashboard', { replace: true }), 1600)
    } catch (err) {
      setError(err.message || 'Could not update password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card soft-panel">
        <div className="auth-header">
          <h1 className="auth-title">Set a new password</h1>
          <p className="auth-subtitle">Choose a new password for your account</p>
        </div>

        {done ? (
          <div className="auth-success">
            <CheckCircle2 size={40} />
            <p>Password updated. Redirecting to your dashboard…</p>
          </div>
        ) : !ready ? (
          <p className="auth-subtitle" style={{ textAlign: 'center' }}>
            Open this page from the reset link in your email. If you got here directly,
            {' '}<button className="auth-link" onClick={() => navigate('/login')}>request a new link</button>.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label htmlFor="new-pass" className="auth-label">New password</label>
              <input id="new-pass" type="password" className="auth-input" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="auth-field">
              <label htmlFor="confirm-pass" className="auth-label">Confirm password</label>
              <input id="confirm-pass" type="password" className="auth-input" placeholder="••••••••"
                value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" className="btn-cta auth-submit" disabled={busy}>
              {busy && <Loader2 size={16} className="spin" />} Update password
            </button>
          </form>
        )}

        <p className="auth-home-link" style={{ textAlign: 'center' }}>{BRAND_NAME}</p>
      </div>
    </div>
  )
}
