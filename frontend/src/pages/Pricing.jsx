// /pricing: what is free, what Pro costs, and credit packs. Public, because a
// price is something to read before signing up; buying needs an account.
// Every number comes from /api/billing, which is what the server charges.
//
// Laid out as a conventional pricing page (2026-10): three plan cards (Free,
// Pro, Credits) under a monthly/yearly switch, credit packs as cards, then the
// full comparison and the questions people ask before paying. Cards are the
// one place the Lineup's "no cards" rule gives way, because side-by-side
// columns are how readers expect to compare plans.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Check, Minus, X } from 'lucide-react'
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
  course: { title: 'One course', where: 'Every lesson in it' },
  project: { title: 'One project', where: 'Its brief, code track and lab' },
  lab: { title: 'One 3D hardware lab', where: 'The whole machine, room to qubit' },
  'note-slot': { title: 'One more notebook note', where: 'Above your plan note limit' },
}

// friendlyError keeps a server sentence and replaces axios transport text
// ("Network Error", "Request failed with status code 502").
function errorText(e) {
  return friendlyError(e, 'Something went wrong on our side. Please try again.')
}

const fmt = (n) => n.toLocaleString('en-IN')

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

/** A plan's feature list: a tick for what it includes, a dash for what it does not. */
function Features({ items }) {
  return (
    <ul className="pr-features">
      {items.filter(Boolean).map(({ text, off }) => (
        <li key={text} className={off ? 'is-off' : undefined}>
          {off
            ? <Minus size={16} aria-hidden="true" className="pr-feature-icon" />
            : <Check size={16} aria-hidden="true" className="pr-feature-icon" />}
          <span>{off && <span className="sr-only">Not included: </span>}{text}</span>
        </li>
      ))}
    </ul>
  )
}

