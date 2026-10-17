import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, Pencil, Plus, X } from 'lucide-react'
import { MAX_INTERESTS, MAX_INTEREST_LENGTH, normalizeInterests, updateProfile } from '../lib/auth.js'
import { friendlyError } from '../lib/apiError.js'
import StatusMessage from './ui/StatusMessage.jsx'

/**
 * The bio and interests panel on the dashboard, editable in place.
 *
 * In place rather than behind a link to /settings: this is the one part of the
 * dashboard the user is expected to change, and a round trip to another page
 * to type two sentences is the reason most profiles stay empty.
 *
 * Unlike the progress panels around it, a failure here is NOT swallowed. The
 * others degrade to a stale number; this one would silently discard something
 * the user typed. For the same reason the editor is not offered while the
 * profile failed to load (`loadFailed`): it would open empty, and Save would
 * overwrite the stored bio and interests with nothing.
 */

const SUGGESTIONS = [
  'Quantum algorithms', 'Error correction', 'Quantum machine learning',
  'Superconducting qubits', 'Cryptography', 'Simulation', 'Hardware',
  'Quantum chemistry', 'Topological computing', 'Optimization',
]

const BIO_MAX = 300

export default function ProfileAbout({ profile, loadFailed = false, onRetry, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [bio, setBio] = useState(profile?.bio || '')
  const [interests, setInterests] = useState(() => profile?.interests || [])
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Focus follows the switch between view and edit, so a keyboard reader is
  // not dropped to the top of the document when the focused button unmounts.
  const bioRef = useRef(null)
  const editRef = useRef(null)
  const focusAfter = useRef(null)
  useEffect(() => {
    const target = focusAfter.current === 'bio' ? bioRef.current
      : focusAfter.current === 'edit' ? editRef.current
        : null
    focusAfter.current = null
    target?.focus()
  }, [editing])

  const full = interests.length >= MAX_INTERESTS
  const unused = SUGGESTIONS.filter(
    s => !interests.some(i => i.toLowerCase() === s.toLowerCase()),
  )

  function startEditing() {
    // Start from what is stored now, not from what was stored at mount.
    setBio(profile?.bio || '')
    setInterests(profile?.interests || [])
    setDraft('')
    setError(null)
    focusAfter.current = 'bio'
    setEditing(true)
  }

  function addInterest(value) {
    const next = normalizeInterests([...interests, value])
    setInterests(next)
    setDraft('')
  }

  function removeInterest(value) {
    setInterests(interests.filter(i => i !== value))
  }

  function onDraftKeyDown(e) {
    // Enter and comma both commit: people type lists both ways, and a comma
    // that silently became part of the tag would be a puzzle to undo.
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (draft.trim()) addInterest(draft)
    } else if (e.key === 'Backspace' && !draft && interests.length) {
      // Backspace on an empty field removes the last tag, the behaviour every
      // other tag input has.
      setInterests(interests.slice(0, -1))
    }
  }

  function cancel() {
    setBio(profile?.bio || '')
    setInterests(profile?.interests || [])
    setDraft('')
    setError(null)
    focusAfter.current = 'edit'
    setEditing(false)
  }

  async function save() {
    setSaving(true)
    setError(null)
    try {
      // Fold a half-typed tag in rather than discarding it: losing the word
      // someone just typed because they clicked Save instead of pressing Enter
      // is the most annoying possible outcome here.
      const finalInterests = normalizeInterests(
        draft.trim() ? [...interests, draft] : interests,
      )
      const saved = await updateProfile({ bio: bio.trim(), interests: finalInterests })
      setInterests(saved?.interests || finalInterests)
      setDraft('')
      focusAfter.current = 'edit'
      setEditing(false)
      onSaved?.(saved)
    } catch (err) {
      setError(friendlyError(err, 'Your profile was not saved. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  if (loadFailed) {
    return (
      <section className="dash-about" aria-labelledby="about-title">
        <header className="dash-about-head">
          <h3 id="about-title" className="dash-about-title">About you</h3>
        </header>
        <StatusMessage kind="error" onRetry={onRetry}>
          Your profile did not load, so it cannot be edited yet. Nothing has changed.
        </StatusMessage>
      </section>
    )
  }

  if (!editing) {
    const hasContent = Boolean(profile?.bio) || (profile?.interests?.length > 0)

    return (
      <section className="dash-about" aria-labelledby="about-title">
        <header className="dash-about-head">
          <h3 id="about-title" className="dash-about-title">About you</h3>
          <button
            type="button"
            ref={editRef}
            className="btn-secondary btn-sm"
            onClick={startEditing}
            aria-label={`${hasContent ? 'Edit' : 'Add'} your bio and interests`}
          >
            <Pencil size={13} aria-hidden="true" /> {hasContent ? 'Edit' : 'Add'}
          </button>
        </header>

        {profile?.bio
          ? <p className="dash-about-bio">{profile.bio}</p>
          : <p className="dash-about-empty">
              Add a short bio and the topics you care about. They show up here.
            </p>}

        {profile?.interests?.length > 0 && (
          <ul className="dash-tags" aria-label="Interests">
            {profile.interests.map(interest => (
              <li key={interest} className="dash-tag">{interest}</li>
            ))}
          </ul>
        )}
      </section>
    )
  }

  return (
    <section className="dash-about is-editing" aria-labelledby="about-title">
      <header className="dash-about-head">
        <h3 id="about-title" className="dash-about-title">About you</h3>
      </header>

      <div className="dash-field">
        <label htmlFor="about-bio" className="dash-field-label">Bio</label>
        <textarea
          id="about-bio"
          ref={bioRef}
          className="dash-textarea"
          rows={3}
          maxLength={BIO_MAX}
          value={bio}
          onChange={e => setBio(e.target.value)}
          placeholder="What brings you to quantum computing?"
          aria-describedby="about-bio-count"
        />
        <span id="about-bio-count" className="dash-field-hint">
          {bio.length} of {BIO_MAX} characters
        </span>
      </div>

      <div className="dash-field">
        {full
          ? <span className="dash-field-label">Interests</span>
          : <label htmlFor="about-interest" className="dash-field-label">Interests</label>}

        <div className="dash-tag-input">
          {interests.map(interest => (
            <span key={interest} className="dash-tag is-editable">
              {interest}
              <button
                type="button"
                onClick={() => removeInterest(interest)}
                aria-label={`Remove ${interest}`}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ))}
          {!full && (
            <input
              id="about-interest"
              className="dash-tag-field"
              value={draft}
              maxLength={MAX_INTEREST_LENGTH}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={onDraftKeyDown}
              placeholder={interests.length ? 'Add another' : 'Type a topic, then Enter'}
              aria-describedby="about-interest-count"
            />
          )}
        </div>
        <span id="about-interest-count" className="dash-field-hint">
          {interests.length} of {MAX_INTERESTS} interests{full ? '. Remove one to add another.' : ''}
        </span>

        {!full && unused.length > 0 && (
          <div className="dash-suggestions" role="group" aria-label="Suggested interests">
            {unused.slice(0, 5).map(s => (
              <button
                key={s}
                type="button"
                className="dash-suggestion"
                onClick={() => addInterest(s)}
              >
                <Plus size={12} aria-hidden="true" /> {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="dash-about-error" role="alert">{error}</p>}

      <div className="dash-about-actions">
        <button type="button" className="btn-secondary btn-sm" onClick={cancel} disabled={saving}>
          Cancel
        </button>
        <button type="button" className="btn-primary btn-sm" onClick={save} disabled={saving}>
          {saving ? <Loader2 size={13} className="spin" aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}
          {saving ? 'Saving' : 'Save'}
        </button>
      </div>
    </section>
  )
}
