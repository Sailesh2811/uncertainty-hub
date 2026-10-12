// /credits: what you have earned in contests and what it buys. The server owns
// every number here; this page only asks and draws.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coins, Check, Lock, Trophy } from 'lucide-react'
import { getCredits, unlockPerk, PERKS, REASONS } from '../lib/credits.js'
import './Credits.css'

// What a ledger row's ref names, in words. Refs are written by the server:
// a perk key, a hardware job uuid, `order-<n>` for a purchase, and
// `<tool>-<yyyymmdd>-<n>` for a metered use (0015).
function ledgerLabel(row) {
  if (PERKS[row.ref_id]) return PERKS[row.ref_id].title
  if (row.ref_id.length === 36) return 'Real hardware run'
  if (row.reason === 'purchase') return 'Credit pack'
  if (row.reason === 'tool_use') return row.ref_id.startsWith('tutor-') ? 'Tutor message' : 'Code run'
  return row.ref_id
}

export default function Credits() {
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    let alive = true
    getCredits().then(s => { if (alive) setState(s) }).catch(e => { if (alive) setError(e?.response?.data?.detail || e.message) })
    return () => { alive = false }
  }, [])

  async function buy(key) {
    setBusy(key); setNotice(null); setError(null)
    try {
      await unlockPerk(key)
      setState(await getCredits())
      setNotice(`${PERKS[key]?.title || key} unlocked.`)
    } catch (e) {
      setError(e?.response?.data?.detail || e.message)
    } finally {
      setBusy(null)
    }
  }

  if (error && !state) return <div className="cr-page"><p className="cr-note" role="alert">Could not load your credits: {error}</p></div>
  if (!state) return <div className="cr-page"><p className="cr-note">Loading your credits…</p></div>

  const perks = state.perks.filter(p => PERKS[p.key])

  return (
    <div className="cr-page">
      <header className="cr-head">
        <p className="section-eyebrow">Credits</p>
        <div className="cr-balance">
          <Coins size={28} aria-hidden="true" />
          <span className="cr-balance-num">{state.balance}</span>
          <span className="cr-balance-cap">credits</span>
        </div>
        <p className="cr-lede">
          Credits are won in contests or bought on the Pricing page. First place earns 100, second and third 60, the rest of the top ten 30,
          and anyone who finishes with half or more right earns 10. Spend them here. Credits have no cash value
          and cannot be given to another account.
        </p>
        <Link to="/assessment" className="cr-link"><Trophy size={14} /> Open the contests</Link>
        {' '}<Link to="/pricing" className="cr-link"><Coins size={14} /> Buy credits or go Pro</Link>
      </header>

      {notice && <p className="cr-notice" role="status"><Check size={14} /> {notice}</p>}
      {error && <p className="cr-error" role="alert">{error}</p>}

      <section aria-label="Perks">
        <h2 className="cr-h2">What credits buy</h2>
        <ul className="cr-perks">
          {perks.map(p => {
            const meta = PERKS[p.key]
            const can = !p.owned && state.balance >= p.cost
            return (
              <li key={p.key} className={`cr-perk ${p.owned ? 'is-owned' : ''}`}>
                <div className="cr-perk-body">
                  <span className="cr-perk-title">{meta.title}</span>
                  <span className="cr-perk-copy">{meta.copy}</span>
                </div>
                <div className="cr-perk-side">
                  <span className="cr-perk-cost">{p.cost} credits</span>
                  {p.owned
                    ? <span className="cr-perk-owned"><Check size={14} /> Yours</span>
                    : (
                      <button type="button" className="cr-buy" disabled={!can || busy === p.key} onClick={() => buy(p.key)}>
                        {can ? (busy === p.key ? 'Unlocking…' : 'Unlock') : <><Lock size={13} /> Need {p.cost - state.balance} more</>}
                      </button>
                    )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label="History">
        <h2 className="cr-h2">History</h2>
        {state.ledger.length === 0
          ? <p className="cr-note">Nothing yet. Place in a weekly contest and it appears here.</p>
          : (
            <table className="cr-ledger">
              <thead><tr><th>When</th><th>What</th><th className="cr-num">Credits</th></tr></thead>
              <tbody>
                {state.ledger.map((row, i) => (
                  <tr key={i}>
                    <td>{new Date(row.created_at).toLocaleDateString()}</td>
                    <td>{REASONS[row.reason] || row.reason}: {ledgerLabel(row)}</td>
                    <td className={`cr-num ${row.amount > 0 ? 'is-plus' : 'is-minus'}`}>{row.amount > 0 ? '+' : ''}{row.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </section>
    </div>
  )
}
