// /credits: the balance, how credits are earned, what they buy, and the
// history. The server owns every number here; this page only asks and draws.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Lock } from 'lucide-react'
import { getCredits, unlockPerk, PERKS, REASONS } from '../lib/credits.js'
import { getEntitlements } from '../lib/entitlements.js'
import { openReview } from '../lib/reviewDialog.js'
import { friendlyError } from '../lib/apiError.js'
import { COURSES } from '../lib/courses.js'
import { labForKey } from '../lib/hardwareLabs.js'
import { PROJECT_SEO } from '../lib/seo.js'
import { fetchMyContests } from '../lib/contests.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { useConfirm } from '../components/admin/useConfirm.jsx'
import './Credits.css'

// What a content unlock's ref names: `<kind>-<item>` (0017), and since 0019
// `<kind>-<item>-<n>` for the nth purchase of a timed course (an extension).
function contentLabel(ref) {
  if (ref.startsWith('note-slot-')) return 'Notebook note slot'
  if (ref.startsWith('course-')) {
    const [, key, n] = /^course-(.+?)(?:-(\d+))?$/.exec(ref) || []
    const c = COURSES.find(x => x.key === key)
    if (!c) return 'A course'
    return `${c.code === 'Elective' ? 'Elective' : c.code}: ${c.title}${n ? ' (extended)' : ''}`
  }
  if (ref.startsWith('project-')) return PROJECT_SEO[ref.slice(8)]?.title || 'A project'
  if (ref.startsWith('lab-')) {
    const lab = labForKey(ref.slice(4))
    return lab ? `${lab.name} 3D lab` : 'A 3D lab'
  }
  return 'Content'
}

// A contest slug in words, for a payout row whose contest is not in the
// caller's list (deleted, or the list did not load): "weekly-2026-10" reads
// "Weekly 2026 10".
function humaniseSlug(slug) {
  const words = String(slug).split(/[-_]+/).filter(Boolean).join(' ')
  return words ? words[0].toUpperCase() + words.slice(1) : 'A contest'
}

// What a ledger row's ref names, in words. Refs are written by the server:
// a perk key, a hardware job uuid, `order-<n>` for a purchase,
// `<tool>-<yyyymmdd>-<n>` for a metered use (0015), `<kind>-<item>` for a
// content unlock and `review-<yyyymmdd>` for a daily review reward (0017).
function ledgerLabel(row, contestTitles) {
  const ref = String(row.ref_id || '')
  if (row.reason === 'contest_payout') return contestTitles[ref] || humaniseSlug(ref)
  if (PERKS[ref]) return PERKS[ref].title
  if (row.reason === 'content_unlock') return contentLabel(ref)
  if (row.reason === 'review_reward') {
    const m = /^review-(\d{4})(\d{2})(\d{2})$/.exec(ref)
    return m
      ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })
      : 'Daily Five'
  }
  if (ref.length === 36) return 'Real hardware run'
  if (row.reason === 'purchase') return 'Credit pack'
  if (row.reason === 'tool_use') return ref.startsWith('tutor-') ? 'Tutor message' : 'Code run'
  return ref
}

const UNLOCK_ROWS = [
  { kind: 'course', title: 'A course', copy: 'Every lesson in one course, for 90 days.', to: '/learn', cta: 'Browse courses' },
  { kind: 'project', title: 'A project', copy: 'One guided project and its workspace.', to: '/projects', cta: 'Browse projects' },
  { kind: 'lab', title: 'A 3D hardware lab', copy: 'One of the walk-through hardware models.', to: '/labs', cta: 'Browse labs' },
  { kind: 'note-slot', title: 'A notebook note slot', copy: 'Room for one more live note in the notebook.', to: '/notebook', cta: 'Open the notebook' },
]

