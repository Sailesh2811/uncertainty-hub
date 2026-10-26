import { useMemo, useState } from 'react'
import { preferenceMatrix, subsample, topItems } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a small preference matrix: 24 users, 15 items, 3 tastes.
 *
 * Each row is a user, each column an item, darker is a stronger preference.
 * "Half observed" hides each entry with probability one half, the way a real
 * service only sees some ratings. The chosen user's row is outlined, and the
 * readout compares the five items their taste likes with the five best items
 * the user has actually rated.
 */

const USERS = 24
const ITEMS = 15
const CELL = 14
const L = 30
const T = 18

export default function DeqPreferenceMatrix() {
  const [user, setUser] = useState(20)
  const [observed, setObserved] = useState(false)
  const { T: full, taste } = useMemo(() => preferenceMatrix({ users: USERS, items: ITEMS, rank: 3, noise: 0, seed: 5 }), [])
  const seen = useMemo(() => subsample(full, 0.5, 6), [full])
  const shown = observed ? seen : full
  const max = Math.max(...full.flat())
  const exact = topItems(full[user]).map((j) => j + 1).sort((a, b) => a - b)
  const rated = seen[user].filter((x) => x > 0).length
  const ratedLiked = topItems(full[user]).filter((j) => seen[user][j] > 0).length
  const W = L + ITEMS * CELL + 6
  const H = T + USERS * CELL + 6

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="What the service sees">
          {[[false, 'Every preference'], [true, 'Half observed']].map(([v, label]) => (
            <button key={label} type="button" className={`fig-dm-chip${v === observed ? ' is-on' : ''}`} aria-pressed={v === observed} onClick={() => setObserved(v)}>
              {label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>User</span>
          <input type="range" min="0" max={USERS - 1} step="1" value={user} onChange={(e) => setUser(Number(e.target.value))}
            aria-label="User" aria-valuetext={String(user + 1)} />
          <b>{user + 1}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '17rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`A ${USERS} by ${ITEMS} preference matrix with three tastes. User ${user + 1} has taste ${taste[user] + 1}.`}>
        <text x={L} y={11} fontSize="8" fill="var(--text-muted)">items 1 to {ITEMS}</text>
        <text x={4} y={T + 8} fontSize="8" fill="var(--text-muted)">users</text>
        {shown.map((row, i) => row.map((x, j) => {
          const hidden = observed && x === 0
          return (
            <rect key={`${i}-${j}`} x={L + j * CELL} y={T + i * CELL} width={CELL - 1} height={CELL - 1}
              fill={hidden ? 'none' : 'var(--ch-accent)'} fillOpacity={hidden ? 0 : Math.min(1, 0.06 + x / max)}
              stroke={hidden ? 'var(--border)' : 'none'} strokeWidth="0.6" />
          )
        }))}
        <rect x={L - 1.5} y={T + user * CELL - 1.5} width={ITEMS * CELL + 2} height={CELL + 2} fill="none" stroke="var(--signal)" strokeWidth="1.5" />
      </svg>

      <p className="fig-dm-readout">
        <span>Taste of user {user + 1}: <b>{taste[user] + 1}</b></span>
        <span>Items this taste likes: <b>{exact.join(', ')}</b></span>
        {observed && <span>Rated by this user: <b>{rated}</b> of {ITEMS}, of which <b>{ratedLiked}</b> of the five liked</span>}
      </p>
      <SettledReadout text={`User ${user + 1}, taste ${taste[user] + 1}. Liked items ${exact.join(', ')}.${observed ? ` The user rated ${rated} items, ${ratedLiked} of the five liked.` : ''}`} />
    </div>
  )
}
