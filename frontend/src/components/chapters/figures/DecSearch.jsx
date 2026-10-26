import { useMemo, useState } from 'react'
import { searchHT, rz, rad, rossSelingerT } from '../../../lib/quantum/decompose.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - approximating Rz(θ) with words in H and T, by brute force.
 *
 * Every word of H and T up to length 20 is multiplied out (words containing
 * HH or eight T in a row are skipped, since both are the identity), and the
 * best phase-free distance to Rz(θ) is kept for each length. The curve falls
 * in rare steps: short words reach very few unitaries, so a search this naive
 * is hopeless for small errors. That is why compilers use Solovay-Kitaev or
 * the number-theoretic method of Ross and Selinger instead.
 */

const MAX_LEN = 20
const ANGLES = [22.5, 30, 60, 100]
const W = 300
const H = 160
const L = 34
const B = 24
const sx = (len) => L + ((W - L - 10) * len) / MAX_LEN
const sy = (e, top) => H - B - ((H - B - 12) * e) / top

export default function DecSearch() {
  const [theta, setTheta] = useState(22.5)
  const rows = useMemo(() => searchHT(rz(rad(theta)), MAX_LEN), [theta])
  const top = Math.max(0.2, rows[0].err * 1.05)
  const last = rows[MAX_LEN]
  const tried = rows.reduce((acc, r) => acc + r.tried, 0)
  const path = rows.map((r, i) => {
    const y = sy(r.err, top)
    return i === 0 ? `M${sx(0)},${y}` : `H${sx(r.length)} V${y}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Target angle θ">
        {ANGLES.map((a) => (
          <button key={a} type="button" aria-pressed={theta === a} className={`fig-dm-chip${theta === a ? ' is-on' : ''}`} onClick={() => setTheta(a)}>θ = {a}°</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Best error for Rz(${theta}°) against word length. Length 0 gives ${rows[0].err.toFixed(3)}, length ${MAX_LEN} gives ${last.err.toFixed(3)}.`}>
        <line x1={L} y1={H - B} x2={W - 8} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1="8" x2={L} y2={H - B} stroke="var(--border)" />
        {[0, 5, 10, 15, 20].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        {[0, top / 2, top].map((v) => (
          <text key={v} x={L - 4} y={sy(v, top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v.toFixed(2)}</text>
        ))}
        <text x={(W + L) / 2} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">word length</text>
        <path d={path} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {rows.filter((r, i) => i > 0 && r.err < rows[i - 1].err - 1e-9).map((r) => (
          <circle key={r.length} cx={sx(r.length)} cy={sy(r.err, top)} r="3.5" fill="var(--signal)" />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Best error at length {MAX_LEN}: <b>{last.err.toFixed(3)}</b></span>
        <span>Word: <b>{last.word || 'empty (do nothing)'}</b></span>
        <span>T gates: <b>{last.tCount}</b></span>
        <span>Words tried: <b>{tried.toLocaleString('en-US')}</b></span>
        <span>3 log₂(1/ε) at this error: <b>{rossSelingerT(last.err).toFixed(1)}</b></span>
      </p>
      <SettledReadout text={`Rz(${theta} degrees): best error ${last.err.toFixed(3)} at length ${MAX_LEN}, with ${last.tCount} T gates.`} />
    </div>
  )
}
