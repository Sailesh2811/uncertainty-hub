import { useState } from 'react'
import { Check, Loader2, Pencil, Plus, X } from 'lucide-react'
import { MAX_INTERESTS, MAX_INTEREST_LENGTH, normalizeInterests, updateProfile } from '../lib/auth.js'

/**
 * The bio and interests panel on the dashboard, editable in place.
 *
 * In place rather than behind a link to /settings: this is the one part of the
 * dashboard the user is expected to change, and a round trip to another page
 * to type two sentences is the reason most profiles stay empty.
 *
 * Unlike the progress panels around it, a failure here is NOT swallowed. The
 * others degrade to a stale number; this one would silently discard something
 * the user typed.
 */

const SUGGESTIONS = [
  'Quantum algorithms', 'Error correction', 'Quantum machine learning',
  'Superconducting qubits', 'Cryptography', 'Simulation', 'Hardware',
  'Quantum chemistry', 'Topological computing', 'Optimization',
]

export default function ProfileAbout({ profile, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [bio, setBio] = useState(profile?.bio || '')
  const [interests, setInterests] = useState(() => profile?.interests || [])
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const full = interests.length >= MAX_INTERESTS
  const unused = SUGGESTIONS.filter(
    s => !interests.some(i => i.toLowerCase() === s.toLowerCase()),
  )

  function addInterest(value) {
    const next = normalizeInterests([...interests, value])
    setInterests(next)
    setDraft('')
  }

  function removeInterest(value) {
    setInterests(interests.filter(i => i !== value))
  }

  function onDraftKeyDown(e) {
    // Enter and comma both commit — people type lists both ways, and a comma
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
    setEditing(false)
  }

  async function save() {
    setSaving(true)
    setError(null)
    try {
      // Fold a half-typed tag in rather than discarding it — losing the word
      // someone just typed because they clicked Save instead of pressing Enter
      // is the most annoying possible outcome here.
      const finalInterests = normalizeInterests(
        draft.trim() ? [...interests, draft] : interests,
      )
      const saved = await updateProfile({ bio: bio.trim(), interests: finalInterests })
      setInterests(saved?.interests || finalInterests)
      setDraft('')
      setEditing(false)
      onSaved?.(saved)
    } catch (err) {
      setError(err?.message || 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  if (!editing) {
    const hasContent = Boolean(profile?.bio) || (profile?.interests?.length > 0)

    return (
      <section className="dash-about soft-panel">
        <header className="dash-about-head">
          <h3 className="dash-about-title">About you</h3>
          <button type="button" className="dash-about-edit" onClick={() => setEditing(true)}>
            <Pencil size={13} /> {hasContent ? 'Edit' : 'Add'}
          </button>
        </header>

        {profile?.bio
          ? <p className="dash-about-bio">{profile.bio}</p>
          : <p className="dash-about-empty">
              Add a short bio and the topics you care about — they show up here.
            </p>}

        {profile?.interests?.length > 0 && (
          <ul className="dash-tags">
            {profile.interests.map(interest => (
              <li key={interest} className="dash-tag">{interest}</li>
            ))}
          </ul>
        )}
      </section>
    )
  }

  return (
    <section className="dash-about soft-panel is-editing">
      <header className="dash-about-head">
        <h3 className="dash-about-title">About you</h3>
      </header>

      <label className="dash-field">
        <span className="dash-field-label">Bio</span>
        <textarea
          className="dash-textarea"
          rows={3}
          maxLength={300}
          value={bio}
          onChange={e => setBio(e.target.value)}
          placeholder="What brings you to quantum computing?"
        />
        <span className="dash-field-hint">{bio.length}/300</span>
      </label>

      <div className="dash-field">
        <span className="dash-field-label">
          Interests <span className="dash-field-hint">({interests.length}/{MAX_INTERESTS})</span>
        </span>

        <div className="dash-tag-input">
          {interests.map(interest => (
            <span key={interest} className="dash-tag is-editable">
              {interest}
              <button
                type="button"
                onClick={() => removeInterest(interest)}
                aria-label={`Remove ${interest}`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {!full && (
            <input
              className="dash-tag-field"
              value={draft}
              maxLength={MAX_INTEREST_LENGTH}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={onDraftKeyDown}
              placeholder={interests.length ? 'Add another…' : 'Add an interest…'}
            />
          )}
        </div>

        {!full && unused.length > 0 && (
          <div className="dash-suggestions">
            {unused.slice(0, 5).map(s => (
              <button
                key={s}
                type="button"
                className="dash-suggestion"
                onClick={() => addInterest(s)}
              >
                <Plus size={11} /> {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="dash-about-error">{error}</p>}

      <div className="dash-about-actions">
        <button type="button" className="dash-btn-ghost" onClick={cancel} disabled={saving}>
          Cancel
        </button>
        <button type="button" className="dash-btn" onClick={save} disabled={saving}>
          {saving ? <Loader2 size={13} className="spin" /> : <Check size={13} />}
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </section>
  )
}
