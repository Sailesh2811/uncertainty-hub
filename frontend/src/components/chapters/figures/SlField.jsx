import { useState } from 'react'
import { coherentMean, rFromDb, squeezedVarAt, VACUUM_VAR } from '../../../lib/sensing/lightStates.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - the field of one mode over one cycle, for four states.
 *
 * The field at a point is proportional to x cos ωt + p sin ωt. The solid
 * curve is its mean, ⟨x⟩ cos ωt + ⟨p⟩ sin ωt, and the shaded band is one
 * standard deviation either side, √Var(x cos ωt + p sin ωt). Vacuum: mean 0,
 * a band of constant width √½. Coherent: a sine wave with the same band.
 * Fock |1⟩: mean 0, a wider band √(3/2). Squeezed vacuum (6 dB): a band
 * that pinches at ωt = 0 and 180° and swells at 90°.
 */

const W = 300
const H = 150
const L = 26
const B = 22
const YMAX = 4
const STATES = [
  { value: 'vacuum', label: 'Vacuum' },
  { value: 'coherent', label: 'Coherent, |α| = 2' },
  { value: 'fock', label: 'Fock, n = 1' },
  { value: 'squeezed', label: 'Squeezed, 6 dB' },
]

function field(kind) {
  if (kind === 'coherent') {
    const c = coherentMean(2, 0)
    return { mean: (t) => c.x * Math.cos(t) + c.p * Math.sin(t), sd: () => Math.sqrt(VACUUM_VAR) }
  }
  if (kind === 'fock') return { mean: () => 0, sd: () => Math.sqrt(1.5) }
  if (kind === 'squeezed') {
    const r = rFromDb(6)
    return { mean: () => 0, sd: (t) => Math.sqrt(squeezedVarAt(r, 0, t)) }
  }
  return { mean: () => 0, sd: () => Math.sqrt(VACUUM_VAR) }
}

export default function SlField() {
  const [kind, setKind] = useState('vacuum')
  const f = field(kind)
  const sx = (t) => L + ((W - L - 8) * t) / (2 * Math.PI)
  const sy = (y) => (H - B) / 2 + 5 - ((H - B - 10) / 2) * (y / YMAX)
  const N = 120
  const ts = Array.from({ length: N + 1 }, (_, i) => (2 * Math.PI * i) / N)
  const up = ts.map((t) => `${sx(t).toFixed(1)},${sy(f.mean(t) + f.sd(t)).toFixed(1)}`)
  const dn = ts.slice().reverse().map((t) => `${sx(t).toFixed(1)},${sy(f.mean(t) - f.sd(t)).toFixed(1)}`)
  const mean = ts.map((t, i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(f.mean(t)).toFixed(1)}`).join('')
  const sdMin = Math.min(...ts.map(f.sd))
  const sdMax = Math.max(...ts.map(f.sd))

  return (
    <div className="fig-dm-panel">
      <Chips label="State" options={STATES} value={kind} onChange={setKind} />
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`Field of one mode over a cycle for the ${STATES.find((s) => s.value === kind).label} state: noise from ${fmt(sdMin)} to ${fmt(sdMax)}.`}>
        <line x1={L} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={L} y1={sy(YMAX)} x2={L} y2={sy(-YMAX)} stroke="var(--border-strong)" />
        <polygon points={[...up, ...dn].join(' ')} fill="var(--signal)" opacity="0.22" />
        <path d={mean} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {[0, 90, 180, 270, 360].map((d) => (
          <text key={d} x={sx((d * Math.PI) / 180)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{d}°</text>
        ))}
        {[-4, 0, 4].map((v) => (
          <text key={v} x={L - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v < 0 ? `−${-v}` : v}</text>
        ))}
        <text x={W - 8} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-secondary)">phase ωt</text>
        <text x={L + 4} y={12} fontSize="8" fill="var(--text-secondary)">field, in units of x</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Mean field at 0°: <b>{fmt(f.mean(0))}</b></span>
        <span>Noise, smallest: <b>{fmt(sdMin)}</b></span>
        <span>Noise, largest: <b>{fmt(sdMax)}</b></span>
      </p>
      <SettledReadout text={`${STATES.find((s) => s.value === kind).label}: noise between ${fmt(sdMin)} and ${fmt(sdMax)}.`} />
    </div>
  )
}
