import { useMemo, useState } from 'react'
import {
  werner, convolve, swapDensity, bellDiagonal, bellWeights, BELL_ORDER, swapWerner,
} from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - swapping two noisy pairs is a convolution.
 *
 * Each input is a Werner pair of fidelity F1 or F2. The 4 by 4 grid holds the
 * products p_i q_j, coloured by the Bell state i ⊕ j they feed. The bars are
 * the output weights, and the readout prints the same Φ+ weight three ways:
 * the convolution, the Werner formula, and an explicit 16 by 16 density
 * matrix swap. The three agree.
 */

const HUES = ['var(--ch-accent)', 'var(--signal)', 'var(--text-secondary)', 'var(--border-strong)']
const C = 30

export default function RepConvolution() {
  const [f1, setF1] = useState(0.9)
  const [f2, setF2] = useState(0.8)
  const p = werner(f1)
  const q = werner(f2)
  const r = convolve(p, q)
  const explicit = useMemo(() => bellWeights(swapDensity(bellDiagonal(werner(f1)), bellDiagonal(werner(f2))).rho)[0], [f1, f2])
  const formula = swapWerner(f1, f2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        {[['F1', f1, setF1], ['F2', f2, setF2]].map(([k, v, set]) => (
          <label key={k} className="fig-dm-slider">
            <span>Fidelity {k}</span>
            <input type="range" min="0.25" max="1" step="0.01" value={v} onChange={(e) => set(Number(e.target.value))}
              aria-label={`Fidelity ${k}`} aria-valuetext={v.toFixed(2)} />
            <b>{v.toFixed(2)}</b>
          </label>
        ))}
      </div>

      <svg viewBox="0 0 300 170" role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Grid of products of the two pairs' weights, coloured by output state. Output Φ+ weight ${r[0].toFixed(3)}.`}>
        {BELL_ORDER.map((b, i) => (
          <text key={`r${b}`} x={22} y={30 + i * C + C / 2 + 4} fontSize="10" textAnchor="middle" fill="var(--text-muted)">{b}</text>
        ))}
        {BELL_ORDER.map((b, j) => (
          <text key={`c${b}`} x={40 + j * C + C / 2} y={22} fontSize="10" textAnchor="middle" fill="var(--text-muted)">{b}</text>
        ))}
        {p.map((pi, i) => q.map((qj, j) => (
          <rect key={`${i}${j}`} x={40 + j * C} y={30 + i * C} width={C - 2} height={C - 2} rx="2"
            fill={HUES[i ^ j]} opacity={0.15 + 0.85 * Math.sqrt(pi * qj)} />
        )))}
        <text x={100} y={162} fontSize="9" textAnchor="middle" fill="var(--text-muted)">rows: pair 1, columns: pair 2</text>
        {r.map((v, k) => (
          <g key={k}>
            <text x={186} y={42 + k * 30} fontSize="10" fill="var(--text-secondary)">{BELL_ORDER[k]}</text>
            <rect x={206} y={32 + k * 30} width={80} height={12} fill="var(--meter-track)" rx="2" />
            <rect x={206} y={32 + k * 30} width={80 * v} height={12} fill={HUES[k]} rx="2" />
            <text x={290} y={56 + k * 30} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v.toFixed(3)}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Convolution: <b>{r[0].toFixed(4)}</b></span>
        <span>F1F2 + (1 − F1)(1 − F2)/3: <b>{formula.toFixed(4)}</b></span>
        <span>16 by 16 swap: <b>{explicit.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`F1 ${f1.toFixed(2)}, F2 ${f2.toFixed(2)}: the swapped pair has fidelity ${r[0].toFixed(3)}.`} />
    </div>
  )
}
