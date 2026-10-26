import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { bits, dot, simonFunction, simonDistribution } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - what one run of Simon's circuit can return.
 *
 * The exact distribution of the measured input register z for three bits and
 * a chosen hidden s ≠ 0, computed from a two-to-one f with f(x) = f(x ⊕ s).
 * Half of the eight outcomes have probability 1/4 each, and they are exactly
 * the z with z·s = 0. The other half never appear.
 */

const N = 3
const W = 300
const H = 150
const PAD = 26

export default function QuerySimonDist() {
  const [s, setS] = useState(0b110)
  const P = simonDistribution(simonFunction(N, s))
  const label = bits(s, N)
  const bw = (W - 2 * PAD) / 8
  const top = H - 24
  const scale = (top - 20) / 0.5
  const flip = (i) => setS((v) => {
    const nv = v ^ (1 << (N - 1 - i))
    return nv === 0 ? v : nv
  })
  const allowed = P.map((p, z) => (p > 1e-9 ? bits(z, N) : null)).filter(Boolean)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Hidden string s">
          <span className="fig-dm-note">s =</span>
          {label.split('').map((c, i) => (
            <button key={i} type="button" className={`fig-dm-chip${c === '1' ? ' is-on' : ''}`} aria-pressed={c === '1'}
              aria-label={`Bit ${i + 1} of s`} onClick={() => flip(i)}>{c}</button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Probabilities of the outcomes z for s = ${label}. Possible: ${allowed.join(', ')}, each 0.25.`}>
        <line x1={PAD} y1={top} x2={W - PAD} y2={top} stroke="var(--border-strong)" />
        <line x1={PAD} y1={top - 0.25 * scale} x2={W - PAD} y2={top - 0.25 * scale} stroke="var(--border)" strokeDasharray="3 3" />
        <text x={PAD - 4} y={top - 0.25 * scale + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">¼</text>
        {P.map((p, z) => (
          <g key={z}>
            <rect x={PAD + z * bw + 4} y={top - p * scale} width={bw - 8} height={p * scale} fill="var(--signal)" />
            <text x={PAD + z * bw + bw / 2} y={top + 12} fontSize="9" textAnchor="middle"
              fill={dot(z, s) === 0 ? 'var(--text-primary)' : 'var(--text-muted)'}>{bits(z, N)}</text>
            <text x={PAD + z * bw + bw / 2} y={top + 22} fontSize="8" textAnchor="middle" fill="var(--text-muted)">z·s={dot(z, s)}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>s = <b>{label}</b></span>
        <span>Possible z: <b>{allowed.join(', ')}</b></span>
      </p>
      <SettledReadout text={`s ${label}. Possible outcomes ${allowed.join(', ')}, each with probability one quarter.`} />
    </div>
  )
}
