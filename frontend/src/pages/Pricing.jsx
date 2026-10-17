// /pricing: what is free, what Pro costs, and credit packs. Public, because a
// price is something to read before signing up; buying needs an account.
// Every number comes from /api/billing, which is what the server charges.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { useSessionUser } from '../lib/useSessionUser.js'
import { friendlyError } from '../lib/apiError.js'
import { useDialog } from '../lib/useDialog.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import {
  buyPack, cancelPro, getCatalogue, getMyBilling, rupees, startPro, METERS, PLAN_LABELS,
} from '../lib/billing.js'
import './Credits.css'
import '../components/ReviewDialog.css'
import './Pricing.css'

// Presentation for content_prices (0017), keyed by kind like PERKS.
const UNLOCKS = {
  course: { title: 'One course', where: 'Every lesson in it, for good' },
  project: { title: 'One project', where: 'Its brief, code track and lab' },
  lab: { title: 'One 3D hardware lab', where: 'The whole machine, room to qubit' },
  'note-slot': { title: 'One more notebook note', where: 'Above your plan note limit' },
}

// friendlyError keeps a server sentence and replaces axios transport text
// ("Network Error", "Request failed with status code 502").
function errorText(e) {
  return friendlyError(e, 'Something went wrong on our side. Please try again.')
}

/**
 * Cancelling Pro is the one destructive action here, so it asks first. The
 * reader is told what they keep (Pro until the period ends) before they
 * commit, which is the question a cancel button raises.
 */
