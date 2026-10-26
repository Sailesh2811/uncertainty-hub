import { useState } from 'react'
import { mosca } from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Mosca's inequality as two bars on one time axis.
 *
 * The upper bar is x + y: the migration takes y years, and data sent on the
 * last day before it finishes must stay secret x years after that. The lower
 * bar is z, the years until a cryptographically relevant quantum computer.
 * Wherever the upper bar runs past the lower one, recorded traffic can be
 * read while it still matters. The numbers are the reader's own estimates;
 * the figure predicts nothing.
 */

const W = 300
const H = 120
const L = 40
const R = 12
const MAX = 50
const sx = (t) => L + (W - L - R) * (t / MAX)

function Slider({ label, value, set, min, max, aria }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step="1" value={value} onChange={(e) => set(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value} years`} />
      <b>{value}</b>
    </label>
  )
}

export default function PqcMosca() {
  const [x, setX] = useState(10)
  const [y, setY] = useState(5)
  const [z, setZ] = useState(12)
  const r = mosca({ x, y, z })
  const verdict = r.late
    ? `Late by ${-r.margin} year${r.margin === -1 ? '' : 's'}: data sent near the end of the migration is still secret-worthy when the machine arrives.`
    : `Not late: ${r.margin} year${r.margin === 1 ? '' : 's'} to spare.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="x, keep secret" value={x} set={setX} min={0} max={30} aria="x, years the data must stay secret" />
        <Slider label="y, migrate" value={y} set={setY} min={0} max={20} aria="y, years to migrate" />
        <Slider label="z, until a CRQC" value={z} set={setZ} min={1} max={40} aria="z, years until a cryptographically relevant quantum computer" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`x plus y is ${r.total} years against z of ${z} years. ${verdict}`}>
        <text x={L - 4} y="34" fontSize="9" textAnchor="end" fill="var(--text-secondary)">x + y</text>
        <rect x={sx(0)} y="22" width={sx(y) - sx(0)} height="16" fill="var(--ch-accent)" opacity="0.55" />
        <rect x={sx(y)} y="22" width={sx(y + x) - sx(y)} height="16" fill="var(--ch-accent)" />
        {y > 2 && <text x={(sx(0) + sx(y)) / 2} y="33" fontSize="8" textAnchor="middle" fill="var(--on-accent)">y</text>}
        {x > 2 && <text x={(sx(y) + sx(x + y)) / 2} y="33" fontSize="8" textAnchor="middle" fill="var(--on-accent)">x</text>}
        <text x={L - 4} y="66" fontSize="9" textAnchor="end" fill="var(--text-secondary)">z</text>
        <rect x={sx(0)} y="54" width={sx(z) - sx(0)} height="16" fill="var(--border-strong)" />
        <line x1={sx(z)} y1="14" x2={sx(z)} y2="78" stroke="var(--text-primary)" strokeDasharray="3 3" />
        {r.late && (
          <rect x={sx(z)} y="20" width={sx(Math.min(r.total, MAX)) - sx(z)} height="20" fill="none"
            stroke="var(--warning)" strokeWidth="2" />
        )}
        <line x1={L} y1="86" x2={W - R} y2="86" stroke="var(--border)" />
        {[0, 10, 20, 30, 40, 50].map((t) => (
          <text key={t} x={sx(t)} y="98" fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={(L + W - R) / 2} y="114" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">years from today</text>
      </svg>

      <p className="fig-dm-readout">
        <span>x + y = <b>{r.total}</b></span>
        <span>z = <b>{z}</b></span>
        <span>{verdict}</span>
      </p>
      <SettledReadout text={`x ${x}, y ${y}, z ${z}. ${verdict}`} />
    </div>
  )
}
