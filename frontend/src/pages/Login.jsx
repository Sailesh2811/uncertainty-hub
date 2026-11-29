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
  isAuthConfigured,
} from '../lib/auth.js'
import { callbackError, hasPendingGrant, withoutCallbackParams } from '../lib/authCallback.js'
import {
  RULES, validatePassword, strengthScore, STRENGTH_LABELS, MAX_LENGTH,
} from '../lib/passwordPolicy.js'
import { BRAND_NAME, PRODUCT_NAME, TAGLINE } from '../lib/branding.js'
import './auth.css'
import QubitLoader from '../components/ui/QubitLoader'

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

// How long to hold the session spinner while the Supabase client exchanges a
// credential from the URL. Generous, because it is a network round-trip the
// user cannot influence — but finite, because a verifier that no longer
// matches (the link was opened in a different browser) never resolves at all.
const GRANT_WAIT_MS = 8000

// Matches Supabase's default one-email-per-minute throttle, so the button
// comes back at roughly the moment another send would actually be accepted.
const RESEND_COOLDOWN_S = 60

const TITLES = {
  signin: 'Welcome back',
  signup: 'Create your account',
  forgot: 'Reset your password',
}

/** Copy for every failure the auth layer can report, keyed by stable reason. */
function messageFor(reason, mode) {
  switch (reason) {
    case AuthError.INVALID_CREDENTIALS:
      return 'That email and password do not match an account. Check both, or reset your password.'
    case AuthError.EMAIL_NOT_CONFIRMED:
      return 'Confirm your email before signing in. The link is in the message we sent you.'
    case AuthError.WEAK_PASSWORD:
      return 'That password was refused as too easy to guess. Choose a longer or less common one.'
    case AuthError.RATE_LIMITED:
      return 'Too many attempts. Wait a minute and try again.'
    case AuthError.NETWORK:
      return 'Cannot reach the server. Check your connection and try again.'
    case AuthError.TIMEOUT:
      return 'The server took too long to respond. Check your connection and try again.'
    case AuthError.OAUTH_CANCELLED:
      return 'Google sign-in was cancelled. Try again, or use your email and password.'
    case AuthError.OAUTH_FAILED:
      return 'Google sign-in could not be completed. Try again, or use your email and password.'
    case AuthError.CONFIG:
      return 'Sign-in is not set up in this build, so accounts cannot be used here.'
    default:
      return mode === 'signup'
        ? 'We could not create your account. Try again in a moment.'
        : 'We could not sign you in. Try again in a moment.'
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

  // A refused consent screen or a misconfigured provider comes back here as
  // `?error=…`. Reading it is the difference between an explanation and a
  // Google button that appears to do nothing at all.
  const callbackFailure = useMemo(
    () => callbackError(location.search, location.hash),
    [location.search, location.hash],
  )
  // A credential still being exchanged means a session is moments away.
  const pendingGrant = useMemo(
    () => hasPendingGrant(location.search, location.hash),
    [location.search, location.hash],
  )

  const [mode, setMode] = useState('signin') // 'signin' | 'signup' | 'forgot'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(() => {
    if (callbackFailure) return messageFor(callbackFailure.reason)
    // Say it up front rather than after a submit that cannot succeed.
    if (!isAuthConfigured) return messageFor(AuthError.CONFIG)
    // Layout.jsx signs a suspended account out and sends it here with this
    // flag. Without the message the sign-out looks like a session that expired
    // on its own, and the user's next move is to sign back in and be ejected
    // again. The reason is deliberately not carried in the URL: it is written
    // by one administrator for another, and it is not addressed to the reader.
    if (new URLSearchParams(location.search).get('suspended') === '1') {
      return 'This account has been suspended. Contact support if you think that is a mistake.'
    }
    return ''
  })
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  // Which field the last error belongs to, so it can be marked aria-invalid.
  const [errorField, setErrorField] = useState(null)
  // Offer "resend confirmation" only after the server says it's the problem.
  const [canResend, setCanResend] = useState(false)
  // Seconds left before the confirmation email can be re-sent. Supabase rate
  // limits this server-side; without a visible cooldown the user meets that
  // limit as an error instead of a disabled button.
  const [resendIn, setResendIn] = useState(0)
  // Set when a mode change orphans the focus ring; cleared once acted on.
  const [focusEmail, setFocusEmail] = useState(false)
  // Gate the first paint: rendering the form and *then* redirecting an
  // already-signed-in user is a visible flash and a wasted interaction. A
  // callback that already failed has nothing to wait for, so it skips the gate.
  const [checking, setChecking] = useState(!callbackFailure)

  const alive = useRef(true)
  useEffect(() => {
    // Re-arm on every mount. StrictMode runs an extra mount/unmount cycle
    // in development, so a ref that is only ever cleared stays false for
    // the real mount — silently swallowing every guarded state update.
    alive.current = true
    return () => { alive.current = false }
  }, [])

  const errorId = useId()
  const noticeId = useId()
  const rulesId = useId()
  const mismatchId = useId()
  const emailRef = useRef(null)

  // Move focus after the new fields have mounted.
  useEffect(() => {
    if (!focusEmail) return
    emailRef.current?.focus()
    setFocusEmail(false)
  }, [focusEmail])

  // Put the caret in the field an error names, so the fix is one keystroke
  // away and a screen reader lands on the field the alert describes. The
  // field ids are the errorField names. Runs after the render that re-enables
  // the fieldset, which a focus() inside fail() would have hit disabled.
  useEffect(() => {
    if (errorField && !busy) document.getElementById(errorField)?.focus()
  }, [errorField, busy])

  // Tick the resend cooldown down to zero.
  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  // Resolve the existing session once, then keep listening: the OAuth callback
  // lands on this route and establishes its session asynchronously, so a
  // one-shot check can miss it.
  useEffect(() => {
    let done = false
    let waitTimer
    const go = user => {
      if (!user || done || !alive.current) return
      done = true
      navigate(redirectTo, { replace: true })
    }
    // Stop the spinner and show the form. Never called once `go` has fired:
    // the redirect is in flight and flashing the form for a frame is exactly
    // what this gate exists to prevent.
    const showForm = message => {
      if (!alive.current || done) return
      setChecking(false)
      if (message) setError(message)
    }

    checkSession()
      .then(user => {
        if (user) return go(user)
        // No session yet. When the URL still carries a credential, the client
        // is mid-exchange and onAuthChange is about to fire — painting the
        // form here is the flash on the one path where it matters most. Wait,
        // but not forever: a PKCE verifier lives in the localStorage of the
        // browser that started the flow, so a link opened on another device
        // can never complete, and silence is the only symptom.
        if (!pendingGrant) return showForm()
        waitTimer = setTimeout(
          () => showForm(
            'We could not finish signing you in. If you opened the link on a ' +
            'different device or browser, start again here.',
          ),
          GRANT_WAIT_MS,
        )
      })
      // Offline, Supabase down, or past the deadline in checkSession. Say so
      // rather than presenting a form whose submit will fail the same way.
      .catch(err => showForm(
        err?.reason === AuthError.TIMEOUT || err?.reason === AuthError.NETWORK
          ? messageFor(err.reason)
          : '',
      ))

    const subscription = onAuthChange(go)
    return () => {
      clearTimeout(waitTimer)
      subscription?.unsubscribe()
    }
  }, [navigate, redirectTo, pendingGrant])

  // Strip the callback params once read: the message is in component state
  // now, and leaving `?error=` in the URL means a reload re-reports a failure
  // the user has already dealt with. Keeps `next` so the destination survives.
  useEffect(() => {
    if (!callbackFailure) return
    console.warn('[auth] OAuth callback failed:', callbackFailure.code, callbackFailure.description)
    const { search, hash } = withoutCallbackParams(location.search, location.hash)
    navigate({ pathname: location.pathname, search, hash }, { replace: true })
  }, [callbackFailure, navigate, location.pathname, location.search, location.hash])

  const pwCheck = useMemo(
    () => validatePassword(password, { email }),
    [password, email],
  )
  const score = useMemo(() => strengthScore(password, { email }), [password, email])
  // Live, so the mismatch is caught while the second field is in focus rather
  // than after a submit. Silent until there is something to compare.
  const mismatch = mode === 'signup' && confirm.length > 0 && confirm !== password

  function fail(message, field = null) {
    setError(message)
    setErrorField(field)
    return false
  }

  function switchMode(next) {
    if (next === mode) return
    setMode(next)
    setError('')
    setErrorField(null)
    setNotice('')
    setCanResend(false)
    // Keep the password when moving between sign in and create account: the
    // tablist is reachable with arrow keys, so discarding it turns a stray
    // keypress into retyping. The reset flow never shows the field, so
    // leaving a password in state across it serves nothing.
    if (next === 'forgot' || mode === 'forgot') setPassword('')
    setConfirm('')
    setShowPassword(false)
    // Entering or leaving the reset flow destroys the control that had focus
    // (the "Forgot password?" button, then the back link), dropping the focus
    // ring onto <body>. Tab switches are left alone — the tablist's own
    // arrow-key handler owns focus there.
    if (next === 'forgot' || mode === 'forgot') setFocusEmail(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy || googleBusy) return
    setError('')
    setErrorField(null)
    setNotice('')
    setCanResend(false)

    const mail = email.trim()
    if (!EMAIL_RE.test(mail)) return fail('Enter an email address in the form name@example.com.', 'email')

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
      if (!fullName.trim()) return fail('Enter your name. It is printed on your certificates.', 'name')
      if (!pwCheck.ok) return fail(pwCheck.error, 'password')
      if (password !== confirm) return fail('The two passwords do not match. Type the same password in both fields.', 'confirm')
    } else if (!password) {
      return fail('Enter your password.', 'password')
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
        // Same message whether the address was new or already registered —
        // and phrased so it stays true either way, including when email
        // confirmation is switched off and the existing owner gets no mail.
        setPassword('')
        setConfirm('')
        setMode('signin')
        setNotice(
          `If ${mail} is new, a confirmation link is on its way, open it, then sign in. ` +
          'If you already have an account, sign in below.',
        )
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
    if (resendIn > 0) return
    const mail = email.trim()
    if (!EMAIL_RE.test(mail)) return fail('Enter your email address first, then resend.', 'email')
    setBusy(true)
    setError('')
    setErrorField(null)
    try {
      await resendConfirmation(mail)
      if (alive.current) {
        setNotice(`Confirmation email re-sent to ${mail}.`)
        setResendIn(RESEND_COOLDOWN_S)
      }
    } catch (err) {
      if (alive.current) {
        fail(messageFor(err.reason, mode))
        // Already throttled upstream: hold the button for the same interval
        // rather than inviting another attempt that will fail identically.
        if (err.reason === AuthError.RATE_LIMITED) setResendIn(RESEND_COOLDOWN_S)
      }
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  async function handleGoogle() {
    if (busy || googleBusy) return
    setGoogleBusy(true)
    setError('')
    setErrorField(null)
    // signInWithOAuth resolves and *then* the browser leaves the page. If the
    // navigation never happens — an extension blocked it, the tab was frozen —
    // nothing else would ever re-enable the form.
    const unstick = setTimeout(() => {
      if (alive.current) {
        setGoogleBusy(false)
        fail(messageFor(AuthError.OAUTH_FAILED, mode))
      }
    }, GRANT_WAIT_MS)
    try {
      await signInWithGoogle(redirectTo) // redirects away on success
    } catch (err) {
      clearTimeout(unstick)
      if (alive.current) {
        fail(messageFor(err.reason, mode))
        setGoogleBusy(false)
      }
    }
  }

  // Sent here by the sign-in wall (RequireAuth adds ?next= or router state):
  // say why, and that the page asked for is where they will land.
  const cameForPage = Boolean(new URLSearchParams(location.search).get('next') || location.state?.from)
  const subtitles = {
    signin: cameForPage
      ? 'That page needs an account. Sign in and we will take you straight back to it.'
      : 'Pick up where you left off.',
    signup: `Save your progress, code, and notes across ${PRODUCT_NAME}.`,
    forgot: "Enter your email and we'll send you a reset link.",
  }

  // Any in-flight request freezes the whole form, not just the button that
  // started it — otherwise a user can fire a Google redirect mid-signup. A
  // build with no credentials stays frozen throughout: there is nothing any
  // of these controls could do.
  const locked = busy || googleBusy || !isAuthConfigured
  const describedBy = [error && errorId, notice && noticeId].filter(Boolean).join(' ') || undefined

  if (checking) {
    return (
      <div className="auth-page">
        <div className="auth-shell auth-shell--solo">
          <main className="auth-card auth-card--checking" aria-busy="true">
            <h1 className="sr-only">Sign in</h1>
            <QubitLoader size="lg" />
            <p className="auth-subtitle" role="status">Checking your session…</p>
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

          {/* Not a heading: the rail sits before <main> in the reading order,
              and an h2 here came ahead of the page's only h1. */}
          <div className="auth-brand-body">
            <p className="auth-brand-headline">{TAGLINE}</p>
            <p className="auth-brand-copy">
              An account keeps your lessons, circuits and experiments in sync,
              from your first qubit to fault-tolerant codes.
            </p>
          </div>

          <ul className="auth-perks">
            {PERKS.map(({ icon: Icon, title, copy }) => (
              <li key={title} className="auth-perk">
                <Icon size={18} className="auth-perk-icon" aria-hidden="true" />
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
                  {googleBusy ? <Loader2 size={18} className="spin" aria-hidden="true" /> : <GoogleIcon />}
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
                      ref={emailRef}
                      id="email" type="email" className="auth-input" placeholder="you@example.com"
                      value={email} onChange={e => setEmail(e.target.value)}
                      // "username" on sign in is what password managers pair
                      // with current-password to fill the saved login.
                      autoComplete={mode === 'signin' ? 'username' : 'email'}
                      inputMode="email" maxLength={254} spellCheck={false}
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
                        aria-describedby={[
                          errorField === 'password' && errorId,
                          mode === 'signup' && rulesId,
                        ].filter(Boolean).join(' ') || undefined}
                      />
                      {/* A toggle button keeps one name and reports its state
                          through aria-pressed; changing the name as well made
                          a screen reader say "Hide password, pressed". */}
                      <button
                        type="button"
                        className="auth-input-toggle"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={mode === 'signup' ? 'Show passwords' : 'Show password'}
                        aria-pressed={showPassword}
                        aria-controls={mode === 'signup' ? 'password confirm' : 'password'}
                      >
                        {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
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
                              <span className="sr-only">
                                {pwCheck.met.has(rule.id) ? ' (met)' : ' (not met yet)'}
                              </span>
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
                        aria-invalid={mismatch || errorField === 'confirm' || undefined}
                        aria-describedby={
                          mismatch ? mismatchId
                            : errorField === 'confirm' ? errorId : undefined
                        }
                      />
                    </div>
                    {mismatch && (
                      <p className="auth-field-hint" id={mismatchId} aria-live="polite">
                        Passwords do not match yet.
                      </p>
                    )}
                  </div>
                )}
              </fieldset>

              {error && (
                <p className="auth-error" role="alert" id={errorId}>
                  <AlertCircle size={15} aria-hidden="true" /> <span>{error}</span>
                </p>
              )}
              {notice && (
                <p className="auth-notice" role="status" id={noticeId}>
                  <CheckCircle2 size={15} aria-hidden="true" /> <span>{notice}</span>
                </p>
              )}
              {canResend && (
                <button
                  type="button"
                  className="auth-link-sm auth-resend"
                  onClick={handleResend}
                  disabled={locked || resendIn > 0}
                >
                  {resendIn > 0
                    ? `Resend confirmation email in ${resendIn}s`
                    : "Didn't get it? Resend confirmation email"}
                </button>
              )}

              <button
                type="submit"
                className="btn-cta auth-submit"
                disabled={locked}
                aria-busy={busy}
                aria-describedby={describedBy}
              >
                {busy && <Loader2 size={16} className="spin" aria-hidden="true" />}
                {mode === 'signin' && 'Sign in'}
                {mode === 'signup' && 'Create account'}
                {mode === 'forgot' && 'Send reset link'}
              </button>
            </form>
          </div>

          <div className="auth-foot">
            {mode === 'forgot' ? (
              <button type="button" className="auth-link" onClick={() => switchMode('signin')}>
                <ArrowLeft size={14} aria-hidden="true" /> Back to sign in
              </button>
            ) : (
              <Link to="/" className="redirect-link redirect-link--back">
                <ArrowLeft size={14} aria-hidden="true" /> Back to {BRAND_NAME}
              </Link>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
