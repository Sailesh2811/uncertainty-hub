import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Check, User, KeyRound } from 'lucide-react'
import { checkSession, getProfile, updateProfile, updatePassword, AuthError } from '../lib/auth.js'
import { validatePassword, MAX_LENGTH } from '../lib/passwordPolicy.js'

function Toast({ msg }) {
  if (!msg) return null
  return <span className="settings-saved"><Check size={14} /> {msg}</span>
}

export default function Settings() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // profile form
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')

  // password form
  const [pass, setPass] = useState('')
  const [passConfirm, setPassConfirm] = useState('')
  const [passBusy, setPassBusy] = useState(false)
  const [passMsg, setPassMsg] = useState('')
  const [passErr, setPassErr] = useState('')

  useEffect(() => {
    let alive = true
    checkSession().then(async u => {
      if (!alive) return
      if (!u) { navigate('/login', { state: { from: '/settings' }, replace: true }); return }
      setUser(u)
      const prof = await getProfile().catch(() => null)
      if (!alive) return
      setFullName(prof?.full_name || u.name || '')
      setBio(prof?.bio || '')
      setAvatarUrl(prof?.avatar_url || '')
      setLoading(false)
    })
    return () => { alive = false }
  }, [navigate])

  async function saveProfile(e) {
    e.preventDefault()
    setProfileErr(''); setProfileMsg('')
    if (!fullName.trim()) return setProfileErr('Name cannot be empty')
    setProfileBusy(true)
    try {
      await updateProfile({
        full_name: fullName.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl.trim() || null,
      })
      setProfileMsg('Saved')
      setTimeout(() => setProfileMsg(''), 2500)
    } catch (err) {
      setProfileErr(err.message || 'Could not save profile')
    } finally {
      setProfileBusy(false)
    }
  }

  async function savePassword(e) {
    e.preventDefault()
    setPassErr(''); setPassMsg('')
    // Same policy object as signup and reset, so the three cannot drift.
    const check = validatePassword(pass, { email: user?.email })
    if (!check.ok) return setPassErr(check.error)
    if (pass !== passConfirm) return setPassErr('Passwords do not match')
    setPassBusy(true)
    try {
      await updatePassword(pass)
      setPass(''); setPassConfirm('')
      setPassMsg('Password updated')
      setTimeout(() => setPassMsg(''), 2500)
    } catch (err) {
      setPassErr(
        err.reason === AuthError.SAME_PASSWORD
          ? 'Choose a password you have not used before'
          : err.reason === AuthError.WEAK_PASSWORD
            ? 'That password does not meet the security requirements'
            : err.reason === AuthError.RATE_LIMITED
              ? 'Too many attempts. Wait a minute and try again.'
              : 'Could not update password',
      )
    } finally {
      setPassBusy(false)
    }
  }

  if (loading) {
    return <div className="dash-loading"><Loader2 size={22} className="spin" /> Loading settings…</div>
  }

  const isGoogle = user.provider === 'google'

  return (
    <div className="settings">
      <h1 className="settings-title">Settings</h1>
      <p className="settings-subtitle">Manage your profile and account</p>

      {/* Profile */}
      <section className="settings-card soft-panel">
        <div className="settings-card-head">
          <User size={17} />
          <h2>Profile</h2>
        </div>

        <form onSubmit={saveProfile} className="auth-form">
          <div className="auth-field">
            <label className="auth-label">Email</label>
            <input className="auth-input" value={user.email} disabled />
            <span className="settings-hint">Email can't be changed here.</span>
          </div>

          <div className="auth-field">
            <label htmlFor="s-name" className="auth-label">Full name</label>
            <input id="s-name" className="auth-input" value={fullName}
              onChange={e => setFullName(e.target.value)} placeholder="Your name" />
          </div>

          <div className="auth-field">
            <label htmlFor="s-avatar" className="auth-label">Avatar URL</label>
            <input id="s-avatar" className="auth-input" value={avatarUrl}
              onChange={e => setAvatarUrl(e.target.value)} placeholder="https://…" />
          </div>

          <div className="auth-field">
            <label htmlFor="s-bio" className="auth-label">Bio</label>
            <textarea id="s-bio" className="auth-input settings-textarea" value={bio}
              onChange={e => setBio(e.target.value)} rows={3}
              placeholder="A short note about you and your quantum journey" />
          </div>

          {profileErr && <p className="auth-error">{profileErr}</p>}
          <div className="settings-actions">
            <button type="submit" className="btn-cta" disabled={profileBusy}>
              {profileBusy && <Loader2 size={16} className="spin" />} Save profile
            </button>
            <Toast msg={profileMsg} />
          </div>
        </form>
      </section>

      {/* Password */}
      <section className="settings-card soft-panel">
        <div className="settings-card-head">
          <KeyRound size={17} />
          <h2>Password</h2>
        </div>

        {isGoogle ? (
          <p className="settings-hint">
            You signed in with Google, so your password is managed by Google.
          </p>
        ) : (
          <form onSubmit={savePassword} className="auth-form">
            <div className="auth-field">
              <label htmlFor="s-pass" className="auth-label">New password</label>
              <input id="s-pass" type="password" className="auth-input" value={pass}
                onChange={e => setPass(e.target.value)} placeholder="••••••••"
                autoComplete="new-password" maxLength={MAX_LENGTH} />
            </div>
            <div className="auth-field">
              <label htmlFor="s-pass2" className="auth-label">Confirm new password</label>
              <input id="s-pass2" type="password" className="auth-input" value={passConfirm}
                onChange={e => setPassConfirm(e.target.value)} placeholder="••••••••"
                autoComplete="new-password" maxLength={MAX_LENGTH} />
            </div>
            {passErr && <p className="auth-error">{passErr}</p>}
            <div className="settings-actions">
              <button type="submit" className="btn-cta" disabled={passBusy}>
                {passBusy && <Loader2 size={16} className="spin" />} Update password
              </button>
              <Toast msg={passMsg} />
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
