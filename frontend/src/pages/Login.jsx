import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Loader2, ArrowLeft } from 'lucide-react'
import {
  signInWithPassword,
  signUpWithPassword,
  signInWithGoogle,
  sendPasswordReset,
  checkSession,
} from '../lib/auth.js'
import { BRAND_NAME } from '../lib/branding.js'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/dashboard'

  const [mode, setMode] = useState('signin') // 'signin' | 'signup' | 'forgot'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)

  // If already signed in, bounce to the dashboard.
  useEffect(() => {
    checkSession().then(u => { if (u) navigate(redirectTo, { replace: true }) })
  }, [navigate, redirectTo])

  function switchMode(next) {
    setMode(next)
    setError('')
    setNotice('')
    setPassword('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    const mail = email.trim()
    if (!mail || !mail.includes('@')) return setError('Enter a valid email address')

    if (mode === 'forgot') {
      setBusy(true)
      try {
        await sendPasswordReset(mail)
        setNotice('Password reset link sent — check your inbox.')
      } catch (err) {
        setError(err.message || 'Could not send reset email')
      } finally {
        setBusy(false)
      }
      return
    }

    if (password.length < 6) return setError('Password must be at least 6 characters')
    if (mode === 'signup' && !fullName.trim()) return setError('Please enter your name')

    setBusy(true)
    try {
      if (mode === 'signup') {
        const user = await signUpWithPassword({ email: mail, password, fullName })
        if (user) {
          navigate(redirectTo, { replace: true })
        } else {
          setNotice('Account created — check your email to confirm, then sign in.')
          switchMode('signin')
        }
      } else {
        await signInWithPassword({ email: mail, password })
        navigate(redirectTo, { replace: true })
      }
    } catch (err) {
      setError(friendlyError(err.message, mode))
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogle() {
    setGoogleBusy(true)
    setError('')
    try {
      await signInWithGoogle() // redirects away
    } catch (err) {
      setError(err.message || 'Google sign-in failed')
      setGoogleBusy(false)
    }
  }

  const titles = {
    signin: 'Welcome back',
    signup: `Join ${BRAND_NAME}`,
    forgot: 'Reset your password',
  }
  const subtitles = {
    signin: 'Sign in to track your learning progress',
    signup: 'Create an account to save progress, code, and notes',
    forgot: "Enter your email and we'll send you a reset link",
  }

  return (
    <div className="auth-page">
      <div className="auth-card soft-panel">
        <div className="auth-header">
          <h1 className="auth-title">{titles[mode]}</h1>
          <p className="auth-subtitle">{subtitles[mode]}</p>
        </div>

        {mode !== 'forgot' && (
          <>
            <button className="auth-google-btn" onClick={handleGoogle} disabled={googleBusy}>
              <GoogleIcon />
              {googleBusy ? 'Redirecting…' : 'Continue with Google'}
            </button>
            <div className="auth-divider"><span>or</span></div>
          </>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'signup' && (
            <div className="auth-field">
              <label htmlFor="name" className="auth-label">Full name</label>
              <input id="name" type="text" className="auth-input" placeholder="Ada Lovelace"
                value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="email" className="auth-label">Email</label>
            <input id="email" type="email" className="auth-input" placeholder="you@example.com"
              value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          </div>

          {mode !== 'forgot' && (
            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="password" className="auth-label">Password</label>
                {mode === 'signin' && (
                  <button type="button" className="auth-link-sm" onClick={() => switchMode('forgot')}>
                    Forgot?
                  </button>
                )}
              </div>
              <input id="password" type="password" className="auth-input" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
            </div>
          )}

          {error && <p className="auth-error">{error}</p>}
          {notice && <p className="auth-notice">{notice}</p>}

          <button type="submit" className="btn-cta auth-submit" disabled={busy}>
            {busy && <Loader2 size={16} className="spin" />}
            {mode === 'signin' && 'Sign in'}
            {mode === 'signup' && 'Create account'}
            {mode === 'forgot' && 'Send reset link'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signin' && (
            <p>New here?{' '}
              <button className="auth-link" onClick={() => switchMode('signup')}>Create an account</button>
            </p>
          )}
          {mode === 'signup' && (
            <p>Already have an account?{' '}
              <button className="auth-link" onClick={() => switchMode('signin')}>Sign in</button>
            </p>
          )}
          {mode === 'forgot' && (
            <button className="auth-link auth-back" onClick={() => switchMode('signin')}>
              <ArrowLeft size={14} /> Back to sign in
            </button>
          )}
        </div>

        <Link to="/" className="auth-home-link">← Back to {BRAND_NAME}</Link>
      </div>
    </div>
  )
}

function friendlyError(msg = '', mode) {
  const m = msg.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Incorrect email or password'
  if (m.includes('already registered') || m.includes('already exists'))
    return 'That email is already registered — try signing in'
  if (m.includes('email not confirmed')) return 'Please confirm your email before signing in'
  return msg || (mode === 'signup' ? 'Could not create account' : 'Could not sign in')
}
