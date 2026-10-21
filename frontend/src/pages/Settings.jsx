import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, Check, Eye, EyeOff } from 'lucide-react'
import { getProfile, updateProfile, updatePassword, AuthError } from '../lib/auth.js'
import { useAuthUser } from '../lib/authContext.js'
import { validatePassword, MAX_LENGTH, RULES } from '../lib/passwordPolicy.js'
import { readStoredMode, setMode, subscribeMode } from '../lib/themeMode.js'
import { getEntitlements } from '../lib/entitlements.js'
import { friendlyError } from '../lib/apiError.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import './auth.css'
import './Settings.css'

/**
 * /settings: name, profile, password, appearance, plan.
 *
 * The profile form is not drawn until the stored profile has loaded. It used
 * to open on a failed read with an empty bio and avatar, and Save then wrote
 * those blanks over what was stored: the one way this page could lose work.
 */

const BIO_MAX = 300

// Only a same-site path may be a return target, never another origin.
function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : null
}

/** A confirmation in a region that is always present, so it is announced. */
function Saved({ msg }) {
  return (
    <span className="settings-saved" role="status">
      {msg && <><Check size={14} aria-hidden="true" /> {msg}</>}
    </span>
  )
}

/** Clears a message after a moment, and stops doing so on unmount. */
function useFlash() {
  const [msg, setMsg] = useState('')
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const flash = useCallback((text) => {
    clearTimeout(timer.current)
    setMsg(text)
    timer.current = setTimeout(() => setMsg(''), 4000)
  }, [])
  return [msg, flash, setMsg]
}

