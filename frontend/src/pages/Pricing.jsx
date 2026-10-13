// /pricing: what is free, what Pro costs, and credit packs. Public, because a
// price is something to read before signing up; buying needs an account.
// Every number comes from /api/billing, which is what the server charges.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Coins, Sparkles } from 'lucide-react'
import { useSessionUser } from '../lib/useSessionUser.js'
import {
  buyPack, cancelPro, getCatalogue, getMyBilling, rupees, startPro, METERS, PLAN_LABELS,
} from '../lib/billing.js'
import './Credits.css'
import './Pricing.css'

function errorText(e) {
  return e?.response?.data?.detail || e?.message || 'Something went wrong.'
}

export default function Pricing() {
  const user = useSessionUser()
  const [cat, setCat] = useState(null)
  const [mine, setMine] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(null)

  useEffect(() => {
    let alive = true
    getCatalogue().then(c => { if (alive) setCat(c) }).catch(e => { if (alive) setError(errorText(e)) })
    return () => { alive = false }
  }, [])

  const refreshMine = useCallback(() => (
    user ? getMyBilling().then(setMine).catch(e => setError(errorText(e))) : Promise.resolve(setMine(null))
  ), [user])

  useEffect(() => { refreshMine() }, [refreshMine])

  async function act(key, fn, done) {
    setBusy(key); setError(null); setNotice(null)
    try {
      await fn()
      await refreshMine()
      setNotice(done)
    } catch (e) {
      if (!e?.dismissed) setError(errorText(e))
    } finally {
      setBusy(null)
    }
  }

  if (error && !cat) return <div className="cr-page"><p className="cr-error" role="alert">Could not load prices: {error}</p></div>
  if (!cat) return <div className="cr-page"><p className="cr-note">Loading prices…</p></div>

  const pro = mine?.pro
  const hw = cat.hardware?.enabled
  const sub = mine?.subscription
  const signInLink = <Link to="/login?next=/pricing" className="cr-buy pr-signin">Sign in to buy</Link>

  return (
    <div className="cr-page pr-page">
      <header className="cr-head">
        <p className="section-eyebrow">Pricing</p>
        <h1 className="pr-title">Every lesson is free. The tools that run on our servers have a daily allowance.</h1>
        <p className="cr-lede">
          The Circuit Sandbox runs in your browser and is free without limit. {hw ? 'Code runs, tutor messages and real hardware runs' : 'Code runs and tutor messages'}
          {' '}cost us money each time, so each has a free amount every day. Past that, pay as
          you go with credits, or take Pro and stop counting.
        </p>
      </header>

      {!cat.enabled && (
        <p className="cr-note pr-off" role="status">Payments are not open yet. Everything below is free for now.</p>
      )}
      {notice && <p className="cr-notice" role="status"><Check size={14} /> {notice}</p>}
      {error && <p className="cr-error" role="alert">{error}</p>}

      <section aria-label="Free every day">
        <h2 className="cr-h2">Free every day</h2>
        <table className="cr-ledger pr-meters">
          <thead><tr><th>Tool</th><th className="cr-num">Free a day</th><th className="cr-num">Then</th>{mine && <th className="cr-num">Used today</th>}</tr></thead>
          <tbody>
            {cat.meters.filter(m => METERS[m.tool]).map(m => (
              <tr key={m.tool}>
                <td><strong>{METERS[m.tool].title}</strong><span className="pr-where">{METERS[m.tool].where}</span></td>
                <td className="cr-num">{m.free_per_day}</td>
                <td className="cr-num">{m.cost} credit{m.cost === 1 ? '' : 's'} each</td>
                {mine && <td className="cr-num">{mine.usage?.[m.tool] || 0}</td>}
              </tr>
            ))}
            {hw && <tr>
              <td><strong>Real hardware runs</strong><span className="pr-where">IBM quantum devices, from the sandbox</span></td>
              <td className="cr-num">{cat.hardware.free_per_day}</td>
              <td className="cr-num">{cat.hardware.cost ? `${cat.hardware.cost} credits each` : '·'}</td>
              {mine && <td className="cr-num">·</td>}
            </tr>}
          </tbody>
        </table>
      </section>

      <section aria-label="Pro">
        <h2 className="cr-h2"><Sparkles size={16} aria-hidden="true" /> Pro</h2>
        <p className="cr-note pr-copy">
          Unlimited code runs and tutor messages, within the same fair-use limits per hour that keep the
          servers shared{hw ? `, and ${cat.hardware.free_per_day_pro} real hardware runs a day instead of ${cat.hardware.free_per_day}` : ''}.
          Billed through Razorpay. Cancel any time and keep Pro until the end of what you paid for.
        </p>
        {pro ? (
          <div className="cr-perk is-owned">
            <div className="cr-perk-body">
              <span className="cr-perk-title">You have {PLAN_LABELS[sub?.plan]?.title || 'Pro'}</span>
              <span className="cr-perk-copy">
                {sub?.cancel_at_cycle_end ? 'Cancelled. Pro stays on until ' : 'Renews on '}
                {sub?.current_end ? new Date(sub.current_end).toLocaleDateString() : 'the next billing date'}.
              </span>
            </div>
            {!sub?.cancel_at_cycle_end && (
              <button type="button" className="pr-cancel" disabled={busy === 'cancel'}
                onClick={() => act('cancel', cancelPro, 'Pro is cancelled. It stays on until the end of this period.')}>
                {busy === 'cancel' ? 'Cancelling…' : 'Cancel Pro'}
              </button>
            )}
          </div>
        ) : (
          <ul className="cr-perks pr-plans">
            {cat.plans.map(p => (
              <li key={p.key} className="cr-perk">
                <div className="cr-perk-body">
                  <span className="cr-perk-title">{PLAN_LABELS[p.key]?.title || p.key}</span>
                  <span className="pr-price">{rupees(p.amount_paise)} <span className="cr-perk-copy">{PLAN_LABELS[p.key]?.per}</span></span>
                </div>
                <div className="cr-perk-side">
                  {!user ? signInLink : (
                    <button type="button" className="cr-buy" disabled={!cat.enabled || busy === p.key}
                      onClick={() => act(p.key, () => startPro(p.key, user), 'Welcome to Pro.')}>
                      {busy === p.key ? 'Opening…' : 'Go Pro'}
                    </button>
                  )}
                </div>
              </li>
            ))}
            {cat.plans.length === 0 && <li className="cr-note">Pro is not on sale yet.</li>}
          </ul>
        )}
      </section>

      <section aria-label="Credit packs">
        <h2 className="cr-h2"><Coins size={16} aria-hidden="true" /> Credit packs</h2>
        <p className="cr-note pr-copy">
          Credits pay for uses past the daily allowance, and for the perks on the{' '}
          <Link to="/credits">Credits page</Link>. They are the same credits contests pay out. They have no cash
          value, cannot be moved to another account and are not refunded once spent.
          {mine && <> You have <strong>{mine.balance}</strong>.</>}
        </p>
        <ul className="cr-perks pr-packs">
          {cat.packs.map(p => (
            <li key={p.key} className="cr-perk">
              <div className="cr-perk-body">
                <span className="cr-perk-title">{p.credits.toLocaleString('en-IN')} credits</span>
                <span className="pr-price">{rupees(p.amount_paise)}</span>
              </div>
              <div className="cr-perk-side">
                {!user ? signInLink : (
                  <button type="button" className="cr-buy" disabled={!cat.enabled || busy === p.key}
                    onClick={() => act(p.key, () => buyPack(p.key, user), `${p.credits} credits added.`)}>
                    {busy === p.key ? 'Opening…' : 'Buy'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
