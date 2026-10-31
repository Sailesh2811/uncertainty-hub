import { useState } from 'react'
import { processingChain } from '../../../lib/info/shannon.js'
import { ShSlider } from './ShControls.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the data processing inequality.
 *
 * A fair bit X is flipped with probability ε₁ to give Y, and Y is flipped
 * with probability ε₂ to give Z. The two bars are I(X:Y) and I(X:Z). Z is
 * made from Y alone, so it can never know more about X than Y does: the
 * second bar is never taller than the first.
 */

const W = 260
const H = 120
const sy = (v) => H - 22 - (H - 36) * v

export default function ShProcessing() {
  const [e1, setE1] = useState(0.1)
  const [e2, setE2] = useState(0.1)
  const { ixy, ixz } = processingChain(e1, e2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShSlider label="ε₁, X to Y" value={e1} min={0} max={0.5} step={0.01} onChange={setE1} aria="Flip probability from X to Y" />
        <ShSlider label="ε₂, Y to Z" value={e2} min={0} max={0.5} step={0.01} onChange={setE2} aria="Flip probability from Y to Z" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '18rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`I(X:Y) is ${bits(ixy)} bits and I(X:Z) is ${bits(ixz)} bits.`}>
        <line x1="30" y1={sy(0)} x2={W - 30} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1="30" y1={sy(1)} x2={W - 30} y2={sy(1)} stroke="var(--border)" strokeDasharray="2 3" />
        <text x="26" y={sy(1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x="26" y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
        {[['I(X:Y)', ixy, 'var(--ch-accent)'], ['I(X:Z)', ixz, 'var(--signal)']].map(([name, v, color], k) => (
          <g key={name}>
            <rect x={70 + k * 90} y={sy(v)} width="40" height={sy(0) - sy(v)} fill={color} opacity="0.85" />
            <text x={90 + k * 90} y={sy(v) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{bits(v)}</text>
            <text x={90 + k * 90} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{name}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>I(X:Y): <b>{bits(ixy)}</b></span>
        <span>I(X:Z): <b>{bits(ixz)}</b></span>
      </p>
      <SettledReadout text={`I(X:Y) ${bits(ixy)} bits, I(X:Z) ${bits(ixz)} bits.`} />
    </div>
  )
}
