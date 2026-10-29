import { useState } from 'react'
import { twoLevel } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { scales, svgStyle, signed } from './deShared.js'

/**
 * Fig. - an avoided crossing, where non-degenerate perturbation theory fails.
 *
 * Level |a⟩ sits at 0 and level |b⟩ at Δ, swept from −1 to 1 through zero.
 * Thin lines: the uncoupled levels, which cross at Δ = 0. Solid: the exact
 * levels with coupling g, which never meet: the closest they come is 2g.
 * Dashed: the second-order estimate for |a⟩, −g²/Δ, which runs off to
 * infinity at the crossing.
 */

const W = 280
const H = 190
const s = scales({ W, H, x0: -1, x1: 1, y0: -1.2, y1: 1.2 })
const clip = (v) => Math.max(-1.2, Math.min(1.2, v))

function branch(f, a, b, n = 200) {
  let d = ''
  for (let i = 0; i <= n; i += 1) {
    const x = a + ((b - a) * i) / n
    d += `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(clip(f(x))).toFixed(1)}`
  }
  return d
}

export default function AmCrossing() {
  const [g, setG] = useState(0.1)
  const [d, setD] = useState(0.5)
  const r = twoLevel(d, g)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>g</span>
          <input type="range" min="0.05" max="0.3" step="0.05" value={g} onChange={(e) => setG(Number(e.target.value))}
            aria-label="Coupling g" aria-valuetext={g.toFixed(2)} />
          <b>{g.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Δ</span>
          <input type="range" min="-1" max="1" step="0.05" value={d} onChange={(e) => setD(Number(e.target.value))}
            aria-label="Detuning Delta" aria-valuetext={d.toFixed(2)} />
          <b>{signed(d, 2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Coupling ${g.toFixed(2)}, detuning ${d.toFixed(2)}: the levels are ${r.exact[0].toFixed(3)} and ${r.exact[1].toFixed(3)}, at least ${(2 * g).toFixed(2)} apart.`}>
        <Axes s={s} xTicks={[-1, -0.5, 0, 0.5, 1]} fmtX={(v) => signed(v, 1)} yTicks={[-1, 0, 1]} fmtY={(v) => signed(v)} xLabel="Δ" />
        <line x1={s.left} y1={s.sy(0)} x2={s.right} y2={s.sy(0)} stroke="var(--border-strong)" strokeWidth="0.8" />
        <line x1={s.sx(-1)} y1={s.sy(-1)} x2={s.sx(1)} y2={s.sy(1)} stroke="var(--border-strong)" strokeWidth="0.8" />
        <path d={branch((x) => twoLevel(x, g).exact[0], -1, 1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={branch((x) => twoLevel(x, g).exact[1], -1, 1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={branch((x) => -(g * g) / x, 0.01, 1)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={branch((x) => -(g * g) / x, -1, -0.01)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <line x1={s.sx(d)} y1={s.top} x2={s.sx(d)} y2={s.bottom} stroke="var(--border-strong)" />
        <circle cx={s.sx(d)} cy={s.sy(r.exactA)} r="3.5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>|a⟩, exact: <b>{signed(r.exactA, 4)}</b></span>
        <span>|a⟩, second order: <b>{d === 0 ? '∞' : signed(r.secondA, 4)}</b></span>
        <span>Gap: <b>{r.split.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${d.toFixed(2)}: level a is ${r.exactA.toFixed(4)} exactly; second order gives ${d === 0 ? 'infinity' : r.secondA.toFixed(4)}.`} />
    </div>
  )
}
