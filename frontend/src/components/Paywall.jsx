import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, Loader2 } from 'lucide-react'
import { KIND_NAMES, unlockContent, useEntitlements } from '../lib/entitlements.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import './Paywall.css'

/**
 * The card a locked course, project or 3D lab draws: go Pro, or spend credits
 * on this one piece. The price and the balance come from /api/entitlements;
 * the purchase is unlock_content() on the server (0017), and `onUnlocked`
 * lets the page reload what it was refused.
 *
 * `kind` and `item` are what the server would unlock ('course' and the course
 * key for a lesson); `title` is what the reader is looking at.
 */
export default function Paywall({
  kind, item, title, itemLabel, onUnlocked, compact = false, headingLevel = 2,
}) {
  const user = useSessionUser()
  const { ent, error: loadError, retry } = useEntitlements(user)
  const Heading = `h${headingLevel}`
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const price = ent?.prices?.[kind]
  const balance = ent?.balance ?? 0
  const short = price != null && balance < price
  const kindName = KIND_NAMES[kind] ?? kind
  // A course bought with credits lasts access_days (0019); everything else
  // is kept for good.
  const days = ent?.access_days?.[kind]
  const term = days ? `for ${days} days` : 'and keep it'

  async function unlock() {
    setBusy(true)
    setError(null)
    try {
      await unlockContent(kind, item)
      onUnlocked?.()
    } catch (err) {
      const detail = err?.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'Could not unlock this just now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`paywall${compact ? ' paywall-compact' : ''}`} role="region" aria-label="Locked">
      <div className="paywall-card">
        <span className="paywall-icon" aria-hidden="true"><Lock size={20} /></span>
        <Heading className="paywall-title">{title ?? 'This is part of Pro'}</Heading>
        <p className="paywall-copy">
          {kind === 'note-slot' ? (
            <>Pro holds 10 notes. You can also add <strong>{itemLabel ?? 'one more note'}</strong> with credits, and keep it.</>
          ) : (
            <>
              Pro opens every lesson, project and 3D lab. You can also unlock
              {itemLabel ? <> <strong>{itemLabel}</strong></> : <> this {kindName}</>} on its own with credits, {term}.
            </>
          )}
        </p>

        <div className="paywall-actions">
          <Link className="btn-cta" to="/pricing">Go Pro</Link>
          {price != null && (
            <button
              type="button"
              className="btn-secondary"
              onClick={unlock}
              disabled={busy || short}
              aria-describedby={short ? 'paywall-balance' : undefined}
            >
              {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : null}
              Unlock for {price.toLocaleString('en-IN')} credits{days ? ` (${days} days)` : ''}
            </button>
          )}
          {/* Hold the place of the credits option while the price loads, so
              the card does not change shape under the reader's pointer. */}
          {!ent && !loadError && user && (
            <button type="button" className="btn-secondary" disabled>
              <Loader2 size={16} className="spin" aria-hidden="true" /> Loading the price
            </button>
          )}
        </div>

        {ent && price != null && (
          <p className="paywall-balance" id="paywall-balance">
            You have {balance.toLocaleString('en-IN')} credits.
            {short && <> <Link to="/pricing">Buy credits</Link> or earn them in the Daily Five.</>}
          </p>
        )}
        {loadError && (
          <p className="paywall-error" role="alert">
            Could not load your plan or the credit price.{' '}
            <button type="button" className="btn-quiet btn-sm" onClick={retry}>Try again</button>
          </p>
        )}
        {error && <p className="paywall-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
