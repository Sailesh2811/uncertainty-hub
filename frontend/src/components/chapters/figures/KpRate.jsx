import { useMemo, useState } from 'react'
import { optimalMu, maxDistance, formatSci } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - key rate per pulse against distance.
 *
 * Both curves use the GYS parameters and the best μ at each distance: the
 * decoy rate of Lo, Ma and Chen (infinitely many decoys) and the GLLP rate
 * without decoys. The rate is drawn on a log scale, so a straight fall is
 * the fibre's exponential loss.
 */

const SUP = { '-8': '⁻⁸', '-6': '⁻⁶', '-4': '⁻⁴', '-2': '⁻²' }
const W = 300
const H = 180
const PAD = 34
const LMAX = 160
const YMIN = -8
const YMAX = -2
const sx = (L) => PAD + ((W - 2 * PAD) * L) / LMAX
const sy = (lg) => H - PAD - ((H - 2 * PAD) * (lg - YMIN)) / (YMAX - YMIN)

function curve(decoy) {
  const pts = []
  for (let L = 0; L <= LMAX; L += 2) {
    const r = optimalMu(L, decoy).rate
    if (r <= 0) break
    pts.push([L, Math.max(YMIN, Math.log10(r))])
  }
  return pts.map(([L, lg], k) => `${k ? 'L' : 'M'}${sx(L).toFixed(1)},${sy(lg).toFixed(1)}`).join(' ')
}

export default function KpRate() {
  const [L, setL] = useState(30)
  const { decoyPath, gllpPath, dMax, gMax } = useMemo(() => ({
    decoyPath: curve(true),
    gllpPath: curve(false),
    dMax: maxDistance(true),
    gMax: maxDistance(false),
  }), [])
  const d = optimalMu(L, true)
  const g = optimalMu(L, false)
  const gText = g.rate > 0 ? formatSci(g.rate) : 'no key'
  const dText = d.rate > 0 ? formatSci(d.rate) : 'no key'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Distance</span>
          <input type="range" min="0" max={LMAX} step="5" value={L} onChange={(e) => setL(Number(e.target.value))}
            aria-label="Distance in km" aria-valuetext={`${L} km`} />
          <b>{L} km</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`Key rate against distance. Decoy states reach ${dMax.toFixed(0)} km, no decoys ${gMax.toFixed(0)} km. At ${L} km: decoy ${dText}, no decoys ${gText}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[-8, -6, -4, -2].map((lg) => (
          <text key={lg} x={PAD - 4} y={sy(lg) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">10{SUP[lg]}</text>
        ))}
        {[0, 40, 80, 120, 160].map((x) => (
          <text key={x} x={sx(x)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{x}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">distance (km)</text>
        <path d={decoyPath} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={gllpPath} fill="none" stroke="var(--signal)" strokeWidth="2" strokeDasharray="5 3" />
        <text x={sx(90)} y={sy(-4.2)} fontSize="9" fill="var(--ch-accent)">decoy</text>
        <text x={sx(14)} y={sy(-6.4)} fontSize="9" fill="var(--signal)">no decoys</text>
        <line x1={sx(L)} y1={PAD} x2={sx(L)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="2 3" />
      </svg>

      <p className="fig-dm-readout">
        <span>Decoy: <b>{dText}</b> at μ = {d.mu.toFixed(2)}</span>
        <span>No decoys: <b>{gText}</b>{g.rate > 0 ? ` at μ = ${g.mu.toFixed(3)}` : ''}</span>
        <span>Ranges: <b>{dMax.toFixed(0)} km</b> and <b>{gMax.toFixed(0)} km</b></span>
      </p>
      <SettledReadout text={`At ${L} kilometres: with decoys ${dText} bits per pulse, without decoys ${gText}.`} />
    </div>
  )
}
