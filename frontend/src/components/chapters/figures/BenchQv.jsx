import { useMemo, useState } from 'react'
import { quantumVolume, QV_THRESHOLD } from '../../../lib/quantum/benchmarking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the quantum volume test at widths 2 to 6.
 *
 * For each width n, 100 seeded square model circuits (n layers of a random
 * permutation and Haar-random SU(4) on pairs). Each SU(4) is three CNOTs with
 * error e2, and a failed circuit returns a random bitstring. Bars: the mean
 * heavy-output probability h with its two-sigma band. A width passes when
 * the bottom of the band clears 2/3.
 */

const W = 300
const H = 170
const PAD = 34
const sx = (n) => PAD + 20 + ((W - 2 * PAD - 40) * (n - 2)) / 4
const sy = (y) => H - PAD - (H - 2 * PAD) * ((y - 0.4) / 0.5)

export default function BenchQv() {
  const [e2, setE2] = useState(0.01)
  const qv = useMemo(() => quantumVolume({ e2 }), [e2])
  const best = qv.n ? `${qv.n}` : 'none'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>CNOT error e2</span>
          <input type="range" min="0" max="0.03" step="0.001" value={e2} onChange={(e) => setE2(Number(e.target.value))}
            aria-label="CNOT error" aria-valuetext={e2.toFixed(3)} />
          <b>{e2.toFixed(3)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 380, display: 'block', margin: '0 auto' }}
        aria-label={`Heavy-output probability for widths 2 to 6 at CNOT error ${e2.toFixed(3)}. The largest passing width is ${best}, quantum volume ${qv.qv}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD - 8} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(QV_THRESHOLD)} x2={W - PAD} y2={sy(QV_THRESHOLD)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(QV_THRESHOLD) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">2/3</text>
        {[0.5, 0.75, 0.9].map((y) => (
          <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">width n (equal to depth)</text>
        {qv.rows.map((t) => {
          const color = t.pass ? 'var(--ch-accent)' : 'var(--text-muted)'
          const top = sy(Math.min(0.9, t.h + 2 * t.sigma))
          const bottom = sy(Math.max(0.4, t.lower))
          return (
            <g key={t.n}>
              <text x={sx(t.n)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t.n}</text>
              <rect x={sx(t.n) - 9} y={top} width="18" height={bottom - top} fill={color} fillOpacity="0.2" stroke={color} />
              <line x1={sx(t.n) - 9} x2={sx(t.n) + 9} y1={sy(t.h)} y2={sy(t.h)} stroke={color} strokeWidth="2" />
              <text x={sx(t.n)} y={top - 4} fontSize="9" textAnchor="middle" fill={color}>{t.pass ? 'pass' : 'fail'}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Largest passing width: <b>{best}</b></span>
        <span>Quantum volume: <b>{qv.qv}</b></span>
      </p>
      <SettledReadout text={`CNOT error ${e2.toFixed(3)}: the largest passing width is ${best}, so the quantum volume is ${qv.qv}.`} />
    </div>
  )
}