function CancelProDialog({ until, busy, onConfirm, onClose }) {
  const panel = useRef(null)
  useDialog(panel, { onClose })
  return createPortal(
    <div className="review-dialog-scrim" onClick={onClose}>
      <div
        ref={panel}
        className="review-dialog pr-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="pr-cancel-title"
        aria-describedby="pr-cancel-body"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="review-dialog-head">
          <h2 id="pr-cancel-title" className="review-dialog-title">Cancel Pro?</h2>
          <button type="button" className="review-dialog-close" onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <p id="pr-cancel-body" className="pr-dialog-body">
          Pro will not renew. You keep everything it opens until {until}, then your account
          returns to the free plan. Courses, projects and labs you unlocked with credits stay unlocked.
        </p>
        <div className="pr-dialog-actions">
          <button type="button" className="btn-secondary" onClick={onClose} data-autofocus>
            Keep Pro
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Cancelling…' : 'Cancel Pro'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function Pricing() {
  const user = useSessionUser()
  const [cat, setCat] = useState(null)
  const [catError, setCatError] = useState(null)
  const [mine, setMine] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const loadCatalogue = useCallback(() => {
    let alive = true
    setCatError(null)
    getCatalogue()
      .then(c => { if (alive) setCat(c) })
      .catch(e => { if (alive) setCatError(errorText(e)) })
    return () => { alive = false }
  }, [])

  useEffect(() => loadCatalogue(), [loadCatalogue])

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

  if (!cat) {
    return (
      <div className="cr-page pr-page">
        <h1 className="pr-title">Pricing</h1>
        {catError ? (
          <StatusMessage kind="error" title="The prices did not load." onRetry={loadCatalogue}>
            {' '}{catError}
          </StatusMessage>
        ) : (
          <StatusMessage kind="loading">Loading prices…</StatusMessage>
        )}
      </div>
    )
  }

  const pro = mine?.pro
  const free = cat.free || { lessons: 2, projects: 7, notes: 5, notes_pro: 10 }
  const codeRun = cat.meters.find(m => m.tool === 'code-run')
  const tutor = cat.meters.find(m => m.tool === 'tutor')
  const hw = cat.hardware?.enabled
  const sub = mine?.subscription
  const signInLink = (cls) => <Link to="/login?next=/pricing" className={`${cls} pr-signin`}>Sign in to buy</Link>
  const until = sub?.current_end ? new Date(sub.current_end).toLocaleDateString() : 'the end of this billing period'

  return (
    <div className="cr-page pr-page">
      <header className="cr-head">
        <h1 className="pr-title">Start free. Go Pro for the whole course.</h1>
        <p className="cr-lede">
          A free account opens the first {free.lessons} lessons, {free.projects} projects and the
          Circuit Sandbox, which runs in your browser without limit. Pro opens every lesson, project
          and 3D hardware lab. Or keep the free plan and unlock one course, project or lab at a time
          with credits, which you can buy or earn in the daily review.
        </p>
      </header>

      {!cat.enabled && (
        <p className="cr-note pr-off" role="status">Payments are not open yet. Everything below is free for now.</p>
      )}
      {notice && <p className="cr-notice" role="status"><Check size={14} aria-hidden="true" /> {notice}</p>}
      {error && <p className="cr-error" role="alert">{error}</p>}

      {/* Each comparison keeps every column at phone width: the Pro column
          used to be hidden below 560px, which removed the comparison the
          table exists to make. A table wider than the screen scrolls inside
          its own box instead. */}
      <section aria-labelledby="pr-opens">
        <h2 className="cr-h2" id="pr-opens">What each plan opens</h2>
        <div className="pr-table-wrap" tabIndex={0} role="region" aria-labelledby="pr-opens">
        <table className="cr-ledger pr-meters">
          <thead><tr><th scope="col">You get</th><th scope="col" className="cr-num">Free</th><th scope="col" className="cr-num">Pro</th></tr></thead>
          <tbody>
            <tr><th scope="row"><strong>Lessons</strong><span className="pr-where">Knowledge checks, labs and your progress</span></th>
              <td className="cr-num">First {free.lessons}</td><td className="cr-num">All</td></tr>
            <tr><th scope="row"><strong>Projects</strong><span className="pr-where">Two in each stage, one research studio</span></th>
              <td className="cr-num">{free.projects}</td><td className="cr-num">All</td></tr>
            <tr><th scope="row"><strong>3D hardware labs</strong><span className="pr-where">Superconducting, trapped ion, neutral atom</span></th>
              <td className="cr-num"><span aria-hidden="true">·</span><span className="sr-only">None</span></td><td className="cr-num">All 3</td></tr>
            <tr><th scope="row"><strong>Research notebook</strong><span className="pr-where">Notes you can keep at once</span></th>
              <td className="cr-num">{free.notes}</td><td className="cr-num">{free.notes_pro}</td></tr>
            {codeRun && <tr><th scope="row"><strong>Compiler runs a day</strong><span className="pr-where">Then {codeRun.cost} credit each</span></th>
              <td className="cr-num">{codeRun.free_per_day}</td><td className="cr-num">{codeRun.free_per_day_pro ?? 'Unlimited'}</td></tr>}
            {tutor && <tr><th scope="row"><strong>Tutor messages a day</strong><span className="pr-where">Sindhu, the lesson tutor</span></th>
              <td className="cr-num">{tutor.free_per_day}</td><td className="cr-num">{tutor.free_per_day_pro ?? 'Unlimited'}</td></tr>}
            <tr><th scope="row"><strong>Assessments and contests</strong><span className="pr-where">Practice tests, challenges, the weekly contest</span></th>
              <td className="cr-num">Open</td><td className="cr-num">Open</td></tr>
          </tbody>
        </table>
        </div>
      </section>

      <section aria-labelledby="pr-daily">
        <h2 className="cr-h2" id="pr-daily">Free every day</h2>
        <div className="pr-table-wrap" tabIndex={0} role="region" aria-labelledby="pr-daily">
        <table className="cr-ledger pr-meters">
          <thead><tr><th scope="col">Tool</th><th scope="col" className="cr-num">Free a day</th><th scope="col" className="cr-num">With Pro</th><th scope="col" className="cr-num">Then</th>{mine && <th scope="col" className="cr-num">Used today</th>}</tr></thead>
          <tbody>
            {cat.meters.filter(m => METERS[m.tool]).map(m => (
              <tr key={m.tool}>
                <th scope="row"><strong>{METERS[m.tool].title}</strong><span className="pr-where">{METERS[m.tool].where}</span></th>
                <td className="cr-num">{m.free_per_day}</td>
                <td className="cr-num">{m.free_per_day_pro ?? 'Unlimited'}</td>
                <td className="cr-num">{m.cost} credit{m.cost === 1 ? '' : 's'} each</td>
                {mine && <td className="cr-num">{mine.usage?.[m.tool] || 0}</td>}
              </tr>
            ))}
            {hw && <tr>
              <th scope="row"><strong>Real hardware runs</strong><span className="pr-where">IBM quantum devices, from the sandbox</span></th>
              <td className="cr-num">{cat.hardware.free_per_day}</td>
              <td className="cr-num">{cat.hardware.free_per_day_pro}</td>
              <td className="cr-num">{cat.hardware.cost ? `${cat.hardware.cost} credits each` : '·'}</td>
              {mine && <td className="cr-num">·</td>}
            </tr>}
          </tbody>
        </table>
        </div>
      </section>

      <section aria-labelledby="pr-pro">
        <h2 className="cr-h2" id="pr-pro">Pro</h2>
        <p className="cr-note pr-copy">
          Every lesson, project and 3D lab, {free.notes_pro} notebook notes,
          {codeRun ? ` ${codeRun.free_per_day_pro ?? 'unlimited'} Compiler runs a day,` : ''} and unlimited tutor
          messages within the same fair-use limits per hour that keep the servers
          shared{hw ? `, and ${cat.hardware.free_per_day_pro} real hardware runs a day instead of ${cat.hardware.free_per_day}` : ''}.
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
              <button type="button" className="btn-danger btn-sm" disabled={busy === 'cancel'}
                onClick={() => setConfirmCancel(true)}>
                Cancel Pro
              </button>
            )}
          </div>
        ) : (
          <ul className="cr-perks pr-plans">
            {cat.plans.map(p => {
              const label = PLAN_LABELS[p.key]?.title || p.key
              return (
                <li key={p.key} className="cr-perk">
                  <div className="cr-perk-body">
                    <span className="cr-perk-title">{label}</span>
                    <span className="pr-price">{rupees(p.amount_paise)} <span className="cr-perk-copy">{PLAN_LABELS[p.key]?.per}</span></span>
                  </div>
                  <div className="cr-perk-side">
                    {!user ? signInLink('btn-primary') : (
                      <button type="button" className="btn-primary" disabled={!cat.enabled || busy === p.key}
                        onClick={() => act(p.key, () => startPro(p.key, user), 'Welcome to Pro.')}>
                        {busy === p.key ? 'Opening checkout…' : `Choose ${label}`}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
            {cat.plans.length === 0 && <li className="cr-note">Pro is not on sale yet.</li>}
          </ul>
        )}
      </section>

      {confirmCancel && (
        <CancelProDialog
          until={until}
          busy={busy === 'cancel'}
          onClose={() => setConfirmCancel(false)}
          onConfirm={async () => {
            await act('cancel', cancelPro, `Pro is cancelled. It stays on until ${until}.`)
            setConfirmCancel(false)
          }}
        />
      )}

      {cat.unlocks?.length > 0 && (
        <section aria-labelledby="pr-unlock">
          <h2 className="cr-h2" id="pr-unlock">Unlock with credits</h2>
          <p className="cr-note pr-copy">
            Without Pro, unlock one piece at a time and keep it. Open the locked course, project or lab
            and press Unlock; a notebook note is offered when your notebook is full.
          </p>
          <table className="cr-ledger pr-meters">
            <thead><tr><th scope="col">Unlock</th><th scope="col" className="cr-num">Credits</th></tr></thead>
            <tbody>
              {cat.unlocks.filter(u => UNLOCKS[u.kind]).map(u => (
                <tr key={u.kind}>
                  <th scope="row"><strong>{UNLOCKS[u.kind].title}</strong><span className="pr-where">{UNLOCKS[u.kind].where}</span></th>
                  <td className="cr-num">{u.cost.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="cr-note pr-copy">
            <strong>Earn credits every day.</strong> Clear your daily review to earn 75 to 100 credits,
            more for each answer you get right, or 150 to 200 with the Daily Ten perk.
          </p>
        </section>
      )}

      <section aria-labelledby="pr-packs">
        <h2 className="cr-h2" id="pr-packs">Credit packs</h2>
        <p className="cr-note pr-copy">
          Credits unlock courses, projects, labs and notes, pay for uses past the daily allowance, and buy the perks on the{' '}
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
                {!user ? signInLink('btn-secondary') : (
                  <button type="button" className="btn-secondary" disabled={!cat.enabled || busy === p.key}
                    aria-label={busy === p.key ? undefined : `Buy ${p.credits.toLocaleString('en-IN')} credits`}
                    onClick={() => act(p.key, () => buyPack(p.key, user), `${p.credits} credits added.`)}>
                    {busy === p.key ? 'Opening checkout…' : 'Buy'}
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
