import { useMemo, useState } from 'react'
import { h, cascadeEfficiency } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what reconciliation leaks, against the Shannon limit.
 *
 * The curve is h(Q), the fewest bits per key bit any error correction can
 * announce. The dots are real Cascade runs (4 passes, 10,000 bits, seed 1)
 * at each Q, counted parity by parity. Their ratio to the curve is the
 * efficiency f.
 */

const QS = [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1]
const W = 300
const H = 170
const PAD = 32
const QMAX = 0.105
const YMAX = 0.6
const sx = (q) => PAD + ((W - 2 * PAD) * q) / QMAX
const sy = (y) => H - PAD - ((H - 2 * PAD) * y) / YMAX

export default function KpLeakage() {
  const [i, setI] = useState(2)
  const runs = useMemo(() => QS.map((q) => {
    const r = cascadeEfficiency(10000, q, { seed: 1 })
    return { q, perBit: r.leaked / 10000, f: r.f, leaked: r.leaked }
  }), [])
  const r = runs[i]
  const curve = Array.from({ length: 60 }, (_, k) => {
    const q = (QMAX * (k + 0.5)) / 60
    return `${k ? 'L' : 'M'}${sx(q).toFixed(1)},${sy(h(q)).toFixed(1)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Error rate Q</span>
          <input type="range" min="0" max={QS.length - 1} step="1" value={i} onChange={(e) => setI(Number(e.target.value))}
            aria-label="Error rate Q" aria-valuetext={`${(r.q * 100).toFixed(0)}%`} />
          <b>{(r.q * 100).toFixed(0)}%</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`Leaked bits per key bit against Q. At Q ${(r.q * 100).toFixed(0)}%, Cascade leaks ${r.perBit.toFixed(3)} against the limit ${h(r.q).toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 0.2, 0.4, 0.6].map((y) => (
          <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
        ))}
        {[0, 0.05, 0.1].map((q) => (
          <text key={q} x={sx(q)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{q * 100}%</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">error rate Q</text>
        <path d={curve} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
        <text x={sx(0.1)} y={sy(h(0.1)) + 14} fontSize="9" textAnchor="end" fill="var(--text-muted)">h(Q), the limit</text>
        {runs.map((p, k) => (
          <circle key={p.q} cx={sx(p.q)} cy={sy(p.perBit)} r={k === i ? 5 : 3.5} fill="var(--ch-accent)" opacity={k === i ? 1 : 0.6} />
        ))}
        <text x={sx(0.1)} y={sy(runs[9].perBit) - 8} fontSize="9" textAnchor="end" fill="var(--ch-accent)">Cascade</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Limit n h(Q): <b>{Math.round(10000 * h(r.q))}</b></span>
        <span>Cascade: <b>{r.leaked}</b></span>
        <span>f = <b>{r.f.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`At Q ${(r.q * 100).toFixed(0)} percent, 10,000 bits: the limit is ${Math.round(10000 * h(r.q))} bits, Cascade announced ${r.leaked}, efficiency ${r.f.toFixed(3)}.`} />
    </div>
  )
}
