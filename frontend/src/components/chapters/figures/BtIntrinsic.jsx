import { intrinsicDensity, MATERIALS } from '../../../lib/materials/bands.js'
import { Pow10 } from './snShared.jsx'
import { sci } from './nlShared.js'

/**
 * Fig. - Intrinsic carriers against temperature.
 *
 * ni = √(NcNv) exp(−Eg/2kT) for germanium, silicon and gallium arsenide, from
 * 150 K to 500 K, on a log scale. The gap sets the slope and the order: the
 * smallest gap has the most carriers. Marks at 300 K carry the computed values.
 */

const MATS = ['Ge', 'Si', 'GaAs']
const DASH = { Ge: '', Si: '6 3', GaAs: '2 3' }
const T0 = 150
const T1 = 500
const L1 = 18

export default function BtIntrinsic() {
  const W = 290
  const Hh = 220
  const left = 34
  const right = W - 64
  const top = 10
  const bottom = Hh - 28
  const sx = (T) => left + ((right - left) * (T - T0)) / (T1 - T0)
  const sy = (n) => bottom - ((bottom - top) * Math.log10(Math.max(n, 1))) / L1
  const line = (m) => {
    let d = ''
    for (let i = 0; i <= 140; i += 1) {
      const T = T0 + ((T1 - T0) * i) / 140
      d += `${i ? 'L' : 'M'}${sx(T).toFixed(1)} ${sy(intrinsicDensity(m, T)).toFixed(1)}`
    }
    return d
  }
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} style={{ maxWidth: '20rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label="Intrinsic carrier density against temperature for germanium, silicon and gallium arsenide, each rising steeply, germanium highest and gallium arsenide lowest.">
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
      {[0, 6, 12, 18].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
      {[200, 300, 400, 500].map((T) => <text key={T} x={sx(T)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{T}</text>)}
      <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">T (K)</text>
      <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">ni per cm³</text>
      <line x1={sx(300)} y1={top} x2={sx(300)} y2={bottom} stroke="var(--border)" strokeDasharray="2 3" />
      {MATS.map((m) => (
        <g key={m}>
          <path d={line(m)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" strokeDasharray={DASH[m]} />
          <circle cx={sx(300)} cy={sy(intrinsicDensity(m, 300))} r="2.6" fill="var(--signal)" />
          <text x={right + 4} y={sy(intrinsicDensity(m, T1)) + 3} fontSize="8" fill="var(--text-secondary)">{MATERIALS[m].name.split(' ')[0]}</text>
          <text x={sx(300) - 4} y={sy(intrinsicDensity(m, 300)) - 4} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">{sci(intrinsicDensity(m, 300), 1)}</text>
        </g>
      ))}
    </svg>
  )
}
