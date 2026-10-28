import { useState } from 'react'
import { hybridTrace, groverIterations } from '../../../lib/quantum/lowerBounds.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one query at a time.
 *
 * Two real Grover runs on N items: one with no marked item, one with item 0
 * marked. The dots are the measured distance ‖ψ_t − ψ_t^w‖ after t queries;
 * the line is the hybrid bound, which adds 2|α_w| = 2/√N per query (the
 * unmarked run stays at |s⟩, so α_w never changes). The dots never cross the
 * line, and they meet it after the first query.
 */

const SIZES = [16, 64, 256]
const W = 300
const H = 170
const P = 30

export default function LbOneQuery() {
  const [N, setN] = useState(16)
  const T = groverIterations(N) + 1
  const rows = hybridTrace(N, 0, T)
  const top = Math.max(2, rows[T].bound)
  const sx = (t) => P + (W - 2 * P) * (t / T)
  const sy = (v) => H - P - (H - 2 * P) * (v / top)
  const last = rows[groverIterations(N)]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Number of items N">
        {SIZES.map((s) => (
          <button key={s} type="button" className={`fig-dm-chip${N === s ? ' is-on' : ''}`} aria-pressed={N === s} onClick={() => setN(s)}>
            N = {s}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`N ${N}: after ${last.t} queries the distance is ${last.dist.toFixed(3)} and the bound ${last.bound.toFixed(3)}.`}>
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
        <line x1={P} y1={sy(2)} x2={W - P} y2={sy(2)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - P} y={sy(2) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">largest possible distance, 2</text>
        <polyline fill="none" stroke="var(--ch-accent)" strokeWidth="2" points={rows.map((r) => `${sx(r.t)},${sy(r.bound)}`).join(' ')} />
        {rows.map((r) => <circle key={r.t} cx={sx(r.t)} cy={sy(r.dist)} r="3.5" fill="var(--signal)" />)}
        {rows.filter((r) => T <= 8 || r.t % 2 === 0 || r.t === T).map((r) => (
          <text key={r.t} x={sx(r.t)} y={H - P + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{r.t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">queries t</text>
        <text x={P + 4} y={P - 18} fontSize="9" fill="var(--ch-accent)">bound Σ 2|α<tspan baselineShift="sub" fontSize="7">w</tspan>|</text>
        <text x={P + 90} y={P - 18} fontSize="9" fill="var(--signal)">measured ‖ψ<tspan baselineShift="sub" fontSize="7">t</tspan> − ψ<tspan baselineShift="sub" fontSize="7">t</tspan><tspan baselineShift="super" fontSize="7">w</tspan>‖</text>
      </svg>
      <p className="fig-dm-readout">
        <span>α<sub>w</sub> = 1/√N = <b>{rows[0].alpha.toFixed(4)}</b></span>
        <span>after {last.t}: distance <b>{last.dist.toFixed(3)}</b>, bound <b>{last.bound.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`N ${N}: after ${last.t} queries the distance is ${last.dist.toFixed(3)}, the bound ${last.bound.toFixed(3)}.`} />
    </div>
  )
}
