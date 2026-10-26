import { useMemo, useState } from 'react'
import { preferenceMatrix, meanErrorCurve, bestRankTail, fkvBound } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - how much of the matrix k sampled rows capture.
 *
 * The matrix is 200 users by 60 items. "Rank 5" is the five-taste matrix
 * with 10% noise; "Full rank" has Gaussian rows with the same row weights.
 * Each curve is the mean, over 40 seeded runs, of the share of ‖A‖_F² left
 * after projecting every row onto the span of the first k sampled rows.
 * Solid: length-squared sampling. Dashed: uniform. Dotted, on the rank 5
 * matrix only: the Frieze-Kannan-Vempala bound, best rank-5 error plus 5/k.
 */

const W = 320
const H = 180
const L = 34
const R = 10
const TOP = 12
const B = 30
const K = 40
const sx = (k) => L + ((W - L - R) * (k - 1)) / (K - 1)
const sy = (e) => H - B - (H - B - TOP) * Math.min(1, e)

export default function DeqRowSpace() {
  const [full, setFull] = useState(false)
  const [k, setK] = useState(10)
  const data = useMemo(() => {
    const out = {}
    for (const fr of [false, true]) {
      const { A } = preferenceMatrix({ fullRank: fr })
      out[fr] = {
        ls: meanErrorCurve(A, { scheme: 'ls', K, trials: 40, seed: 1 }),
        un: meanErrorCurve(A, { scheme: 'uniform', K, trials: 40, seed: 1 }),
        tail: bestRankTail(A, 5),
      }
    }
    return out
  }, [])
  const d = data[full]
  const path = (ys) => ys.map((y, i) => `${i ? 'L' : 'M'} ${sx(i + 1)} ${sy(y)}`).join(' ')
  const bound = Array.from({ length: K }, (_, i) => fkvBound(d.tail, 5, i + 1))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Matrix">
          {[[false, 'Rank 5'], [true, 'Full rank']].map(([v, label]) => (
            <button key={label} type="button" className={`fig-dm-chip${v === full ? ' is-on' : ''}`} aria-pressed={v === full} onClick={() => setFull(v)}>
              {label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Rows sampled k</span>
          <input type="range" min="1" max={K} step="1" value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="Rows sampled k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`${full ? 'Full rank' : 'Rank 5'} matrix, ${k} rows: length-squared sampling leaves ${d.ls[k - 1].toFixed(3)} of the matrix, uniform sampling ${d.un[k - 1].toFixed(3)}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={TOP} x2={L} y2={H - B} stroke="var(--border)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={L - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[1, 10, 20, 30, 40].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">rows sampled k (share of ‖A‖² missed on the left)</text>
        {!full && <path d={path(bound)} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" strokeDasharray="1 3" />}
        <path d={path(d.un)} fill="none" stroke="var(--text-muted)" strokeWidth="1.6" strokeDasharray="5 3" />
        <path d={path(d.ls)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(k)} y1={TOP} x2={sx(k)} y2={H - B} stroke="var(--signal)" strokeWidth="1" />
        <circle cx={sx(k)} cy={sy(d.ls[k - 1])} r="4" fill="var(--ch-accent)" />
        <circle cx={sx(k)} cy={sy(d.un[k - 1])} r="3.5" fill="var(--text-muted)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Length-squared: <b>{d.ls[k - 1].toFixed(3)}</b></span>
        <span>Uniform: <b>{d.un[k - 1].toFixed(3)}</b></span>
        <span>Best rank-5 error: <b>{d.tail.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${full ? 'Full rank' : 'Rank 5'}, ${k} rows. Length-squared leaves ${d.ls[k - 1].toFixed(3)}, uniform ${d.un[k - 1].toFixed(3)}.`} />
    </div>
  )
}
