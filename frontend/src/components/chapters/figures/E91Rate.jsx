import { useState } from 'react'
import { diRate, bb84Rate, wernerPoint, DI_WERNER_Q, BB84_THRESHOLD_Q } from '../../../lib/quantum/e91.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the device-independent rate against BB84's, for Werner noise.
 *
 * A Werner pair of visibility v has S = 2√2 v and Q = (1 − v)/2. The solid
 * curve is the DI rate 1 − h(Q) − h((1 + √((S/2)² − 1))/2) at those values;
 * the dashed curve is BB84's 1 − 2h(Q). Both are plotted against Q. The DI
 * curve reaches 0 at Q = 7.1%, BB84's at 11.0%.
 */

const W = 280
const H = 160
const PAD = 30
const QMAX = 0.13
const sx = (q) => PAD + ((W - 2 * PAD) * q) / QMAX
const sy = (r) => H - PAD - (H - 2 * PAD) * r
const curve = (f) => Array.from({ length: 66 }, (_, i) => {
  const q = (QMAX * i) / 65
  return `${sx(q).toFixed(1)},${sy(f(q)).toFixed(1)}`
}).join(' ')
const diAtQ = (q) => {
  const { S, Q } = wernerPoint(1 - 2 * q)
  return diRate(S, Q)
}
const pct = (q) => `${(100 * q).toFixed(1)}%`

export default function E91Rate() {
  const [v, setV] = useState(0.9)
  const { S, Q } = wernerPoint(v)
  const di = diRate(S, Q)
  const bb = bb84Rate(Q)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Visibility v</span>
          <input type="range" min="0.75" max="1" step="0.01" value={v} onChange={(e) => setV(Number(e.target.value))}
            aria-label="Visibility v" aria-valuetext={v.toFixed(2)} />
          <b>{v.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 340, display: 'block', margin: '0 auto' }}
        aria-label={`At visibility ${v.toFixed(2)}, Q is ${pct(Q)}; the device-independent rate is ${di.toFixed(3)} and the BB84 rate ${bb.toFixed(3)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0)} x2={PAD} y2={sy(1)} stroke="var(--border)" />
        <polyline points={curve(bb84Rate)} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="5 3" />
        <polyline points={curve(diAtQ)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(DI_WERNER_Q)} y1={sy(0)} x2={sx(DI_WERNER_Q)} y2={sy(0.9)} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(DI_WERNER_Q)} y={sy(0.9) - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{pct(DI_WERNER_Q)}</text>
        <line x1={sx(BB84_THRESHOLD_Q)} y1={sy(0)} x2={sx(BB84_THRESHOLD_Q)} y2={sy(0.9)} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(BB84_THRESHOLD_Q)} y={sy(0.9) - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{pct(BB84_THRESHOLD_Q)}</text>
        {[0, 0.05, 0.1].map((t) => (
          <text key={t} x={sx(t)} y={sy(0) + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{pct(t)}</text>
        ))}
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">error rate Q</text>
        <circle cx={sx(Q)} cy={sy(bb)} r="3.5" fill="var(--text-muted)" />
        <circle cx={sx(Q)} cy={sy(di)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>S = <b>{S.toFixed(3)}</b></span>
        <span>Q = <b>{pct(Q)}</b></span>
        <span>DI rate (solid): <b>{di.toFixed(3)}</b></span>
        <span>BB84 rate (dashed): <b>{bb.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Visibility ${v.toFixed(2)}: S ${S.toFixed(3)}, Q ${pct(Q)}, device-independent rate ${di.toFixed(3)}, BB84 rate ${bb.toFixed(3)}.`} />
    </div>
  )
}
