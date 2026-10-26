import { useState } from 'react'
import { groverIterations, queryLowerBound, successProbability } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three query counts for searching N items.
 *
 * On a log scale: N (the classical worst case), ⌊(π/4)√N⌋ (Grover's
 * iterations) and (2N/3 − 1)/(2√N) (the hybrid lower bound, part 03). The
 * last two grow at the same rate, √N, so their gap is a constant factor and
 * the classical bar runs away from both.
 */

const W = 300
const H = 130
const L = 92
const R = 16
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }
/* A power of ten as text: SVG and aria strings are not typeset, so a caret would show. */
const pow10 = (e) => `10${String(e).split('').map((c) => SUP[c]).join('')}`
const fmt = (v) => {
  if (v < 100) return v.toFixed(2)
  if (v < 1e4) return Math.round(v).toLocaleString('en-GB')
  const [m, e] = v.toExponential(2).split('e+')
  return `${m} × ${pow10(e)}`
}

export default function LbScaling() {
  const [n, setN] = useState(10)
  const N = 2 ** n
  const bars = [
    { k: 'Classical, N', v: N },
    { k: 'Grover, ⌊(π/4)√N⌋', v: groverIterations(N) },
    { k: 'Bound, (2N/3 − 1)/(2√N)', v: queryLowerBound(N) },
  ]
  const maxLog = 20 * Math.log10(2)
  const x = (v) => L + (W - L - R) * (Math.log10(Math.max(v, 1)) / maxLog)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Bits n, N = 2<sup>n</sup></span>
          <input type="range" min="2" max="20" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Bits n" aria-valuetext={`n ${n}, N ${N}`} />
          <b>{n}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`N ${N}: classical ${N} queries, Grover ${groverIterations(N)}, lower bound ${queryLowerBound(N).toFixed(2)}.`}>
        {bars.map((b, i) => (
          <g key={b.k}>
            <text x={L - 6} y={22 + i * 34} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{b.k.split(',')[0]}</text>
            <rect x={L} y={12 + i * 34} width={Math.max(2, x(b.v) - L)} height="14" rx="2"
              fill={i === 0 ? 'var(--border-strong)' : i === 1 ? 'var(--ch-accent)' : 'var(--signal)'} />
            <text x={Math.min(x(b.v) + 4, W - R)} y={23 + i * 34} fontSize="9" textAnchor={x(b.v) > W - 60 ? 'end' : 'start'}
              fill="var(--text-primary)">{x(b.v) > W - 60 ? '' : fmt(b.v)}</text>
          </g>
        ))}
        <line x1={L} y1={H - 18} x2={W - R} y2={H - 18} stroke="var(--border)" />
        {[1, 1e2, 1e4, 1e6].map((t) => (
          <text key={t} x={x(t)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t === 1 ? '1' : pow10(Math.log10(t))}</text>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>N = <b>{N.toLocaleString('en-GB')}</b></span>
        <span>Grover <b>{groverIterations(N)}</b> (success {successProbability(N, groverIterations(N)).toFixed(3)})</span>
        <span>bound <b>{queryLowerBound(N).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`N ${N}: classical ${N}, Grover ${groverIterations(N)}, lower bound ${queryLowerBound(N).toFixed(2)}.`} />
    </div>
  )
}