export default function Credits() {
  const [state, setState] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState(null)
  const [ent, setEnt] = useState(null)
  const [entFailed, setEntFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [contestTitles, setContestTitles] = useState({})
  const [confirmDialog, confirm] = useConfirm()

  useEffect(() => {
    let alive = true
    getCredits()
      .then(s => { if (alive) { setState(s); setLoadError(null) } })
      .catch(e => { if (alive) setLoadError(friendlyError(e, 'Your credits did not load. Your balance is safe; try again.')) })
    getEntitlements()
      .then(e => { if (alive) { setEnt(e); setEntFailed(false) } })
      .catch(() => { if (alive) setEntFailed(true) })
    return () => { alive = false }
  }, [attempt])

  // A payout's ref is the contest slug (0012). The titles come from the
  // caller's own contest list, fetched only when there is a payout to name;
  // a failure leaves the humanised slug, which is still readable.
  const hasPayout = Boolean(state?.ledger?.some(r => r.reason === 'contest_payout'))
  useEffect(() => {
    if (!hasPayout) return undefined
    let alive = true
    fetchMyContests()
      .then(res => {
        if (!alive) return
        const titles = {}
        for (const c of res?.contests || []) titles[c.slug] = c.title
        setContestTitles(titles)
      })
      .catch(() => {})
    return () => { alive = false }
  }, [hasPayout])

  const retry = useCallback(() => {
    setLoadError(null); setState(null); setEntFailed(false); setAttempt(n => n + 1)
  }, [])

  async function buy(perk) {
    const key = perk.key
    const title = PERKS[key]?.title || key
    const after = state.balance - perk.cost
    const ok = await confirm({
      title: `Unlock ${title}?`,
      body: `This spends ${perk.cost.toLocaleString()} credits and leaves you ${after.toLocaleString()}. A perk is yours for good and cannot be refunded.`,
      confirmLabel: `Spend ${perk.cost.toLocaleString()} credits`,
    })
    if (!ok) return
    setBusy(key); setNotice(null); setError(null)
    try {
      await unlockPerk(key)
      setState(await getCredits())
      setNotice(`${PERKS[key]?.title || key} unlocked.`)
    } catch (e) {
      setError(friendlyError(e, 'That did not unlock, and no credits were spent. Try again.'))
    } finally {
      setBusy(null)
    }
  }

  if (loadError && !state) {
    return (
      <div className="cr-page">
        <h1 className="cr-h1">Credits</h1>
        <StatusMessage kind="error" onRetry={retry}>{loadError}</StatusMessage>
      </div>
    )
  }
  if (!state) {
    return (
      <div className="cr-page">
        <h1 className="cr-h1">Credits</h1>
        <StatusMessage kind="loading">Loading your credits.</StatusMessage>
      </div>
    )
  }

  const perks = state.perks.filter(p => PERKS[p.key])
  // Buying and content unlocks exist only while billing is on (0015, 0017).
  const billingOn = Boolean(ent?.paywall)
  const prices = ent?.prices || {}
  const unlockRows = UNLOCK_ROWS.filter(r => Number.isFinite(prices[r.kind]))

  return (
    <div className="cr-page">
      <header className="cr-head">
        <h1 className="cr-h1">Credits</h1>
        <p className="cr-balance">
          <span className="cr-balance-num">{state.balance.toLocaleString()}</span>
          <span className="cr-balance-cap">{state.balance === 1 ? 'credit' : 'credits'} to spend</span>
        </p>
        <ul className="cr-earn" aria-label="How credits are earned">
          <li><strong>Daily Five:</strong> clearing it pays once a day, 15 for each question answered and 5 more for each one right, so 75 to 100.</li>
          <li><strong>Daily Ten:</strong> with that perk the review asks ten, so a cleared day pays 150 to 200.</li>
          <li><strong>Weekly contests:</strong> first place 100, second and third 60, the rest of the top ten 30, and 10 for finishing with half or more right.</li>
        </ul>
        <p className="cr-lede">Credits have no cash value and cannot be given to another account.</p>
        <div className="cr-links">
          <button type="button" className="btn-secondary btn-sm" onClick={openReview} aria-haspopup="dialog">
            Start the Daily Five
          </button>
          <Link to="/assessment?mode=contests" className="btn-quiet btn-sm">Open the contests</Link>
          {billingOn && <Link to="/pricing" className="btn-quiet btn-sm">Buy credits or go Pro</Link>}
        </div>
      </header>

      {confirmDialog}
      {notice && <p className="cr-notice" role="status"><Check size={14} aria-hidden="true" /> {notice}</p>}
      {error && <p className="cr-error" role="alert">{error}</p>}

      <section aria-labelledby="cr-perks-title">
        <h2 id="cr-perks-title" className="cr-section-title">Perks</h2>
        <ul className="cr-rows">
          {perks.map(p => {
            const meta = PERKS[p.key]
            const can = !p.owned && state.balance >= p.cost
            const short = p.cost - state.balance
            return (
              <li key={p.key} className={`cr-row ${p.owned ? 'is-owned' : ''}`}>
                <div className="cr-row-body">
                  <span className="cr-row-title">{meta.title}</span>
                  <span className="cr-row-copy">{meta.copy}</span>
                </div>
                <div className="cr-row-side">
                  <span className="cr-row-cost">{p.cost.toLocaleString()} credits</span>
                  {p.owned
                    ? <span className="cr-row-owned"><Check size={14} aria-hidden="true" /> Yours</span>
                    : can
                      ? (
                        <button type="button" className="btn-primary btn-sm" disabled={busy === p.key} onClick={() => buy(p)}>
                          {busy === p.key ? 'Unlocking' : 'Unlock'}
                          <span className="sr-only"> {meta.title}</span>
                        </button>
                      )
                      : <span className="cr-row-short"><Lock size={13} aria-hidden="true" /> {short.toLocaleString()} more needed</span>}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {entFailed && (
        <section aria-labelledby="cr-content-title">
          <h2 id="cr-content-title" className="cr-section-title">Unlock content</h2>
          <StatusMessage kind="error" onRetry={retry}>Content prices did not load. Try again.</StatusMessage>
        </section>
      )}
      {!entFailed && unlockRows.length > 0 && !ent?.all_access && (
        <section aria-labelledby="cr-content-title">
          <h2 id="cr-content-title" className="cr-section-title">Unlock content</h2>
          <p className="cr-section-lede">Without Pro, credits open content one piece at a time. You unlock it from the locked page itself.</p>
          <ul className="cr-rows">
            {unlockRows.map(r => (
              <li key={r.kind} className="cr-row">
                <div className="cr-row-body">
                  <span className="cr-row-title">{r.title}</span>
                  <span className="cr-row-copy">{r.copy}</span>
                </div>
                <div className="cr-row-side">
                  <span className="cr-row-cost">{prices[r.kind].toLocaleString()} credits</span>
                  <Link to={r.to} className="cr-row-link">{r.cta}</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="cr-history-title">
        <h2 id="cr-history-title" className="cr-section-title">History</h2>
        {state.ledger.length === 0
          ? (
            <StatusMessage kind="empty" title="Nothing yet">
              Clear the Daily Five or place in a weekly contest, and the credits appear here.
            </StatusMessage>
          )
          : (
            <table className="cr-ledger">
              <caption className="cr-caption">Your most recent movements, up to 50.</caption>
              <thead><tr><th scope="col">When</th><th scope="col">What</th><th scope="col" className="cr-num">Credits</th></tr></thead>
              <tbody>
                {state.ledger.map((row, i) => (
                  <tr key={`${row.created_at}-${row.ref_id}-${i}`}>
                    <td>{new Date(row.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</td>
                    <td>{REASONS[row.reason] || row.reason}: {ledgerLabel(row, contestTitles)}</td>
                    <td className={`cr-num ${row.amount > 0 ? 'is-plus' : 'is-minus'}`}>{row.amount > 0 ? '+' : ''}{row.amount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </section>
    </div>
  )
}
