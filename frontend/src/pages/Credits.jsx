// /credits: the balance, how credits are earned, what they buy, and the
// history. The server owns every number here; this page only asks and draws.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BookOpen, CalendarCheck, Check, Coins, Cpu, FlaskConical, Hammer,
  Lock, MessageCircle, NotebookPen, ShoppingBag, Sparkles, Terminal, Trophy, Unlock,
} from 'lucide-react'
import { getCredits, unlockPerk, PERKS, REASONS } from '../lib/credits.js'
import { getEntitlements } from '../lib/entitlements.js'
import { openReview } from '../lib/reviewDialog.js'
import { friendlyError } from '../lib/apiError.js'
import { COURSES } from '../lib/courses.js'
import { labForKey } from '../lib/hardwareLabs.js'
import { PROJECT_SEO } from '../lib/seo.js'
import { fetchMyContests } from '../lib/contests.js'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import FilterChips from '../components/FilterChips.jsx'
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
    return `${c.title}${n ? ' (extended)' : ''}`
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
  { kind: 'course', icon: BookOpen, title: 'A course', copy: 'Every lesson in one course, for 90 days.', to: '/learn', cta: 'Browse courses' },
  { kind: 'project', icon: Hammer, title: 'A project', copy: 'One guided project and its workspace.', to: '/projects', cta: 'Browse projects' },
  { kind: 'lab', icon: FlaskConical, title: 'A 3D hardware lab', copy: 'One of the walk-through hardware models.', to: '/labs', cta: 'Browse labs' },
  { kind: 'note-slot', icon: NotebookPen, title: 'A notebook note slot', copy: 'Room for one more live note in the notebook.', to: '/notebook', cta: 'Open the notebook' },
]

// An icon per kind of ledger row, so the history can be scanned by shape.
function ledgerIcon(row) {
  const ref = String(row.ref_id || '')
  if (row.reason === 'contest_payout') return Trophy
  if (row.reason === 'review_reward') return CalendarCheck
  if (row.reason === 'purchase') return ShoppingBag
  if (ref.length === 36) return Cpu
  if (row.reason === 'tool_use') return ref.startsWith('tutor-') ? MessageCircle : Terminal
  return Unlock
}

const HISTORY_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'in', label: 'Earned' },
  { key: 'out', label: 'Spent' },
]

