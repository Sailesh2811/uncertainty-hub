import { useState, useEffect, useRef, useId, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, CheckCircle2, Check, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { getSupabase, updatePassword, signOut, AuthError } from '../lib/auth.js'
import {
  RULES, validatePassword, strengthScore, STRENGTH_LABELS, MAX_LENGTH,
} from '../lib/passwordPolicy.js'
import { BRAND_NAME } from '../lib/branding.js'
import './auth.css'

export default function ResetPassword() {
  // 'checking' → still parsing the link; 'ready' → recovery session confirmed;
  // 'invalid' → no recovery grant, so the form must not be offered.
  const [phase, setPhase] = useState('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  // Which field the error is about ('new-pass' | 'confirm-pass'), so only that
  // one is marked invalid and receives focus. Null for a server refusal.
  const [errorField, setErrorField] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const alive = useRef(true)
  useEffect(() => {
    // Re-arm on every mount. StrictMode runs an extra mount/unmount cycle
    // in development, so a ref that is only ever cleared stays false for
    // the real mount — silently swallowing every guarded state update.
    alive.current = true
    return () => { alive.current = false }
  }, [])

  const errorId = useId()
  const rulesId = useId()

  /*
   * Only a PASSWORD_RECOVERY grant may open this form. An ordinary signed-in
   * session must not: accepting one lets anyone who walks up to an unlocked
   * browser change the password without re-authenticating, and it silently
   * turns a bookmarked /reset-password into a change-password page.
   *
   * Supabase parses the recovery code out of the URL and emits
   * PASSWORD_RECOVERY. If the URL carries no grant, `getSession()` resolving
   * to an existing session is not evidence of one, so we fall to 'invalid'.
   */
  useEffect(() => {
    const url = new URL(window.location.href)
    const hasGrant =
      url.searchParams.has('code') ||           // PKCE recovery link
      url.searchParams.has('token_hash') ||     // verify-OTP style link
      /(?:access_token|type=recovery)/.test(url.hash) // legacy implicit link

    // The client is built on demand, so subscribing is a promise. Nothing is
    // missed by it: supabase-js replays the recovery event to a listener that
    // attaches after the exchange, and the getSession() confirmation below
    // covers the case where it does not.
    let subscription = null
    let cancelled = false
    const ready = getSupabase().then(sb => {
      if (cancelled) return null
      const { data } = sb.auth.onAuthStateChange(event => {
        if (event === 'PASSWORD_RECOVERY' && alive.current) setPhase('ready')
      })
      subscription = data.subscription
      return sb
    })

    if (!hasGrant) {
      setPhase('invalid')
      return () => { cancelled = true; subscription?.unsubscribe() }
    }

    // The event can fire before this effect subscribes, so confirm directly
    // too — but only because we already know the URL carried a grant.
    ready
      .then(sb => sb?.auth.getSession())
      .then(res => {
        if (!alive.current || !res) return
        const session = res.data.session
        setPhase(prev => (prev === 'ready' ? prev : session ? 'ready' : 'invalid'))
      })
      .catch(() => { if (alive.current) setPhase('invalid') })

    return () => { cancelled = true; subscription?.unsubscribe() }
  }, [])

  // There used to be a 2.2 second redirect to /login after success. A timed
  // move is too fast to read for some readers (WCAG 2.2.1), so the success
  // state now carries the sign-in link and the reader leaves when ready.

  // Focus the field an error names, once the fieldset is enabled again.
  useEffect(() => {
    if (errorField && !busy) document.getElementById(errorField)?.focus()
  }, [errorField, busy])

  const pwCheck = useMemo(() => validatePassword(password), [password])
  const score = useMemo(() => strengthScore(password), [password])

  function fail(message, field = null) {
    setError(message)
    setErrorField(field)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy) return
    setError('')
    setErrorField(null)
    if (!pwCheck.ok) return fail(pwCheck.error, 'new-pass')
    if (password !== confirm) {
      return fail('The two passwords do not match. Type the same password in both fields.', 'confirm-pass')
    }

    setBusy(true)
    try {
      await updatePassword(password)
      if (!alive.current) return
      // Revoke every other session: if the reset was prompted by a suspected
      // compromise, leaving the attacker's refresh token alive defeats it.
      await signOut('global')
      if (alive.current) setDone(true)
    } catch (err) {
      if (!alive.current) return
      if (err.reason === AuthError.SAME_PASSWORD) {
        fail('That is your current password. Choose one you have not used before.', 'new-pass')
      } else if (err.reason === AuthError.WEAK_PASSWORD) {
        fail('That password was refused as too easy to guess. Choose a longer or less common one.', 'new-pass')
      } else if (err.reason === AuthError.RATE_LIMITED) {
        fail('Too many attempts. Wait a minute and try again.')
      } else if (err.reason === AuthError.NETWORK || err.reason === AuthError.TIMEOUT) {
        fail('Cannot reach the server. Check your connection and try again.')
      } else {
        fail('We could not update your password. Request a fresh reset link and try again.')
      }
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-shell auth-shell--solo">
        <main className="auth-card">
          <Link to="/" className="auth-mobile-mark auth-mobile-mark--always">
            <span className="auth-brand-glyph" aria-hidden="true">Q</span>
            <span>{BRAND_NAME}</span>
          </Link>

          <header className="auth-head">
            <h1 className="auth-title">Set a new password</h1>
            <p className="auth-subtitle">Choose a new password for your account.</p>
          </header>

          {done ? (
            <div className="auth-success" role="status">
              <CheckCircle2 size={40} aria-hidden="true" />
              <p>
                Password updated. For safety you have been signed out on every device.
                Sign in with your new password.
              </p>
              <Link to="/login" className="btn-primary btn-lg auth-submit">Sign in</Link>
            </div>
          ) : phase === 'checking' ? (
            <div className="auth-card--checking" aria-busy="true">
              <Loader2 size={22} className="spin" aria-hidden="true" />
              <p className="auth-subtitle" role="status">Verifying your reset link…</p>
            </div>
          ) : phase === 'invalid' ? (
            <div className="auth-invalid" role="alert">
              <p className="auth-error">
                <AlertCircle size={15} aria-hidden="true" />
                <span>
                  This reset link is invalid or has expired, or it was opened in a different
                  browser from the one that asked for it.
                </span>
              </p>
              <p className="auth-subtitle">
                Open the most recent link from your email, or ask for a new one from the
                sign-in page: choose Forgot password.
              </p>
              <Link to="/login" className="btn-primary btn-lg auth-submit">Go to sign in</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <fieldset className="auth-fieldset" disabled={busy}>
                <div className="auth-field">
                  <label htmlFor="new-pass" className="auth-label">New password</label>
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                    <input
                      id="new-pass" type={showPassword ? 'text' : 'password'}
                      className="auth-input auth-input--password"
                      placeholder="Choose a strong password"
                      value={password} onChange={e => setPassword(e.target.value)}
                      autoComplete="new-password" maxLength={MAX_LENGTH} autoFocus
                      aria-invalid={errorField === 'new-pass' || undefined}
                      aria-describedby={[errorField === 'new-pass' && errorId, rulesId].filter(Boolean).join(' ')}
                    />
                    <button
                      type="button"
                      className="auth-input-toggle"
                      onClick={() => setShowPassword(v => !v)}
                      aria-label="Show passwords"
                      aria-pressed={showPassword}
                      aria-controls="new-pass confirm-pass"
                    >
                      {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                    </button>
                  </div>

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
                        <li key={rule.id} className={`auth-pw-rule${pwCheck.met.has(rule.id) ? ' is-met' : ''}`}>
                          <Check size={12} aria-hidden="true" />
                          <span>{rule.label}</span>
                          <span className="sr-only">
                            {pwCheck.met.has(rule.id) ? ' (met)' : ' (not met yet)'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="confirm-pass" className="auth-label">Confirm password</label>
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                    <input
                      id="confirm-pass" type={showPassword ? 'text' : 'password'} className="auth-input"
                      placeholder="Re-enter your password"
                      value={confirm} onChange={e => setConfirm(e.target.value)}
                      autoComplete="new-password" maxLength={MAX_LENGTH}
                      aria-invalid={errorField === 'confirm-pass' || undefined}
                      aria-describedby={errorField === 'confirm-pass' ? errorId : undefined}
                    />
                  </div>
                </div>
              </fieldset>

              {error && (
                <p className="auth-error" role="alert" id={errorId}>
                  <AlertCircle size={15} aria-hidden="true" /> <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                className="btn-cta auth-submit"
                disabled={busy}
                aria-busy={busy}
                aria-describedby={error && !errorField ? errorId : undefined}
              >
                {busy && <Loader2 size={16} className="spin" aria-hidden="true" />} Update password
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  )
}