/** One cell of the comparison table; null renders the "no value" dot. */
function Cell({ children }) {
  return (
    <td className="cr-num">
      {children ?? <><span aria-hidden="true">·</span><span className="sr-only">None</span></>}
    </td>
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
  const [cycle, setCycle] = useState('yearly')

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
        <header className="pr-hero">
          <h1 className="pr-title">Pricing</h1>
        </header>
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
  const meter = (tool) => cat.meters.find(m => m.tool === tool)
  const codeRun = meter('code-run')
  const tutor = meter('tutor')
  const hw = cat.hardware?.enabled
  const sub = mine?.subscription
  const until = sub?.current_end ? new Date(sub.current_end).toLocaleDateString() : 'the end of this billing period'

  // The switch only appears when both plans are on sale; otherwise the one
  // plan there is shows on its own.
  const monthly = cat.plans.find(p => p.key === 'pro-monthly')
  const yearly = cat.plans.find(p => p.key === 'pro-yearly')
  const hasBoth = Boolean(monthly && yearly)
  const plan = (hasBoth ? (cycle === 'yearly' ? yearly : monthly) : null) || yearly || monthly || cat.plans[0]
  const saving = hasBoth
    ? Math.round((1 - yearly.amount_paise / (monthly.amount_paise * 12)) * 100)
    : 0
  const isYearly = plan?.key === 'pro-yearly'
  // The regular price the server says the launch price is cut from (0 when
  // there is none), struck through beside the price that is charged.
  const off = plan?.list_paise > plan?.amount_paise ? plan.list_paise - plan.amount_paise : 0

  const packs = [...cat.packs].sort((a, b) => a.amount_paise - b.amount_paise)
  const cheapestPack = packs[0]
  // Best value is a computed claim: the pack with the most credits per rupee.
  const bestPack = packs.length > 1
    ? packs.reduce((best, p) => (p.credits / p.amount_paise > best.credits / best.amount_paise ? p : best))
    : null
  const unlocks = (cat.unlocks || []).filter(u => UNLOCKS[u.kind])
  const courseDays = unlocks.find(u => u.kind === 'course')?.access_days || 90

  const signIn = (cls, text = 'Sign in to buy') => (
    <Link to="/login?next=/pricing" className={`${cls} pr-cta`}>{text}</Link>
  )

  function proCta() {
    if (pro) {
      return sub?.cancel_at_cycle_end ? (
        <p className="pr-cta-note">Cancelled. Pro stays on until {until}.</p>
      ) : (
        <>
          <span className="btn-secondary pr-cta is-current" aria-disabled="true">Your plan</span>
          <p className="pr-cta-note">
            Renews on {sub?.current_end ? new Date(sub.current_end).toLocaleDateString() : 'the next billing date'}.{' '}
            <button type="button" className="pr-link-btn" disabled={busy === 'cancel'}
              onClick={() => setConfirmCancel(true)}>
              Cancel Pro
            </button>
          </p>
        </>
      )
    }
    if (!plan) return <p className="pr-cta-note">Pro is not on sale yet.</p>
    if (!user) return signIn('btn-primary', 'Sign in to go Pro')
    const label = PLAN_LABELS[plan.key]?.title || plan.key
    return (
      <button type="button" className="btn-primary pr-cta" disabled={!cat.enabled || busy === plan.key}
        onClick={() => act(plan.key, () => startPro(plan.key, user), 'Welcome to Pro.')}>
        {busy === plan.key ? 'Opening checkout…' : `Choose ${label}`}
      </button>
    )
  }

  return (
    <div className="cr-page pr-page">
      <header className="pr-hero">
        <h1 className="pr-title">Start free. Go Pro for the whole course.</h1>
        <p className="pr-lede">
          Learn the first lessons free, then open everything with Pro, or unlock one course,
          project or lab at a time with credits.
        </p>

        {hasBoth && !pro && (
          <div className="pr-cycle" role="radiogroup" aria-label="Billing period">
            {['monthly', 'yearly'].map(c => (
              <button key={c} type="button" role="radio" aria-checked={cycle === c}
                className={cycle === c ? 'is-active' : undefined} onClick={() => setCycle(c)}>
                {c === 'monthly' ? 'Monthly' : 'Yearly'}
                {c === 'yearly' && saving > 0 && <span className="pr-save">Save {saving}%</span>}
              </button>
            ))}
          </div>
        )}
      </header>

      {!cat.enabled && (
        <p className="cr-note pr-off" role="status">Payments are not open yet. Everything below is free for now.</p>
      )}
      {notice && <p className="cr-notice" role="status"><Check size={14} aria-hidden="true" /> {notice}</p>}
      {error && <p className="cr-error" role="alert">{error}</p>}

      <section aria-label="Plans" className="pr-tiers">
        <article className="pr-tier" aria-labelledby="pr-tier-free">
          <h2 className="pr-tier-name" id="pr-tier-free">Free</h2>
          <p className="pr-tier-blurb">Try the course and the tools before you pay for anything.</p>
          <p className="pr-amount"><span className="pr-amount-num">₹0</span><span className="pr-amount-per">forever</span></p>
          <p className="pr-amount-sub">No card needed</p>
          <div className="pr-tier-cta">
            {!user
              ? <Link to="/login?next=/learn" className="btn-secondary pr-cta">Create a free account</Link>
              : <span className="btn-secondary pr-cta is-current" aria-disabled="true">{pro ? 'Included' : 'Your plan'}</span>}
          </div>
          <Features items={[
            { text: `First ${free.lessons} lessons, with labs and knowledge checks` },
            { text: 'The whole Mathematical Toolkit (Course 0)' },
            { text: `${free.projects} projects, including one research studio` },
            { text: 'Circuit Sandbox, unlimited in your browser' },
            { text: `${free.notes} research notebook notes` },
            codeRun && { text: `${codeRun.free_per_day} Compiler runs a day` },
            tutor && { text: `${tutor.free_per_day} tutor messages a day` },
            hw && { text: `${cat.hardware.free_per_day} real hardware run${cat.hardware.free_per_day === 1 ? '' : 's'} a day` },
            { text: 'Assessments and the weekly contest' },
            { text: '3D hardware labs', off: true },
          ]} />
        </article>

        <article className="pr-tier is-featured" aria-labelledby="pr-tier-pro">
          <p className="pr-badge">{pro ? 'Your plan' : 'Recommended'}</p>
          <h2 className="pr-tier-name" id="pr-tier-pro">Pro</h2>
          <p className="pr-tier-blurb">Every lesson, project and lab, with room to practise every day.</p>
          {plan && (
            <p className="pr-amount">
              {off > 0 && (
                <s className="pr-amount-was">
                  <span className="sr-only">Regular price </span>{rupees(plan.list_paise)}
                </s>
              )}
              <span className="pr-amount-num">{rupees(plan.amount_paise)}</span>
              <span className="pr-amount-per">{PLAN_LABELS[plan.key]?.per}</span>
            </p>
          )}
          {plan && (
            <p className="pr-amount-sub">
              {isYearly
                ? `${rupees(Math.round(plan.amount_paise / 1200) * 100)} a month, billed yearly.`
                : 'Billed monthly. Cancel any time.'}
              {off > 0 && ` Launch price, ${rupees(off)} off.`}
            </p>
          )}
          <div className="pr-tier-cta">{proCta()}</div>
          <Features items={[
            { text: 'Every lesson in every course' },
            { text: 'Every project and research studio' },
            { text: 'All three 3D hardware labs' },
            { text: `${free.notes_pro} research notebook notes` },
            codeRun && { text: `${codeRun.free_per_day_pro ?? 'Unlimited'} Compiler runs a day` },
            tutor && { text: tutor.free_per_day_pro == null ? 'Unlimited tutor messages, within hourly fair use' : `${tutor.free_per_day_pro} tutor messages a day` },
            hw && { text: `${cat.hardware.free_per_day_pro} real hardware runs a day` },
            { text: 'Cancel any time, keep Pro to the end of the period' },
          ]} />
        </article>

        <article className="pr-tier" aria-labelledby="pr-tier-credits">
          <h2 className="pr-tier-name" id="pr-tier-credits">Credits</h2>
          <p className="pr-tier-blurb">Stay on the free plan and unlock just the pieces you want.</p>
          <p className="pr-amount">
            {cheapestPack ? (
              <>
                <span className="pr-amount-from">from</span>
                <span className="pr-amount-num">{rupees(cheapestPack.amount_paise)}</span>
                <span className="pr-amount-per">one time</span>
              </>
            ) : <span className="pr-amount-num">Earned</span>}
          </p>
          <p className="pr-amount-sub">Pay once, no subscription</p>
          <div className="pr-tier-cta">
            <a href="#pr-packs" className="btn-secondary pr-cta">See credit packs</a>
          </div>
          <Features items={[
            ...unlocks.map(u => ({
              text: `${UNLOCKS[u.kind].title}: ${fmt(u.cost)} credits${u.access_days ? ` for ${u.access_days} days` : ', yours to keep'}`,
            })),
            { text: 'Pay for runs past the daily allowance' },
            { text: 'Earn 15 to 20 credits a day in the Daily Five' },
          ]} />
        </article>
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

      <section aria-labelledby="pr-packs" className="pr-section">
        <div className="pr-section-head">
          <h2 className="pr-h2" id="pr-packs">Credit packs</h2>
          <p className="pr-section-lede">
            Credits unlock courses, projects, labs and notes, pay for uses past the daily allowance,
            and buy the perks on the <Link to="/credits">Credits page</Link>.
            {mine && <> You have <strong className="pr-balance">{fmt(mine.balance)}</strong> credits.</>}
          </p>
        </div>
        <ul className="pr-packs">
          {packs.map(p => (
            <li key={p.key} className={`pr-pack${p === bestPack ? ' is-best' : ''}`}>
              {p === bestPack && <p className="pr-badge">Best value</p>}
              <p className="pr-pack-credits">{fmt(p.credits)}<span> credits</span></p>
              <p className="pr-pack-price">{rupees(p.amount_paise)}</p>
              <p className="pr-pack-rate">
                {rupees(Math.round(p.amount_paise / p.credits) * 100)} per 100 credits
              </p>
              {!user ? signIn('btn-secondary') : (
                <button type="button" className={`${p === bestPack ? 'btn-primary' : 'btn-secondary'} pr-cta`}
                  disabled={!cat.enabled || busy === p.key}
                  aria-label={busy === p.key ? undefined : `Buy ${fmt(p.credits)} credits for ${rupees(p.amount_paise)}`}
                  onClick={() => act(p.key, () => buyPack(p.key, user), `${p.credits} credits added.`)}>
                  {busy === p.key ? 'Opening checkout…' : 'Buy'}
                </button>
              )}
            </li>
          ))}
        </ul>
        <p className="pr-fine">
          Credits are the same credits contests pay out. They have no cash value, cannot be moved
          to another account and are not refunded once spent.
        </p>
      </section>

      {/* One comparison, every column kept at phone width: a table wider
          than the screen scrolls inside its own box instead. */}
      <section aria-labelledby="pr-compare" className="pr-section">
        <div className="pr-section-head">
          <h2 className="pr-h2" id="pr-compare">Compare plans</h2>
        </div>
        <div className="pr-table-wrap" tabIndex={0} role="region" aria-labelledby="pr-compare">
          <table className="cr-ledger pr-meters">
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Feature</span></th>
                <th scope="col" className="cr-num">Free</th>
                <th scope="col" className="cr-num pr-col-pro">Pro</th>
                {mine && <th scope="col" className="cr-num">Used today</th>}
              </tr>
            </thead>
            <tbody>
              <tr className="pr-group"><th scope="rowgroup" colSpan={mine ? 4 : 3}>Content</th></tr>
              <tr><th scope="row"><strong>Lessons</strong><span className="pr-where">Knowledge checks, labs and your progress</span></th>
                <Cell>First {free.lessons}, and Course 0</Cell><Cell>All</Cell>{mine && <Cell />}</tr>
              <tr><th scope="row"><strong>Projects</strong><span className="pr-where">Two in each stage, one research studio</span></th>
                <Cell>{free.projects}</Cell><Cell>All</Cell>{mine && <Cell />}</tr>
              <tr><th scope="row"><strong>3D hardware labs</strong><span className="pr-where">Superconducting, trapped ion, neutral atom</span></th>
                <Cell /><Cell>All 3</Cell>{mine && <Cell />}</tr>
              <tr><th scope="row"><strong>Research notebook</strong><span className="pr-where">Notes you can keep at once</span></th>
                <Cell>{free.notes}</Cell><Cell>{free.notes_pro}</Cell>{mine && <Cell />}</tr>
              <tr><th scope="row"><strong>Assessments and contests</strong><span className="pr-where">Practice tests, challenges, the weekly contest</span></th>
                <Cell>Open</Cell><Cell>Open</Cell>{mine && <Cell />}</tr>

              <tr className="pr-group"><th scope="rowgroup" colSpan={mine ? 4 : 3}>Free every day, then credits</th></tr>
              {cat.meters.filter(m => METERS[m.tool]).map(m => (
                <tr key={m.tool}>
                  <th scope="row">
                    <strong>{METERS[m.tool].title}</strong>
                    <span className="pr-where">{METERS[m.tool].where}. Then {m.cost} credit{m.cost === 1 ? '' : 's'} each.</span>
                  </th>
                  <Cell>{m.free_per_day}</Cell>
                  <Cell>{m.free_per_day_pro ?? 'Unlimited'}</Cell>
                  {mine && <Cell>{mine.usage?.[m.tool] || 0}</Cell>}
                </tr>
              ))}
              {hw && (
                <tr>
                  <th scope="row">
                    <strong>Real hardware runs</strong>
                    <span className="pr-where">
                      IBM quantum devices, from the sandbox.{cat.hardware.cost ? ` Then ${cat.hardware.cost} credits each.` : ''}
                    </span>
                  </th>
                  <Cell>{cat.hardware.free_per_day}</Cell>
                  <Cell>{cat.hardware.free_per_day_pro}</Cell>
                  {mine && <Cell />}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="pr-faq" className="pr-section">
        <div className="pr-section-head">
          <h2 className="pr-h2" id="pr-faq">Questions</h2>
        </div>
        <div className="pr-faq">
          <details>
            <summary>Can I cancel Pro?</summary>
            <p>Yes, any time from this page. Pro does not renew, and you keep it until the end of the period you paid for.</p>
          </details>
          <details>
            <summary>How long does an unlock last?</summary>
            <p>A course opens for {courseDays} days, and unlocking it again adds another {courseDays} on top of what is left. Projects, 3D labs and notebook notes are yours to keep, with or without Pro. Courses unlocked before October 21, 2026 stay open for good. Open a course in <Link to="/learn">Learn</Link>, or a locked project or 3D lab, and choose Unlock.</p>
          </details>
          <details>
            <summary>How do I earn credits without paying?</summary>
            <p>Clear your Daily Five to earn 15 to 20 credits, more for each answer you get right, or 30 to 40 with the Daily Ten perk. The weekly contest pays credits too.</p>
          </details>
          <details>
            <summary>How do I pay?</summary>
            <p>Checkout is through Razorpay, on a secure page it opens over this one. Prices are in Indian rupees.</p>
          </details>
          <details>
            <summary>Is the Circuit Sandbox free?</summary>
            <p>Yes. It runs in your browser, so it has no daily limit on any plan.</p>
          </details>
        </div>
      </section>
    </div>
  )
}
