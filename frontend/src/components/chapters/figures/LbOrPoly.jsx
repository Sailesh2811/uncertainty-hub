import { useState } from 'react'
import { orPolynomial, orPolynomialError, orChebyshevDegree } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a low-degree polynomial for OR.
 *
 * OR of N bits depends only on the Hamming weight k: 0 at k = 0, 1 otherwise.
 * The Chebyshev construction p(k) = 1 − T_d(x(k))/T_d(x(0)) is exactly 0 at
 * k = 0 and stays within 1/T_d(x(0)) of 1 for k = 1..N. The band is
 * [2/3, 4/3]: a polynomial inside it, with p(0) ≤ 1/3, approximates OR. The
 * least degree that fits grows like √N.
 */

const SIZES = [16, 64, 256]
const W = 300
const H = 170
const P = 30

export default function LbOrPoly() {
  const [N, setN] = useState(64)
  const [d, setD] = useState(4)
  const err = orPolynomialError(N, d)
  const need = orChebyshevDegree(N)
  const lo = -0.5
  const hi = 1.5
  const sx = (k) => P + (W - 2 * P) * (k / N)
  const sy = (v) => H - P - (H - 2 * P) * ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo))
  const steps = 160
  const pts = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * N)
  const ok = err <= 1 / 3

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Number of bits N">
        {SIZES.map((s) => (
          <button key={s} type="button" className={`fig-dm-chip${N === s ? ' is-on' : ''}`} aria-pressed={N === s} onClick={() => setN(s)}>
            N = {s}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Degree d</span>
          <input type="range" min="1" max="20" step="1" value={d} onChange={(e) => setD(Number(e.target.value))}
            aria-label="Degree d" aria-valuetext={`${d}`} />
          <b>{d}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`N ${N}, degree ${d}: largest error ${err.toFixed(3)}. Least degree within 1/3 is ${need}.`}>
        <rect x={sx(1)} y={sy(4 / 3)} width={sx(N) - sx(1)} height={sy(2 / 3) - sy(4 / 3)} fill="var(--surface-soft)" />
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
        {[0, 1].map((v) => (
          <g key={v}>
            <line x1={P} y1={sy(v)} x2={W - P} y2={sy(v)} stroke="var(--border)" strokeDasharray="2 3" />
            <text x={P - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
          </g>
        ))}
        <polyline fill="none" stroke="var(--ch-accent)" strokeWidth="2" points={pts.map((k) => `${sx(k)},${sy(orPolynomial(N, d, k))}`).join(' ')} />
        <circle cx={sx(0)} cy={sy(orPolynomial(N, d, 0))} r="4" fill="var(--signal)" />
        <text x={sx(0) + 6} y={sy(0) + 12} fontSize="9" fill="var(--signal)">p(0) = 0</text>
        {[0, N / 2, N].map((k) => (
          <text key={k} x={sx(k)} y={H - P + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{k}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">Hamming weight k</text>
      </svg>
      <p className="fig-dm-readout">
        <span>largest error <b>{err.toFixed(3)}</b></span>
        <span>{ok ? 'within 1/3' : 'not within 1/3'}</span>
        <span>least degree <b>{need}</b>, √N = <b>{Math.sqrt(N)}</b></span>
      </p>
      <SettledReadout text={`N ${N}, degree ${d}: largest error ${err.toFixed(3)}, ${ok ? 'within' : 'not within'} 1/3. Least degree ${need}.`} />
    </div>
  )
}
