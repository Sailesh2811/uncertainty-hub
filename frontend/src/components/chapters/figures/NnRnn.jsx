import { useState } from 'react'
import { rnnGradient } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import { Chips, Pow10 } from './snShared.jsx'
import { lin, logScale, svgStyle } from './snScales.js'
import { sci } from './mtShared.js'

/**
 * Fig. - the vanishing gradient of a one-number recurrent cell,
 * hₜ = tanh(w hₜ₋₁ + xₜ), fed a single 1 then zeros. The size of
 * ∂h_T/∂h₁ is drawn on a log axis against the sequence length T.
 */

const W = 280
const H = 150
const L = 34
const R = 10
const T = 10
const B = 24
const sx = lin(2, 20, L, W - R)
const sy = logScale(1e-8, 1, H - B, T)
const pulse = (n) => [1, ...Array(n - 1).fill(0)]

export default function NnRnn() {
  const [w, setW] = useState(0.5)
  const Ts = Array.from({ length: 19 }, (_, i) => i + 2)
  const gs = Ts.map((n) => Math.abs(rnnGradient(pulse(n), { w })))
  const at10 = Math.abs(rnnGradient(pulse(10), { w }))
  const d = Ts.map((n, i) => `${i ? 'L' : 'M'}${sx(n).toFixed(1)} ${sy(Math.max(1e-8, gs[i])).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Recurrent weight w" value={w} onChange={setW}
          options={[0.5, 1, 1.5].map((v) => ({ value: v, label: `w = ${v}` }))} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Size of the gradient through the sequence against its length, for w = ${w}. At length 10: ${sci(at10)}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border-strong)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border-strong)" />
        {[0, -2, -4, -6, -8].map((e) => <Pow10 key={e} x={L - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[2, 5, 10, 15, 20].map((n) => (
          <text key={n} x={sx(n)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{n}</text>
        ))}
        <text x={W - R} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">sequence length T</text>
        <text x={L + 3} y={T + 7} fontSize="8" fill="var(--text-secondary)">size of ∂h/∂h₁</text>
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(10)} cy={sy(Math.max(1e-8, at10))} r="3.2" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>At T = 10: <b>{sci(at10)}</b></span>
      </p>
      <SettledReadout text={`w ${w}: the gradient through 10 steps has size ${sci(at10)}.`} />
    </div>
  )
}
