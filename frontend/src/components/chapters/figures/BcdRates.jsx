import { useMemo, useState } from 'react'
import { rateAt, reach, PROTOCOLS } from '../../../lib/qcomm/protocols.js'
import { rateText } from './bcdShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - key rate per time slot against distance, four protocols.
 *
 * One fibre (0.21 dB/km) and one detector (efficiency 4.5%, dark click
 * 1.7 × 10⁻⁶, misalignment 3.3%, the GYS values of qkd_in_practice) for
 * all four. Decoy BB84 and DPS at their best μ, COW at μ = 0.5, B92 with an
 * ideal single photon source. Only decoy BB84 is proved against all
 * attacks; the other three curves are upper bounds against narrower
 * attacks.
 */

const W = 300
const H = 180
const PAD = 34
const LMAX = 160
const YMIN = -7
const YMAX = -1
const SUP = { '-7': '⁻⁷', '-5': '⁻⁵', '-3': '⁻³', '-1': '⁻¹' }
const sx = (L) => PAD + ((W - 2 * PAD) * L) / LMAX
const sy = (lg) => H - PAD - ((H - 2 * PAD) * (lg - YMIN)) / (YMAX - YMIN)
const KEYS = ['bb84', 'dps', 'cow', 'b92']
const STYLE = {
  bb84: { stroke: 'var(--ch-accent, var(--accent))', dash: undefined },
  dps: { stroke: 'var(--text-primary)', dash: '5 3' },
  cow: { stroke: 'var(--text-secondary)', dash: '2 2' },
  b92: { stroke: 'var(--ch-accent, var(--accent))', dash: '6 2 1 2' },
}

function curve(key) {
  const pts = []
  for (let L = 0; L <= LMAX; L += 2) {
    const r = rateAt(key, L).rate
    if (r <= 0) break
    pts.push([L, Math.max(YMIN, Math.log10(r))])
  }
  return pts.map(([L, lg], k) => `${k ? 'L' : 'M'}${sx(L).toFixed(1)},${sy(lg).toFixed(1)}`).join(' ')
}

export default function BcdRates() {
  const [L, setL] = useState(50)
  const data = useMemo(() => Object.fromEntries(KEYS.map((k) => [k, { path: curve(k), reach: reach(k) }])), [])
  const at = Object.fromEntries(KEYS.map((k) => [k, rateAt(k, L).rate]))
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
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', margin: '0 auto', display: 'block', width: '100%' }} role="img"
        aria-label={`Key rate against distance. Reach: ${KEYS.map((k) => `${PROTOCOLS[k].name} ${data[k].reach.toFixed(0)} km`).join(', ')}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[-7, -5, -3, -1].map((lg) => (
          <text key={lg} x={PAD - 4} y={sy(lg) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">10{SUP[lg]}</text>
        ))}
        {[0, 40, 80, 120, 160].map((x) => (
          <text key={x} x={sx(x)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{x}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">distance (km)</text>
        {KEYS.map((k) => (
          <path key={k} d={data[k].path} fill="none" stroke={STYLE[k].stroke} strokeWidth="2" strokeDasharray={STYLE[k].dash} />
        ))}
        {KEYS.map((k, i) => (
          <g key={k}>
            <line x1={W - PAD - 78} y1={PAD - 18 + i * 11} x2={W - PAD - 62} y2={PAD - 18 + i * 11} stroke={STYLE[k].stroke} strokeWidth="2" strokeDasharray={STYLE[k].dash} />
            <text x={W - PAD - 58} y={PAD - 15 + i * 11} fontSize="8" fill="var(--text-secondary)">{PROTOCOLS[k].name}</text>
          </g>
        ))}
        <line x1={sx(L)} y1={PAD} x2={sx(L)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="2 3" />
      </svg>
      <p className="fig-dm-readout">
        {KEYS.map((k) => (
          <span key={k}>{PROTOCOLS[k].name}: <b>{rateText(at[k])}</b>, reach {data[k].reach.toFixed(0)} km</span>
        ))}
      </p>
      <SettledReadout text={`At ${L} kilometres: ${KEYS.map((k) => `${PROTOCOLS[k].name} ${rateText(at[k])}`).join(', ')}.`} />
    </div>
  )
}
