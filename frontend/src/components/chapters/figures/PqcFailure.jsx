import { useMemo, useState } from 'react'
import { failureRate, worstCaseNoise } from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - decryption failures against noise width, by seeded simulation.
 *
 * Each point is 1,000 independent trials (fresh key, random bit, fresh
 * encryption) at n = 4, m = 8. Below the dashed mark the worst case m · w
 * is under q/4 and no ciphertext can fail; above it failures appear and climb
 * towards one half, a coin toss. Switching q to 193 moves the whole curve
 * right: the same noise is smaller next to a larger q.
 */

const W = 300
const H = 150
const L = 34
const R = 12
const T = 14
const B = 30
const WS = Array.from({ length: 25 }, (_, w) => w)
const sx = (w) => L + (W - L - R) * (w / 24)
const sy = (f) => H - B - (H - B - T) * (f / 500)

export default function PqcFailure() {
  const [q, setQ] = useState(97)
  const [w, setW] = useState(8)
  const curve = useMemo(() => WS.map((x) => failureRate({ n: 4, m: 8, q, w: x }).failures), [q])
  const safeW = WS.filter((x) => worstCaseNoise(8, x) < q / 4 - 0.5).pop()
  const f = curve[w]
  const path = curve.map((v, i) => `${i ? 'L' : 'M'} ${sx(i)} ${sy(v)}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Modulus q">
          {[97, 193].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${v === q ? ' is-on' : ''}`} aria-pressed={v === q} onClick={() => setQ(v)}>
              q = {v}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Noise width w</span>
          <input type="range" min="0" max="24" step="1" value={w} onChange={(e) => setW(Number(e.target.value))}
            aria-label="Noise width w" aria-valuetext={String(w)} />
          <b>{w}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Failures in 1,000 trials at q ${q}: ${f} at noise width ${w}. No failure is possible up to w ${safeW}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border)" />
        <line x1={sx(safeW)} y1={T} x2={sx(safeW)} y2={H - B} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={sx(safeW) + 3} y={T + 8} fontSize="8" fill="var(--text-muted)">8w &lt; q/4 up to here</text>
        {[0, 250, 500].map((v) => (
          <text key={v} x={L - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[0, 8, 16, 24].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">noise width w (failures per 1,000 on the left)</text>
        <path d={path} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(w)} cy={sy(f)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Failures in 1,000: <b>{f}</b></span>
        <span>Worst-case noise 8w = <b>{worstCaseNoise(8, w)}</b> against q/4 = <b>{(q / 4).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`q ${q}, noise width ${w}: ${f} failures in 1,000 trials.`} />
    </div>
  )
}
