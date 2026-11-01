import { useMemo, useState } from 'react'
import { qwzChern, qwzGap } from '../../../lib/materials/topology.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The Chern number of the QWZ model.
 *
 * The Chern number of the lower band, computed by the Fukui-Hatsugai-Suzuki
 * lattice sum, against the mass m (dots), and the bulk gap (dashed line). The
 * number only changes where the gap closes, at m = −2, 0 and 2.
 */

const MS = [-3, -1, 1, 3]
const GRID = Array.from({ length: 25 }, (_, i) => -3 + i * 0.25)
const tick = (t) => (t < 0 ? `−${-t}` : String(t))

export default function TmChern() {
  const [m, setM] = useState(1)
  const data = useMemo(() => GRID.map((x) => ({ m: x, c: qwzChern(x, 12), gap: qwzGap(x) })), [])
  const s = scales({ W: 260, H: 160, padL: 26, padR: 10, padT: 10, padB: 28, x0: -3, x1: 3, y0: -1.5, y1: 2.2 })
  const gapPath = data.map((d, i) => `${i ? 'L' : 'M'}${s.sx(d.m).toFixed(1)} ${s.sy(d.gap).toFixed(1)}`).join('')
  const c = qwzChern(m)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Mass" options={MS.map((x) => ({ value: x, label: `m = ${tick(x)}` }))} value={m} onChange={setM} />
      </div>
      <svg viewBox="0 0 260 160" style={svgStyle(19)} role="img" aria-label={`Chern number against m; at m = ${m} it is ${c}.`}>
        <Axes s={s} xTicks={[-3, -2, -1, 0, 1, 2, 3]} fmtX={tick} yTicks={[-1, 0, 1, 2]} fmtY={tick} xLabel="m" y0Line={0} />
        <path d={gapPath} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
        {data.filter((d) => d.c !== null).map((d) => (
          <circle key={d.m} cx={s.sx(d.m)} cy={s.sy(d.c)} r="2.6" fill="var(--ch-accent, var(--accent))" />
        ))}
        <line x1={s.sx(m)} y1={s.top} x2={s.sx(m)} y2={s.bottom} stroke="var(--text-secondary)" strokeDasharray="2 3" />
      </svg>
      <p className="fig-dm-readout">
        <span>Chern number: <b>{c === null ? 'undefined' : tick(c)}</b></span>
        <span>Bulk gap: <b>{num(qwzGap(m), 2)}</b></span>
      </p>
    </div>
  )
}