export default function Settings() {
  // Session already verified by RequireAuth on the route.
  const user = useAuthUser()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))

  // profile: 'loading' | 'ready' | 'error'
  const [profileState, setProfileState] = useState('loading')
  const [profileLoadErr, setProfileLoadErr] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [nameErr, setNameErr] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileErr, setProfileErr] = useState('')
  const [profileMsg, flashProfile, setProfileMsg] = useFlash()

  // password form
  const [pass, setPass] = useState('')
  const [passConfirm, setPassConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [passFieldErr, setPassFieldErr] = useState('')
  const [confirmErr, setConfirmErr] = useState('')
  const [passBusy, setPassBusy] = useState(false)
  const [passErr, setPassErr] = useState('')
  const [passMsg, flashPass, setPassMsg] = useFlash()

  // appearance: 'system' | 'light' | 'dark'
  const [appearance, setAppearance] = useState(() => readStoredMode() || 'system')
  useEffect(() => subscribeMode(() => setAppearance(readStoredMode() || 'system')), [])

  // plan
  const [plan, setPlan] = useState(null)
  const [planErr, setPlanErr] = useState(false)
  const [planAttempt, setPlanAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    getProfile()
      .then(prof => {
        if (!alive) return
        setFullName(prof?.full_name || user.name || '')
        setBio(prof?.bio || '')
        setAvatarUrl(prof?.avatar_url || '')
        setProfileState('ready')
      })
      .catch(err => {
        if (!alive) return
        setProfileLoadErr(friendlyError(err, 'Your profile did not load, so it cannot be edited yet. Nothing has changed.'))
        setProfileState('error')
      })
    return () => { alive = false }
  }, [user, attempt])

  useEffect(() => {
    let alive = true
    getEntitlements()
      .then(e => { if (alive) { setPlan(e); setPlanErr(false) } })
      .catch(() => { if (alive) setPlanErr(true) })
    return () => { alive = false }
  }, [planAttempt])

  const retryProfile = useCallback(() => { setProfileState('loading'); setAttempt(n => n + 1) }, [])
  const retryPlan = useCallback(() => { setPlanErr(false); setPlan(null); setPlanAttempt(n => n + 1) }, [])

  async function saveProfile(e) {
    e.preventDefault()
    setProfileErr(''); setProfileMsg('')
    if (!fullName.trim()) {
      setNameErr('Enter your name. It is what your certificates print.')
      return
    }
    setNameErr('')
    setProfileBusy(true)
    try {
      await updateProfile({
        full_name: fullName.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl.trim() || null,
      })
      if (next) {
        navigate(next)
        return
      }
      flashProfile('Profile saved.')
    } catch (err) {
      setProfileErr(friendlyError(err, 'Your profile was not saved. Try again.'))
    } finally {
      setProfileBusy(false)
    }
  }

  async function savePassword(e) {
    e.preventDefault()
    setPassErr(''); setPassMsg(''); setPassFieldErr(''); setConfirmErr('')
    // Same policy object as signup and reset, so the three cannot drift.
    const check = validatePassword(pass, { email: user?.email })
    if (!check.ok) { setPassFieldErr(`${check.error}.`); return }
    if (pass !== passConfirm) { setConfirmErr('The two passwords do not match.'); return }
    setPassBusy(true)
    try {
      await updatePassword(pass)
      setPass(''); setPassConfirm('')
      flashPass('Password updated.')
    } catch (err) {
      setPassErr(
        err.reason === AuthError.SAME_PASSWORD
          ? 'Choose a password you have not used before.'
          : err.reason === AuthError.WEAK_PASSWORD
            ? 'That password does not meet the security requirements. Try a longer one.'
            : err.reason === AuthError.RATE_LIMITED
              ? 'Too many attempts. Wait a minute and try again.'
              : 'Your password was not changed. Try again.',
      )
    } finally {
      setPassBusy(false)
    }
  }

  function chooseAppearance(value) {
    setAppearance(value)
    setMode(value === 'system' ? null : value)
  }

  const isGoogle = user.provider === 'google'

  return (
    <div className="settings">
      <h1 className="settings-title">Settings</h1>
      {next && (
        <p className="settings-lede">Save your profile and you go straight back to where you were.</p>
      )}

      {/* ── Profile ─────────────────────────────────────── */}
      <section className="settings-section" aria-labelledby="settings-profile">
        <h2 id="settings-profile" className="settings-h2">Profile</h2>

        {profileState === 'loading' && <StatusMessage kind="loading">Loading your profile.</StatusMessage>}
        {profileState === 'error' && (
          <StatusMessage kind="error" onRetry={retryProfile}>{profileLoadErr}</StatusMessage>
        )}
        {profileState === 'ready' && (
          <form onSubmit={saveProfile} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="s-email" className="auth-label">Email</label>
              <input id="s-email" className="auth-input" value={user.email || ''} disabled aria-describedby="s-email-hint" />
              <span id="s-email-hint" className="settings-hint">This is the address you sign in with. It cannot be changed yet.</span>
            </div>

            <div className="auth-field">
              <label htmlFor="s-name" className="auth-label">Full name</label>
              <input id="s-name" className="auth-input" value={fullName}
                onChange={e => setFullName(e.target.value)} placeholder="Your name"
                autoComplete="name" required
                aria-invalid={nameErr ? true : undefined}
                aria-describedby={nameErr ? 's-name-hint s-name-err' : 's-name-hint'} />
              <span id="s-name-hint" className="settings-hint">Printed on your certificates.</span>
              {nameErr && <span id="s-name-err" className="settings-field-error">{nameErr}</span>}
            </div>

            <div className="auth-field">
              <label htmlFor="s-avatar" className="auth-label">Avatar URL</label>
              <input id="s-avatar" className="auth-input" type="url" value={avatarUrl}
                onChange={e => setAvatarUrl(e.target.value)} placeholder="https://"
                aria-describedby="s-avatar-hint" />
              <span id="s-avatar-hint" className="settings-hint">A link to an image. Leave it empty to show your initials.</span>
            </div>

            <div className="auth-field">
              <label htmlFor="s-bio" className="auth-label">Bio</label>
              <textarea id="s-bio" className="auth-input settings-textarea" value={bio}
                onChange={e => setBio(e.target.value)} rows={3} maxLength={BIO_MAX}
                placeholder="A short note about you and your quantum journey"
                aria-describedby="s-bio-count" />
              <span id="s-bio-count" className="settings-hint">
                {bio.length} of {BIO_MAX} characters. Shown on your dashboard, where you can also add interests.
              </span>
            </div>

            {profileErr && <p className="auth-error" role="alert">{profileErr}</p>}
            <div className="settings-actions">
              <button type="submit" className="btn-primary" disabled={profileBusy}>
                {profileBusy && <Loader2 size={16} className="spin" aria-hidden="true" />}
                {next ? 'Save and go back' : 'Save profile'}
              </button>
              <Saved msg={profileMsg} />
            </div>
          </form>
        )}
      </section>

      {/* ── Password ────────────────────────────────────── */}
      <section className="settings-section" aria-labelledby="settings-password">
        <h2 id="settings-password" className="settings-h2">Password</h2>

        {isGoogle ? (
          <p className="settings-note">
            You signed in with Google, so your password is managed by Google.
          </p>
        ) : (
          <form onSubmit={savePassword} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="s-pass" className="auth-label">New password</label>
              <div className="settings-pass">
                <input id="s-pass" type={showPass ? 'text' : 'password'} className="auth-input" value={pass}
                  onChange={e => setPass(e.target.value)}
                  autoComplete="new-password" maxLength={MAX_LENGTH}
                  aria-invalid={passFieldErr ? true : undefined}
                  aria-describedby={passFieldErr ? 's-pass-rules s-pass-err' : 's-pass-rules'} />
                <button
                  type="button"
                  className="settings-pass-toggle"
                  onClick={() => setShowPass(v => !v)}
                  aria-label={showPass ? 'Hide passwords' : 'Show passwords'}
                  aria-pressed={showPass}
                  aria-controls="s-pass s-pass2"
                >
                  {showPass ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              <span id="s-pass-rules" className="settings-hint">
                {/* The labels are written as checklist items; joined into one
                    sentence, only the first keeps its capital. */}
                {RULES.map((r, i) => (i ? r.label.charAt(0).toLowerCase() + r.label.slice(1) : r.label)).join(', ')}.
              </span>
              {passFieldErr && <span id="s-pass-err" className="settings-field-error">{passFieldErr}</span>}
            </div>
            <div className="auth-field">
              <label htmlFor="s-pass2" className="auth-label">Confirm new password</label>
              <input id="s-pass2" type={showPass ? 'text' : 'password'} className="auth-input" value={passConfirm}
                onChange={e => setPassConfirm(e.target.value)}
                autoComplete="new-password" maxLength={MAX_LENGTH}
                aria-invalid={confirmErr ? true : undefined}
                aria-describedby={confirmErr ? 's-pass2-err' : undefined} />
              {confirmErr && <span id="s-pass2-err" className="settings-field-error">{confirmErr}</span>}
            </div>
            {passErr && <p className="auth-error" role="alert">{passErr}</p>}
            <div className="settings-actions">
              <button type="submit" className="btn-primary" disabled={passBusy}>
                {passBusy && <Loader2 size={16} className="spin" aria-hidden="true" />} Update password
              </button>
              <Saved msg={passMsg} />
            </div>
          </form>
        )}
      </section>

      {/* ── Appearance ──────────────────────────────────── */}
      <section className="settings-section" aria-labelledby="settings-appearance">
        <h2 id="settings-appearance" className="settings-h2">Appearance</h2>
        <fieldset className="settings-choice">
          <legend className="settings-hint">Light or dark. Match system follows your device and changes with it.</legend>
          {[
            { value: 'system', label: 'Match system' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ].map(o => (
            <label key={o.value} className={`settings-choice-item${appearance === o.value ? ' is-on' : ''}`}>
              <input
                type="radio"
                name="appearance"
                value={o.value}
                checked={appearance === o.value}
                onChange={() => chooseAppearance(o.value)}
              />
              {o.label}
            </label>
          ))}
        </fieldset>
      </section>

      {/* ── Plan and billing ────────────────────────────── */}
      <section className="settings-section" aria-labelledby="settings-plan">
        <h2 id="settings-plan" className="settings-h2">Plan and billing</h2>
        {planErr && <StatusMessage kind="error" onRetry={retryPlan}>Your plan did not load. Try again.</StatusMessage>}
        {!planErr && !plan && <StatusMessage kind="loading">Loading your plan.</StatusMessage>}
        {!planErr && plan && (
          <>
            <p className="settings-note">
              {!plan.paywall
                ? 'Every lesson, project and lab is open to every account for now.'
                : plan.pro
                  ? 'You are on Pro: every lesson, project and lab is open.'
                  : 'You are on the free plan. Pro, or credits one piece at a time, opens the rest.'}
              {' '}You hold {Number(plan.balance || 0).toLocaleString()} {plan.balance === 1 ? 'credit' : 'credits'}.
            </p>
            <div className="settings-links">
              {plan.paywall && (
                <Link to="/pricing" className="btn-secondary btn-sm">{plan.pro ? 'Manage Pro' : 'See Pro'}</Link>
              )}
              <Link to="/credits" className="btn-secondary btn-sm">Credits and history</Link>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
