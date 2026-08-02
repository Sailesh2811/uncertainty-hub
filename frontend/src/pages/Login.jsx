import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import {
  Loader2, ArrowLeft, Mail, Lock, User, Eye, EyeOff,
  AlertCircle, CheckCircle2, FlaskConical, TerminalSquare, NotebookPen,
} from 'lucide-react'
import {
  signInWithPassword,
  signUpWithPassword,
  signInWithGoogle,
  sendPasswordReset,
  checkSession,
} from '../lib/auth.js'
import { BRAND_NAME, PRODUCT_NAME, TAGLINE } from '../lib/branding.js'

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

/* A two-qubit circuit fragment — H on q0, CNOT, measurement — drawn in the
   accent so the brand rail carries the subject matter rather than ornament. */
function CircuitMotif() {
  return (
    <svg className="auth-motif" viewBox="0 0 320 108" fill="none" aria-hidden="true">
      <line x1="8" y1="30" x2="312" y2="30" />
      <line x1="8" y1="78" x2="312" y2="78" />
      <line className="auth-motif-link" x1="152" y1="30" x2="152" y2="78" />
      <rect className="auth-motif-gate" x="62" y="12" width="36" height="36" rx="7" />
      <text className="auth-motif-label" x="80" y="36">H</text>
      <circle className="auth-motif-dot" cx="152" cy="30" r="6" />
      <circle className="auth-motif-target" cx="152" cy="78" r="13" />
      <line className="auth-motif-link" x1="152" y1="65" x2="152" y2="91" />
      <line className="auth-motif-link" x1="139" y1="78" x2="165" y2="78" />
      <rect className="auth-motif-gate" x="222" y="12" width="36" height="36" rx="7" />
      <path className="auth-motif-meter" d="M230 38a10 10 0 0 1 20 0" />
      <line className="auth-motif-meter" x1="240" y1="38" x2="248" y2="26" />
      <rect className="auth-motif-gate" x="222" y="60" width="36" height="36" rx="7" />
      <path className="auth-motif-meter" d="M230 86a10 10 0 0 1 20 0" />
      <line className="auth-motif-meter" x1="240" y1="86" x2="248" y2="74" />
    </svg>
  )
}

const PERKS = [
  { icon: FlaskConical, title: 'Interactive labs', copy: 'Run every concept in a live simulator as you read it.' },
  { icon: TerminalSquare, title: 'Qiskit compiler', copy: 'Write and execute real quantum code in the browser.' },
  { icon: NotebookPen, title: 'Research notebook', copy: 'Keep derivations, results, and notes in one place.' },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/dashboard'

  const [mode, setMode] = useState('signin') // 'signin' | 'signup' | 'forgot'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
    setShowPassword(false)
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
    signup: 'Create your account',
    forgot: 'Reset your password',
  }
  const subtitles = {
    signin: 'Pick up where you left off.',
    signup: `Save your progress, code, and notes across ${PRODUCT_NAME}.`,
    forgot: "Enter your email and we'll send you a reset link.",
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* ── Brand rail — what the account is actually for ── */}
        <aside className="auth-brand">
          <Link to="/" className="auth-brand-mark">
            <span className="auth-brand-glyph" aria-hidden="true">Q</span>
            <span>{BRAND_NAME}</span>
          </Link>

          <div className="auth-brand-body">
            <p className="auth-brand-eyebrow">{PRODUCT_NAME}</p>
            <h2 className="auth-brand-headline">{TAGLINE}</h2>
            <p className="auth-brand-copy">
              An account keeps your lessons, circuits, and experiments in sync —
              from your first qubit to fault-tolerant codes.
            </p>
          </div>

          <ul className="auth-perks">
            {PERKS.map(({ icon: Icon, title, copy }) => (
              <li key={title} className="auth-perk">
                <span className="auth-perk-icon"><Icon size={16} /></span>
                <div>
                  <p className="auth-perk-title">{title}</p>
                  <p className="auth-perk-copy">{copy}</p>
                </div>
              </li>
            ))}
          </ul>

          <CircuitMotif />
        </aside>

        {/* ── Form panel ── */}
        <main className="auth-card">
          <Link to="/" className="auth-mobile-mark">
            <span className="auth-brand-glyph" aria-hidden="true">Q</span>
            <span>{BRAND_NAME}</span>
          </Link>

          <header className="auth-head">
            <h1 className="auth-title">{titles[mode]}</h1>
            <p className="auth-subtitle">{subtitles[mode]}</p>
          </header>

          {mode !== 'forgot' && (
            <div className="auth-tabs" role="tablist" aria-label="Account access">
              <button
                type="button" role="tab" aria-selected={mode === 'signin'}
                className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                type="button" role="tab" aria-selected={mode === 'signup'}
                className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>
          )}

          {mode !== 'forgot' && (
            <>
              <button className="auth-google-btn" onClick={handleGoogle} disabled={googleBusy}>
                {googleBusy ? <Loader2 size={18} className="spin" /> : <GoogleIcon />}
                {googleBusy ? 'Redirecting…' : 'Continue with Google'}
              </button>
              <div className="auth-divider"><span>or use your email</span></div>
            </>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'signup' && (
              <div className="auth-field">
                <label htmlFor="name" className="auth-label">Full name</label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" aria-hidden="true" />
                  <input id="name" type="text" className="auth-input" placeholder="Ada Lovelace"
                    value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" />
                </div>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="email" className="auth-label">Email</label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" aria-hidden="true" />
                <input id="email" type="email" className="auth-input" placeholder="you@example.com"
                  value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="password" className="auth-label">Password</label>
                  {mode === 'signin' && (
                    <button type="button" className="auth-link-sm" onClick={() => switchMode('forgot')}>
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="auth-input-wrap">
                  <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="auth-input auth-input--password"
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="auth-input-toggle"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="auth-error" role="alert">
                <AlertCircle size={15} /> <span>{error}</span>
              </p>
            )}
            {notice && (
              <p className="auth-notice" role="status">
                <CheckCircle2 size={15} /> <span>{notice}</span>
              </p>
            )}

            <button type="submit" className="btn-cta auth-submit" disabled={busy}>
              {busy && <Loader2 size={16} className="spin" />}
              {mode === 'signin' && 'Sign in'}
              {mode === 'signup' && 'Create account'}
              {mode === 'forgot' && 'Send reset link'}
            </button>
          </form>

          <div className="auth-foot">
            {mode === 'forgot' ? (
              <button className="auth-link" onClick={() => switchMode('signin')}>
                <ArrowLeft size={14} /> Back to sign in
              </button>
            ) : (
              <Link to="/" className="auth-home-link">← Back to {BRAND_NAME}</Link>
            )}
          </div>
        </main>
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