// The minus sign (U+2212), not a hyphen: it lines up with the plus.
const MINUS = '\u2212'
const fmt = (n) => Math.abs(n).toLocaleString()
const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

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
  const [historyShow, setHistoryShow] = useState('all')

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

  const totals = useMemo(() => {
    let earned = 0
    let spent = 0
    for (const r of state?.ledger || []) {
      if (r.amount > 0) earned += r.amount
      else spent -= r.amount
    }
    return { earned, spent }
  }, [state])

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

  const history = state.ledger.filter((r) =>
    historyShow === 'all' || (historyShow === 'in' ? r.amount > 0 : r.amount < 0),
  )

  return (
    <div className="cr-page">
      <h1 className="cr-h1">Credits</h1>

      {/* ── The wallet ── */}
      <section className="cr-wallet" aria-label="Your balance">
        <div className="cr-wallet-main">
          <p className="cr-wallet-cap">
            <Coins size={16} aria-hidden="true" /> Balance
          </p>
          <p className="cr-wallet-num">
            {state.balance.toLocaleString()}
            <span className="cr-wallet-unit">{state.balance === 1 ? 'credit' : 'credits'}</span>
          </p>
          <p className="cr-wallet-note">No cash value, and they stay on this account.</p>
        </div>
        {state.ledger.length > 0 && (
          <div className="cr-wallet-side">
            <dl className="cr-wallet-stats">
              <div>
                <dt>Earned</dt>
                <dd>+{fmt(totals.earned)}</dd>
              </div>
              <div>
                <dt>Spent</dt>
                <dd>{totals.spent ? `${MINUS}${fmt(totals.spent)}` : '0'}</dd>
              </div>
            </dl>
            <p className="cr-wallet-stats-note">Across the history below</p>
          </div>
        )}
      </section>

      {confirmDialog}
      {notice && <p className="cr-notice" role="status"><Check size={14} aria-hidden="true" /> {notice}</p>}
      {error && <p className="cr-error" role="alert">{error}</p>}

      {/* ── Earn ── */}
      <section aria-labelledby="cr-earn-title">
        <h2 id="cr-earn-title" className="cr-section-title">Earn credits</h2>
        <ul className="cr-cards">
          <li className="cr-card">
            <span className="cr-card-top">
              <span className="cr-card-icon" aria-hidden="true"><Sparkles size={18} /></span>
              <span className="cr-card-amount">15 to 20 a day</span>
            </span>
            <h3 className="cr-card-title">Daily Five</h3>
            <p className="cr-card-copy">
              Clear today&apos;s review: 3 for each question answered and 1 more for each one right.
              With the Daily Ten perk a cleared day pays 30 to 40.
            </p>
            <button type="button" className="btn-secondary btn-sm cr-card-action" onClick={openReview} aria-haspopup="dialog">
              Start the Daily Five
            </button>
          </li>
          <li className="cr-card">
            <span className="cr-card-top">
              <span className="cr-card-icon" aria-hidden="true"><Trophy size={18} /></span>
              <span className="cr-card-amount">Up to 100 a week</span>
            </span>
            <h3 className="cr-card-title">Weekly contests</h3>
            <p className="cr-card-copy">
              First place 100, second and third 60, the rest of the top ten 30, and 10 for
              finishing with half or more right.
            </p>
            <Link to="/assessment?mode=contests" className="btn-secondary btn-sm cr-card-action">Open the contests</Link>
          </li>
          {billingOn && (
            <li className="cr-card">
              <span className="cr-card-top">
                <span className="cr-card-icon" aria-hidden="true"><ShoppingBag size={18} /></span>
                <span className="cr-card-amount">Any time</span>
              </span>
              <h3 className="cr-card-title">Buy a pack</h3>
              <p className="cr-card-copy">
                Top up with a credit pack, or go Pro to open everything without spending credits.
              </p>
              <Link to="/pricing" className="btn-secondary btn-sm cr-card-action">See packs and Pro</Link>
            </li>
          )}
        </ul>
      </section>

      {/* ── Perks ── */}
      {perks.length > 0 && (
        <section aria-labelledby="cr-perks-title">
          <h2 id="cr-perks-title" className="cr-section-title">Perks</h2>
          <p className="cr-section-lede">Yours for good once unlocked.</p>
          <ul className="cr-cards">
            {perks.map(p => {
              const meta = PERKS[p.key]
              const can = !p.owned && state.balance >= p.cost
              const short = p.cost - state.balance
              const share = Math.min(1, Math.max(0, state.balance / p.cost))
              return (
                <li key={p.key} className={`cr-card${p.owned ? ' is-owned' : ''}`}>
                  <span className="cr-card-top">
                    <span className="cr-card-amount">{p.cost.toLocaleString()} credits</span>
                  </span>
                  <h3 className="cr-card-title">{meta.title}</h3>
                  <p className="cr-card-copy">{meta.copy}</p>
                  <div className="cr-card-foot">
                    {p.owned
                      ? <span className="cr-owned"><Check size={14} aria-hidden="true" /> Yours</span>
                      : can
                        ? (
                          <button type="button" className="btn-primary btn-sm" disabled={busy === p.key} onClick={() => buy(p)}>
                            {busy === p.key ? 'Unlocking' : 'Unlock'}
                            <span className="sr-only"> {meta.title}</span>
                          </button>
                        )
                        : (
                          <div className="cr-progress">
                            <div
                              className="cr-meter"
                              role="progressbar"
                              aria-label={`Progress toward ${meta.title}`}
                              aria-valuemin={0}
                              aria-valuemax={p.cost}
                              aria-valuenow={Math.min(state.balance, p.cost)}
                            >
                              <span style={{ transform: `scaleX(${share})` }} />
                            </div>
                            <span className="cr-short"><Lock size={13} aria-hidden="true" /> {short.toLocaleString()} more needed</span>
                          </div>
                        )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* ── Unlock content ── */}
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
          <ul className="cr-cards cr-cards--four">
            {unlockRows.map(r => {
              const Icon = r.icon
              return (
                <li key={r.kind} className="cr-card">
                  <span className="cr-card-top">
                    <span className="cr-card-icon" aria-hidden="true"><Icon size={18} /></span>
                    <span className="cr-card-amount">{prices[r.kind].toLocaleString()} credits</span>
                  </span>
                  <h3 className="cr-card-title">{r.title}</h3>
                  <p className="cr-card-copy">{r.copy}</p>
                  <Link to={r.to} className="redirect-link cr-card-link">
                    {r.cta} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* ── History ── */}
      <section aria-labelledby="cr-history-title">
        <h2 id="cr-history-title" className="cr-section-title">History</h2>
        {state.ledger.length === 0
          ? (
            <StatusMessage kind="empty" title="Nothing yet">
              Clear the Daily Five or place in a weekly contest, and the credits appear here.
            </StatusMessage>
          )
          : (
            <>
              <div className="cr-history-head">
                <FilterChips
                  className="cr-history-filter"
                  label="Show history"
                  value={historyShow}
                  onChange={setHistoryShow}
                  options={HISTORY_FILTERS}
                />
                <p className="cr-caption">Your most recent movements, up to 50.</p>
              </div>
              {history.length === 0
                ? <p className="cr-history-empty">Nothing {historyShow === 'in' ? 'earned' : 'spent'} in this history.</p>
                : (
                  <ul className="cr-history">
                    {history.map((row, i) => {
                      const Icon = ledgerIcon(row)
                      const plus = row.amount > 0
                      return (
                        <li key={`${row.created_at}-${row.ref_id}-${i}`} className="cr-history-row">
                          <span className={`cr-history-icon${plus ? ' is-plus' : ''}`} aria-hidden="true"><Icon size={16} /></span>
                          <span className="cr-history-what">
                            <span className="cr-history-label">{ledgerLabel(row, contestTitles)}</span>
                            <span className="cr-history-meta">{REASONS[row.reason] || row.reason} · {day(row.created_at)}</span>
                          </span>
                          <span className={`cr-history-amount ${plus ? 'is-plus' : 'is-minus'}`}>
                            <span className="sr-only">{plus ? 'earned ' : 'spent '}</span>
                            {plus ? '+' : MINUS}{fmt(row.amount)}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
            </>
          )}
      </section>
    </div>
  )
}
