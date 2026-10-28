import { useMemo, useState } from 'react'
import {
  fidelity, traceDistance, rhoFromBloch, randomBloch, seededRng, fuchsBounds, blochLength,
} from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - fidelity and trace distance bound each other.
 *
 * Each dot is one pair of qubit states drawn at random from the ball (a fixed
 * seed, so the picture is the same for every reader). The horizontal axis is
 * the fidelity F, the vertical axis the trace distance D. The two curves are
 * Fuchs and van de Graaf's bounds, 1 − √F below and √(1 − F) above. Every dot
 * falls between them. Pure pairs, which the toggle draws instead, sit on the
 * upper curve exactly.
 */

const W = 280
const H = 220
const PAD = 30
const sx = (F) => PAD + (W - 2 * PAD) * F
const sy = (D) => H - PAD - (H - 2 * PAD) * D

function samplePairs(pure) {
  const rng = seededRng(pure ? 5 : 3)
  const out = []
  for (let i = 0; i < 140; i++) {
    let r = randomBloch(rng)
    let s = randomBloch(rng)
    if (pure) {
      const lr = blochLength(r) || 1
      const ls = blochLength(s) || 1
      r = { x: r.x / lr, y: r.y / lr, z: r.z / lr }
      s = { x: s.x / ls, y: s.y / ls, z: s.z / ls }
    }
    const a = rhoFromBloch(r)
    const b = rhoFromBloch(s)
    out.push({ F: fidelity(a, b), D: traceDistance(a, b) })
  }
  return out
}

const curve = (f) => Array.from({ length: 51 }, (_, i) => i / 50).map((F) => `${sx(F)},${sy(f(F))}`).join(' ')

export default function DistBounds() {
  const [pure, setPure] = useState(false)
  const pts = useMemo(() => samplePairs(pure), [pure])
  const inside = pts.filter((p) => {
    const { lower, upper } = fuchsBounds(p.F)
    return p.D >= lower - 1e-9 && p.D <= upper + 1e-9
  }).length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Which pairs">
        <button type="button" aria-pressed={!pure} className={`fig-dm-chip${!pure ? ' is-on' : ''}`} onClick={() => setPure(false)}>Any states</button>
        <button type="button" aria-pressed={pure} className={`fig-dm-chip${pure ? ' is-on' : ''}`} onClick={() => setPure(true)}>Pure states only</button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img"
        aria-label={`${pts.length} random pairs plotted as trace distance against fidelity. All ${inside} lie between the curves 1 minus root F and root of 1 minus F.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <text x={sx(v)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{v}</text>
            <text x={PAD - 5} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
          </g>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">fidelity F</text>
        <text x="10" y={H / 2} fontSize="10" textAnchor="middle" fill="var(--text-secondary)" transform={`rotate(-90 10 ${H / 2})`}>trace distance D</text>
        <polyline points={curve((F) => Math.sqrt(1 - F))} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <polyline points={curve((F) => 1 - Math.sqrt(F))} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray="4 3" />
        {pts.map((p, i) => <circle key={i} cx={sx(p.F)} cy={sy(p.D)} r="2.2" fill="var(--text-secondary)" opacity="0.7" />)}
      </svg>

      <p className="fig-dm-readout">
        <span>Pairs drawn: <b>{pts.length}</b></span>
        <span>Between the bounds: <b>{inside}</b></span>
        <span>Solid: √(1 − F). Dashed: 1 − √F.</span>
      </p>
      <SettledReadout text={`${pure ? 'Pure' : 'Random'} pairs: ${inside} of ${pts.length} lie between the two bounds.`} />
    </div>
  )
}
