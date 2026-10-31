import { useState } from 'react'
import { leakExperiment, LEAK_SECRET, acceptance, SIG_TOY } from '../../../lib/pqc/lattice.js'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { num, COUNT_OPTIONS, REJECT_OPTIONS } from './lwShared.js'

/**
 * Fig. - why ML-DSA throws signatures away.
 *
 * A toy signer with secret s = (1, −1, 0, 1) publishes z = y + c s, with y
 * uniform in −20..20 and c = ±1. An eavesdropper averages c·zᵢ over every
 * published signature. The bars are those averages; the ticks are s. With no
 * rejection the averages walk onto s. With rejection (publish only when every
 * |zᵢ| ≤ 19) z is uniform whatever s is, and the averages stay near 0.
 */

const W = 260
const H = 150
const PAD = 24
const sy = (v) => PAD + ((H - 2 * PAD) * (1.5 - v)) / 3

export default function LwAborts() {
  const [count, setCount] = useState(20000)
  const [reject, setReject] = useState(false)
  const r = leakExperiment(LEAK_SECRET, { count, reject })
  const matches = r.guess.filter((g, i) => g === LEAK_SECRET[i]).length
  const slot = (W - 2 * PAD) / 4

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Signatures seen" options={COUNT_OPTIONS} value={count} onChange={setCount} />
        <Chips label="Signer" options={REJECT_OPTIONS} value={reject} onChange={setReject} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Averages of c times z after ${count} signatures ${reject ? 'with' : 'without'} rejection: ${r.estimate.map((x) => num(x, 2)).join(', ')}. The secret is 1, −1, 0, 1.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {[-1, 0, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(t, 0)}</text>
        ))}
        {r.estimate.map((v, i) => {
          const x = PAD + slot * i + slot * 0.25
          const y0 = sy(0)
          const y1 = sy(Math.max(-1.5, Math.min(1.5, v)))
          return (
            <g key={i}>
              <rect x={x} y={Math.min(y0, y1)} width={slot * 0.5} height={Math.abs(y1 - y0)} fill="var(--ch-accent)" fillOpacity="0.75" />
              <line x1={x - 3} y1={sy(LEAK_SECRET[i])} x2={x + slot * 0.5 + 3} y2={sy(LEAK_SECRET[i])} stroke="var(--text-primary)" strokeWidth="2" />
              <text x={x + slot * 0.25} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{`s${['₁', '₂', '₃', '₄'][i]}`}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Averages: <b>{r.estimate.map((x) => num(x, 2)).join(', ')}</b></span>
        <span>Rounded guess matches s in <b>{matches} of 4</b></span>
        <span>Attempts per published signature: {num(r.attempts / r.published, 3)} (predicted {num(reject ? 1 / acceptance(SIG_TOY) : 1, 3)})</span>
      </p>
    </div>
  )
}
