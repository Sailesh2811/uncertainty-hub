import { useState } from 'react'
import { modalSpread, gradedSpread, bitRateLimit, criticalAngle } from '../../../lib/comm/fibres.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Modal dispersion: two rays, two path lengths.
 *
 * In a step-index multimode fibre (n1 = 1.48, n2 = 1.46) the axial ray goes
 * straight and the steepest guided ray zigzags at the critical angle, so it
 * travels a longer path and arrives later. A graded-index core bends the
 * steep ray back gently, and it travels faster in the lower-index outer core,
 * which nearly cancels the delay.
 */

const N1 = 1.48
const N2 = 1.46
const W = 300
const H = 110
const LENGTHS = [1, 10]

export default function FbModal() {
  const [kind, setKind] = useState('step')
  const [L, setL] = useState(1)
  const spread = kind === 'step' ? modalSpread(N1, N2, L) : gradedSpread(N1, N2, L)
  const B = bitRateLimit(spread)
  const steep = 90 - criticalAngle(N1, N2)
  const slope = Math.tan(steep / (180 / Math.PI)) * 3
  const mid = H / 2
  const half = 30
  let d = `M20 ${mid}`
  if (kind === 'step') {
    let x = 20
    let y = mid
    let dir = -1
    while (x < W - 20) {
      const nx = Math.min(W - 20, x + (half / slope))
      y = nx === x + half / slope ? mid + dir * half : y + dir * (nx - x) * slope
      d += `L${nx.toFixed(1)} ${y.toFixed(1)}`
      x = nx
      dir = -dir
      if (nx < W - 20) {
        const nx2 = Math.min(W - 20, x + half / slope)
        y = mid
        d += `L${nx2.toFixed(1)} ${y.toFixed(1)}`
        x = nx2
      }
    }
  } else {
    for (let i = 0; i <= 120; i += 1) {
      const x = 20 + ((W - 40) * i) / 120
      d += `L${x.toFixed(1)} ${(mid - half * 0.9 * Math.sin((x - 20) / 18)).toFixed(1)}`
    }
  }
  const fmtSpread = spread >= 1e-9 ? `${num(spread * 1e9, 1)} ns` : `${num(spread * 1e12, 0)} ps`
  const fmtRate = B >= 1e9 ? `${num(B / 1e9, 2)} Gb/s` : `${num(B / 1e6, 2)} Mb/s`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Profile" options={[{ value: 'step', label: 'Step index' }, { value: 'graded', label: 'Graded index' }]} value={kind} onChange={setKind} />
        <Chips label="Length" options={LENGTHS.map((l) => ({ value: l, label: `${l} km` }))} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`${kind === 'step' ? 'Step-index' : 'Graded-index'} fibre, ${L} kilometres: the slowest and fastest rays arrive ${fmtSpread} apart, allowing about ${fmtRate}.`}>
        <rect x={20} y={mid - half} width={W - 40} height={2 * half} fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <line x1={20} y1={mid} x2={W - 20} y2={mid} stroke="var(--text-secondary)" strokeWidth="1.2" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <text x={W - 22} y={mid - half - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">{kind === 'step' ? 'steepest guided ray' : 'curved ray, faster in the outer core'}</text>
        <text x={22} y={mid + half + 12} fontSize="8" fill="var(--text-muted)">axial ray</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Spread over {L} km: <b>{fmtSpread}</b></span>
        <span>Bit rate limit 1/(2Δτ): <b>{fmtRate}</b></span>
      </p>
    </div>
  )
}
