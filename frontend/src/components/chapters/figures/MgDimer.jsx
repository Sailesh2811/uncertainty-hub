import { useState } from 'react'
import { hubbardDimer } from '../../../lib/materials/magnetism.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Two electrons on two sites: the six levels against U/t, with
 * t = 1 eV. The triplet stays at 0, the ionic state rises as U, and the two
 * singlets repel. The gap from the lowest singlet to the triplet is the
 * exchange J, which tends to 4t²/U as U grows.
 */

const W = 280
const H = 190

export function DimerPlot({ U, s }) {
  const singlet = (u) => hubbardDimer(1, u).singlet
  const upper = (u) => hubbardDimer(1, u).levels[3].E
  return (
    <g>
      <path d={path(upper, 0, 12, s.sx, s.sy, 120, -3, 13)} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" />
      <path d={path((u) => u, 0, 12, s.sx, s.sy, 2)} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" strokeDasharray="4 3" />
      <path d={path(() => 0, 0, 12, s.sx, s.sy, 2)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" />
      <path d={path(singlet, 0, 12, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      <line x1={s.sx(U)} y1={s.sy(0)} x2={s.sx(U)} y2={s.sy(singlet(U))} stroke="var(--signal)" strokeWidth="2" />
      <circle cx={s.sx(U)} cy={s.sy(singlet(U))} r="3.5" fill="var(--signal)" />
    </g>
  )
}

export default function MgDimer() {
  const [U, setU] = useState(10)
  const d = hubbardDimer(1, U)
  const s = scales({ W, H, padL: 28, padR: 50, padT: 10, padB: 26, x0: 0, x1: 12, y0: -2.5, y1: 13 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="U / t" value={U} min={0} max={12} step={1} onChange={setU} aria="On-site repulsion over hopping" show={(v) => num(v, 0)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`U over t of ${U}: singlet at ${num(d.singlet, 3)} electronvolts, exchange J ${num(d.J, 3)}.`}>
        <Axes s={s} xTicks={[0, 4, 8, 12]} yTicks={[0, 4, 8, 12]} xLabel="U / t" yLabel="E (eV)" />
        <DimerPlot U={U} s={s} />
        <text x={s.right + 3} y={s.sy(hubbardDimer(1, 12).levels[3].E) + 3} fontSize="8" fill="var(--text-muted)">upper singlet</text>
        <text x={s.right + 3} y={s.sy(12) + 12} fontSize="8" fill="var(--text-muted)">ionic, U</text>
        <text x={s.right + 3} y={s.sy(0) - 3} fontSize="8" fill="var(--text-muted)">triplet</text>
        <text x={s.right + 3} y={s.sy(hubbardDimer(1, 12).singlet) + 9} fontSize="8" fill="var(--text-muted)">singlet</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Exchange J: <b>{num(d.J, 3)} eV</b></span>
        <span>4t²/U: <b>{U === 0 ? 'no limit' : `${num(d.Jlimit, 3)} eV`}</b></span>
        <span>Both on one site: <b>{num(d.double, 3)}</b></span>
      </p>
    </div>
  )
}
