import { useState } from 'react'
import { correlator } from '../../../lib/quantum/bellInequality.js'
import { densityOf, PAIRS, seededRng } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - BBM92 round by round.
 *
 * A source in the middle sends one half of Φ+ to Alice and one to Bob. Each
 * picks Z (0°) or X (90°) at random and measures. Outcomes are drawn from
 * P(same) = (1 + E)/2 with E = cos(a − b) from bellInequality.js, so matching
 * bases always agree and mismatched bases agree half the time. The table
 * lists twelve rounds and marks the ones kept after sifting.
 */

const bell = densityOf(PAIRS['Φ+'])
const ANGLE = { Z: 0, X: 90 }
const N = 12

function rounds(seed) {
  const rng = seededRng(seed)
  return Array.from({ length: N }, () => {
    const ba = rng() < 0.5 ? 'Z' : 'X'
    const bb = rng() < 0.5 ? 'Z' : 'X'
    const xa = rng() < 0.5 ? 0 : 1
    const same = rng() < (1 + correlator(bell, ANGLE[ba], ANGLE[bb])) / 2
    return { ba, bb, xa, xb: same ? xa : 1 - xa }
  })
}

const cell = { padding: '0.2rem 0.35rem', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)' }

export default function E91Pairs() {
  const [seed, setSeed] = useState(4)
  const [sifted, setSifted] = useState(false)
  const rs = rounds(seed)
  const kept = rs.filter((r) => r.ba === r.bb)
  const errors = kept.filter((r) => r.xa !== r.xb).length
  const shown = sifted ? kept : rs

  return (
    <div className="fig-dm-panel">
      <svg viewBox="0 0 300 70" role="img" style={{ maxWidth: 300, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label="A source of Φ+ pairs in the middle sends one qubit to Alice on the left and one to Bob on the right.">
        <line x1="60" y1="35" x2="130" y2="35" stroke="var(--ch-accent)" strokeWidth="2" strokeDasharray="5 3" />
        <line x1="170" y1="35" x2="240" y2="35" stroke="var(--ch-accent)" strokeWidth="2" strokeDasharray="5 3" />
        <rect x="130" y="18" width="40" height="34" rx="4" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="150" y="40" fontSize="11" textAnchor="middle" fill="var(--text-primary)">Φ+</text>
        <text x="150" y="66" fontSize="9" textAnchor="middle" fill="var(--text-muted)">source</text>
        <rect x="8" y="18" width="52" height="34" rx="4" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="34" y="40" fontSize="11" textAnchor="middle" fill="var(--text-primary)">Alice</text>
        <rect x="240" y="18" width="52" height="34" rx="4" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="266" y="40" fontSize="11" textAnchor="middle" fill="var(--text-primary)">Bob</text>
      </svg>

      <div className="fig-dm-row">
        <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New {N} pairs</button>
        <button type="button" className={`fig-dm-chip${sifted ? ' is-on' : ''}`} aria-pressed={sifted} onClick={() => setSifted((s) => !s)}>
          Sift: keep matching bases
        </button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', margin: '0 auto' }}>
          <thead>
            <tr>
              {['Alice basis', 'Alice bit', 'Bob basis', 'Bob bit', 'Kept'].map((h) => (
                <th key={h} scope="col" style={{ ...cell, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} style={{ opacity: r.ba === r.bb ? 1 : 0.55 }}>
                <td style={cell}>{r.ba}</td>
                <td style={cell}>{r.xa}</td>
                <td style={cell}>{r.bb}</td>
                <td style={cell}>{r.xb}</td>
                <td style={cell}>{r.ba === r.bb ? 'yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="fig-dm-readout">
        <span>Kept: <b>{kept.length} of {N}</b></span>
        <span>Errors in kept rounds: <b>{errors}</b></span>
      </p>
      <SettledReadout text={`${kept.length} of ${N} rounds had matching bases and were kept, with ${errors} errors.`} />
    </div>
  )
}
