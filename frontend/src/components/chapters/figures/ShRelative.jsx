import { useState } from 'react'
import { relativeEntropy } from '../../../lib/info/shannon.js'
import { ShSlider } from './ShControls.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - relative entropy is not symmetric.
 *
 * Two distributions over two outcomes, p = (a, 1 − a) and q = (b, 1 − b),
 * drawn as paired bars. The readout gives D(p ‖ q) and D(q ‖ p). Both are 0
 * only when a = b, and in general they differ, which is why D is not a
 * distance.
 */

const W = 260
const H = 120
const sy = (v) => H - 22 - (H - 40) * v

export default function ShRelative() {
  const [a, setA] = useState(0.5)
  const [b, setB] = useState(0.9)
  const p = [a, 1 - a]
  const q = [b, 1 - b]
  const dpq = relativeEntropy(p, q)
  const dqp = relativeEntropy(q, p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShSlider label="p(0) = a" value={a} min={0} max={1} step={0.01} onChange={setA} aria="Probability a of outcome 0 under p" />
        <ShSlider label="q(0) = b" value={b} min={0} max={1} step={0.01} onChange={setB} aria="Probability b of outcome 0 under q" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '18rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`p is (${a.toFixed(2)}, ${(1 - a).toFixed(2)}); q is (${b.toFixed(2)}, ${(1 - b).toFixed(2)}).`}>
        <line x1="20" y1={sy(0)} x2={W - 20} y2={sy(0)} stroke="var(--border-strong)" />
        {[0, 1].map((k) => {
          const x = 50 + k * 110
          return (
            <g key={k}>
              <rect x={x} y={sy(p[k])} width="28" height={sy(0) - sy(p[k])} fill="var(--ch-accent)" opacity="0.85" />
              <rect x={x + 32} y={sy(q[k])} width="28" height={sy(0) - sy(q[k])} fill="var(--signal)" opacity="0.7" />
              <text x={x + 30} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">outcome {k}</text>
            </g>
          )
        })}
        <text x="24" y="12" fontSize="9" fill="var(--ch-accent)">p</text>
        <text x="36" y="12" fontSize="9" fill="var(--signal)">q</text>
      </svg>
      <p className="fig-dm-readout">
        <span>D(p ‖ q): <b>{bits(dpq)}</b></span>
        <span>D(q ‖ p): <b>{bits(dqp)}</b></span>
      </p>
      <SettledReadout text={`D(p ‖ q) is ${bits(dpq)} bits and D(q ‖ p) is ${bits(dqp)} bits.`} />
    </div>
  )
}
