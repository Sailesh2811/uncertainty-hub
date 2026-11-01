import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { countSpread, parseSeedCounts } from '../../../lib/programming/qasm.js'
import LISTINGS from '../../../lib/programming/qasmListings.json'

/**
 * Fig. — three seeds, one fair coin: how far a count of 1,000 shots wanders.
 *
 * The dots are the counts of 0 from shots_noise.py, three runs of H then
 * measure at 1,000 shots with seeds 1, 2 and 3 (read from the listing the
 * backend test re-runs). The dashed line is the expected 500 and the band is
 * 500 plus or minus two spreads, √(N p (1 − p)) = 15.8 at N = 1,000. Choose a
 * band width to see one, two or three spreads.
 */

const SEED_COUNTS = parseSeedCounts(LISTINGS.shots_noise.output)

const N = 1000
const W = 300
const H = 150
const LO = 420
const HI = 580
const sx = (v) => 40 + ((W - 60) * (v - LO)) / (HI - LO)

export default function QkShots() {
  const [k, setK] = useState(2)
  const s = countSpread(0.5, N)
  const lo = 500 - k * s
  const hi = 500 + k * s
  const inside = SEED_COUNTS.filter((r) => r.count >= lo && r.count <= hi).length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Band width">
        {[1, 2, 3].map((v) => (
          <button key={v} type="button" className={`fig-dm-chip${k === v ? ' is-on' : ''}`} aria-pressed={k === v} onClick={() => setK(v)}>
            ±{v} spread{v > 1 ? 's' : ''}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Counts of 0 in three runs of 1,000 shots: ${SEED_COUNTS.map((r) => r.count).join(', ')}. Band from ${lo.toFixed(0)} to ${hi.toFixed(0)}.`}>
        <rect x={sx(lo)} y="16" width={sx(hi) - sx(lo)} height={H - 52} fill="var(--signal)" opacity="0.12" />
        <line x1={sx(500)} y1="12" x2={sx(500)} y2={H - 32} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <line x1="40" y1={H - 32} x2={W - 20} y2={H - 32} stroke="var(--border-strong)" />
        {[440, 470, 500, 530, 560].map((t) => (
          <g key={t}>
            <line x1={sx(t)} y1={H - 35} x2={sx(t)} y2={H - 29} stroke="var(--border-strong)" />
            <text x={sx(t)} y={H - 16} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
          </g>
        ))}
        {SEED_COUNTS.map((r, i) => {
          const y = 32 + i * 30
          return (
            <g key={r.seed}>
              <text x="8" y={y + 3} fontSize="10" fill="var(--text-muted)" fontFamily="var(--font-mono)">seed {r.seed}</text>
              <circle cx={sx(r.count)} cy={y} r="5" fill="var(--signal)" />
              <text x={sx(r.count) + 9} y={y + 3} fontSize="10" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{r.count}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Spread at 1,000 shots: <b>{s.toFixed(1)}</b></span>
        <span>Band: <b>{lo.toFixed(0)} to {hi.toFixed(0)}</b></span>
        <span>Runs inside: <b>{inside} of {SEED_COUNTS.length}</b></span>
      </p>
      <SettledReadout text={`Band of ${k} spreads, ${lo.toFixed(0)} to ${hi.toFixed(0)}: ${inside} of 3 runs inside.`} />
    </div>
  )
}
