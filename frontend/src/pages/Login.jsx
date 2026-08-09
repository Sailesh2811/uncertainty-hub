import { useState, useEffect, useRef, useMemo, useId } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import {
  Loader2, ArrowLeft, Mail, Lock, User, Eye, EyeOff,
  AlertCircle, CheckCircle2, Check, FlaskConical, TerminalSquare, NotebookPen,
} from 'lucide-react'
import {
  signInWithPassword,
  signUpWithPassword,
  signInWithGoogle,
  sendPasswordReset,
  resendConfirmation,
  checkSession,
  onAuthChange,
  safeNext,
  AuthError,
} from '../lib/auth.js'
import {
  RULES, validatePassword, strengthScore, STRENGTH_LABELS, MAX_LENGTH,
} from '../lib/passwordPolicy.js'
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

// Deliberately permissive — the mail server is the only real validator. This
// just catches typos like a missing TLD before we spend a round-trip on them.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const TITLES = {
  signin: 'Welcome back',
  signup: 'Create your account',
  forgot: 'Reset your password',
}

/** Copy for every failure the auth layer can report, keyed by stable reason. */
function messageFor(reason, mode) {
  switch (reason) {
    case AuthError.INVALID_CREDENTIALS:
      return 'Incorrect email or password'
    case AuthError.EMAIL_NOT_CONFIRMED:
      return 'Please confirm your email before signing in'
    case AuthError.WEAK_PASSWORD:
      return 'That password does not meet the security requirements'
    case AuthError.RATE_LIMITED:
      return 'Too many attempts. Wait a minute and try again.'
    case AuthError.NETWORK:
      return 'Cannot reach the server. Check your connection and try again.'
    default:
      return mode === 'signup' ? 'Could not create account' : 'Could not sign in'
  }
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  // Post-auth destination. `?next=` carries it back across the Google redirect;
  // router state carries it for in-app navigations. Both go through safeNext so
  // a crafted link cannot bounce a freshly authenticated user off-site.
  const redirectTo = useMemo(() => {
    const fromQuery = new URLSearchParams(location.search).get('next')
    return safeNext(fromQuery || location.state?.from)
  }, [location.search, location.state])

  const [mode, setMode] = useState('signin') // 'signin' | 'signup' | 'forgot'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  // Which field the last error belongs to, so it can be marked aria-invalid.
  const [errorField, setErrorField] = useState(null)
  // Offer "resend confirmation" only after the server says it's the problem.
  const [canResend, setCanResend] = useState(false)
  // Gate the first paint: rendering the form and *then* redirecting an
  // already-signed-in user is a visible flash and a wasted interaction.
  const [checking, setChecking] = useState(true)

  const alive = useRef(true)
  useEffect(() => () => { alive.current = false }, [])

  const errorId = useId()
  const noticeId = useId()
  const rulesId = useId()

  // Resolve the existing session once, then keep listening: the OAuth callback
  // lands on this route and establishes its session asynchronously, so a
  // one-shot check can miss it.
  useEffect(() => {
    let done = false
    const go = user => {
      if (!user || done || !alive.current) return
      done = true
      navigate(redirectTo, { replace: true })
    }

    checkSession()
      .then(go)
      .catch(() => { /* offline or Supabase down — fall through to the form */ })
      // Stay on the spinner when a session was found: the redirect is already
      // in flight and flashing the form for a frame is exactly what this
      // gate exists to prevent.
      .finally(() => { if (alive.current && !done) setChecking(false) })

    const subscription = onAuthChange(go)
    return () => subscription?.unsubscribe()
  }, [navigate, redirectTo])

  const pwCheck = useMemo(
    () => validatePassword(password, { email }),
    [password, email],
  )
  const score = useMemo(() => strengthScore(password), [password])

  function fail(message, field = null) {
    setError(message)
    setErrorField(field)
    return false
  }

  function switchMode(next) {
    setMode(next)
    setError('')
    setErrorField(null)
    setNotice('')
    setCanResend(false)
    setPassword('')
    setConfirm('')
    setShowPassword(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy || googleBusy) return
    setError('')
    setErrorField(null)
    setNotice('')
    setCanResend(false)

    const mail = email.trim()
    if (!EMAIL_RE.test(mail)) return fail('Enter a valid email address', 'email')

    if (mode === 'forgot') {
      setBusy(true)
      try {
        await sendPasswordReset(mail)
      } catch (err) {
        // Only a rate limit is worth surfacing. Every other outcome reports
        // success so the response cannot confirm whether an account exists.
        if (err.reason === AuthError.RATE_LIMITED || err.reason === AuthError.NETWORK) {
          if (alive.current) { setBusy(false); fail(messageFor(err.reason, mode)) }
          return
        }
      }
      if (alive.current) {
        setBusy(false)
        setNotice("If an account exists for that address, a reset link is on its way.")
      }
      return
    }

    if (mode === 'signup') {
      if (!fullName.trim()) return fail('Please enter your name', 'name')
      if (!pwCheck.ok) return fail(pwCheck.error, 'password')
      if (password !== confirm) return fail('Passwords do not match', 'confirm')
    } else if (!password) {
      return fail('Enter your password', 'password')
    }

    setBusy(true)
    try {
      if (mode === 'signup') {
        const { user } = await signUpWithPassword({ email: mail, password, fullName })
        if (!alive.current) return
        if (user) {
          navigate(redirectTo, { replace: true })
          return
        }
        // Same message whether the address was new or already registered.
        setPassword('')
        setConfirm('')
        setMode('signin')
        setNotice(`Check ${mail} for a confirmation link, then sign in.`)
        setCanResend(true)
      } else {
        await signInWithPassword({ email: mail, password })
        if (!alive.current) return
        navigate(redirectTo, { replace: true })
        return
      }
    } catch (err) {
      if (!alive.current) return
      fail(messageFor(err.reason, mode), err.reason === AuthError.INVALID_CREDENTIALS ? 'password' : null)
      if (err.reason === AuthError.EMAIL_NOT_CONFIRMED) setCanResend(true)
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  async function handleResend() {
    const mail = email.trim()
    if (!EMAIL_RE.test(mail)) return fail('Enter your email address first', 'email')
    setBusy(true)
    setError('')
    try {
      await resendConfirmation(mail)
      if (alive.current) setNotice(`Confirmation email re-sent to ${mail}.`)
    } catch (err) {
      if (alive.current) fail(messageFor(err.reason, mode))
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  async function handleGoogle() {
    if (busy || googleBusy) return
    setGoogleBusy(true)
    setError('')
    setErrorField(null)
    try {
      await signInWithGoogle(redirectTo) // redirects away on success
    } catch (err) {
      if (alive.current) {
        fail(messageFor(err.reason, mode))
        setGoogleBusy(false)
      }
    }
  }

  const subtitles = {
    signin: 'Pick up where you left off.',
    signup: `Save your progress, code, and notes across ${PRODUCT_NAME}.`,
    forgot: "Enter your email and we'll send you a reset link.",
  }

  // Any in-flight request freezes the whole form, not just the button that
  // started it — otherwise a user can fire a Google redirect mid-signup.
  const locked = busy || googleBusy
  const describedBy = [error && errorId, notice && noticeId].filter(Boolean).join(' ') || undefined

  if (checking) {
    return (
      <div className="auth-page">
        <div className="auth-shell auth-shell--solo">
          <main className="auth-card auth-card--checking" aria-busy="true">
            <Loader2 size={22} className="spin" aria-hidden="true" />
            <p className="auth-subtitle">Checking your session…</p>
          </main>
        </div>
      </div>
    )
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
            <h1 className="auth-title">{TITLES[mode]}</h1>
            <p className="auth-subtitle">{subtitles[mode]}</p>
          </header>

          {mode !== 'forgot' && (
            <div className="auth-tabs" role="tablist" aria-label="Account access">
              {['signin', 'signup'].map(m => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  id={`auth-tab-${m}`}
                  aria-selected={mode === m}
                  aria-controls="auth-panel"
                  tabIndex={mode === m ? 0 : -1}
                  className={`auth-tab ${mode === m ? 'is-active' : ''}`}
                  onClick={() => switchMode(m)}
                  onKeyDown={e => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                      e.preventDefault()
                      const other = m === 'signin' ? 'signup' : 'signin'
                      switchMode(other)
                      document.getElementById(`auth-tab-${other}`)?.focus()
                    }
                  }}
                >
                  {m === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>
          )}

          <div
            id="auth-panel"
            role={mode === 'forgot' ? undefined : 'tabpanel'}
            aria-labelledby={mode === 'forgot' ? undefined : `auth-tab-${mode}`}
          >
            {mode !== 'forgot' && (
              <>
                <button
                  type="button"
                  className="auth-google-btn"
                  onClick={handleGoogle}
                  disabled={locked}
                  aria-busy={googleBusy}
                >
                  {googleBusy ? <Loader2 size={18} className="spin" /> : <GoogleIcon />}
                  {googleBusy ? 'Redirecting…' : 'Continue with Google'}
                </button>
                <div className="auth-divider"><span>or use your email</span></div>
              </>
            )}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <fieldset className="auth-fieldset" disabled={locked}>
                {mode === 'signup' && (
                  <div className="auth-field">
                    <label htmlFor="name" className="auth-label">Full name</label>
                    <div className="auth-input-wrap">
                      <User size={16} className="auth-input-icon" aria-hidden="true" />
                      <input
                        id="name" type="text" className="auth-input" placeholder="Ada Lovelace"
                        value={fullName} onChange={e => setFullName(e.target.value)}
                        autoComplete="name" maxLength={80}
                        aria-invalid={errorField === 'name' || undefined}
                        aria-describedby={errorField === 'name' ? errorId : undefined}
                      />
                    </div>
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="email" className="auth-label">Email</label>
                  <div className="auth-input-wrap">
                    <Mail size={16} className="auth-input-icon" aria-hidden="true" />
                    <input
                      id="email" type="email" className="auth-input" placeholder="you@example.com"
                      value={email} onChange={e => setEmail(e.target.value)}
                      autoComplete="email" inputMode="email" maxLength={254}
                      autoFocus={mode !== 'signup'}
                      aria-invalid={errorField === 'email' || undefined}
                      aria-describedby={errorField === 'email' ? errorId : undefined}
                    />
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
                        placeholder={mode === 'signup' ? 'Choose a strong password' : 'Enter your password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        maxLength={MAX_LENGTH}
                        aria-invalid={errorField === 'password' || undefined}
                        aria-describedby={
                          mode === 'signup' ? rulesId
                            : errorField === 'password' ? errorId : undefined
                        }
                      />
                      <button
                        type="button"
                        className="auth-input-toggle"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    {mode === 'signup' && (
                      <div className="auth-pw-help" id={rulesId}>
                        <div className="auth-pw-meter" aria-hidden="true">
                          {[1, 2, 3, 4].map(i => (
                            <span key={i} className={`auth-pw-bar${score >= i ? ` is-on s${score}` : ''}`} />
                          ))}
                        </div>
                        <p className="auth-pw-score" aria-live="polite">
                          {password ? `Strength: ${STRENGTH_LABELS[score] || 'Weak'}` : 'Use at least 10 characters.'}
                        </p>
                        <ul className="auth-pw-rules">
                          {RULES.map(rule => (
                            <li
                              key={rule.id}
                              className={`auth-pw-rule${pwCheck.met.has(rule.id) ? ' is-met' : ''}`}
                            >
                              <Check size={12} aria-hidden="true" />
                              <span>{rule.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'signup' && (
                  <div className="auth-field">
                    <label htmlFor="confirm" className="auth-label">Confirm password</label>
                    <div className="auth-input-wrap">
                      <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                      <input
                        id="confirm"
                        type={showPassword ? 'text' : 'password'}
                        className="auth-input"
                        placeholder="Re-enter your password"
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        autoComplete="new-password"
                        maxLength={MAX_LENGTH}
                        aria-invalid={errorField === 'confirm' || undefined}
                        aria-describedby={errorField === 'confirm' ? errorId : undefined}
                      />
                    </div>
                  </div>
                )}
              </fieldset>

              {error && (
                <p className="auth-error" role="alert" id={errorId}>
                  <AlertCircle size={15} /> <span>{error}</span>
                </p>
              )}
              {notice && (
                <p className="auth-notice" role="status" id={noticeId}>
                  <CheckCircle2 size={15} /> <span>{notice}</span>
                </p>
              )}
              {canResend && (
                <button type="button" className="auth-link-sm auth-resend" onClick={handleResend} disabled={locked}>
                  Didn't get it? Resend confirmation email
                </button>
              )}

              <button
                type="submit"
                className="btn-cta auth-submit"
                disabled={locked}
                aria-busy={busy}
                aria-describedby={describedBy}
              >
                {busy && <Loader2 size={16} className="spin" />}
                {mode === 'signin' && 'Sign in'}
                {mode === 'signup' && 'Create account'}
                {mode === 'forgot' && 'Send reset link'}
              </button>
            </form>
          </div>

          <div className="auth-foot">
            {mode === 'forgot' ? (
              <button type="button" className="auth-link" onClick={() => switchMode('signin')}>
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
