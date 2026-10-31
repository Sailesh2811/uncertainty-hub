import { useMemo, useState } from 'react'
import { qwzStripPoints, qwzStripMinEnergy, STRIP_NY } from '../../../lib/materials/topology.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - A strip of Chern insulator.
 *
 * The QWZ model cut to a strip 12 rows wide, still periodic along x. Every
 * energy at each kx is a dot. For m = 1 (Chern number 1) two lines cross the
 * gap, one on each edge; for m = 3 (Chern number 0) the gap is empty.
 */

const MS = [1, 3]
const tick = (t) => (t < 0 ? `−${-t}` : String(t))

export function StripPlot({ m, pts }) {
  const s = scales({ W: 260, H: 170, padL: 26, padR: 10, padT: 10, padB: 28, x0: -Math.PI, x1: Math.PI, y0: -4.5, y1: 4.5 })
  return (
    <svg viewBox="0 0 260 170" style={svgStyle(19)} role="img" aria-label={`Strip spectrum for m = ${m}.`}>
      <Axes s={s} xTicks={[-Math.PI, 0, Math.PI]} fmtX={(t) => (t === 0 ? '0' : t < 0 ? '−π' : 'π')} yTicks={[-4, 0, 4]} fmtY={tick} xLabel="kx" yLabel="E" y0Line={0} />
      {pts.map(([k, E], i) => (
        <circle key={i} cx={s.sx(k)} cy={s.sy(E)} r="1.3"
          fill={Math.abs(E) < 0.8 ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'} />
      ))}
    </svg>
  )
}

export default function TmStrip() {
  const [m, setM] = useState(1)
  const pts = useMemo(() => qwzStripPoints(m, STRIP_NY), [m])
  const low = useMemo(() => qwzStripMinEnergy(m, STRIP_NY), [m])
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Mass" options={MS.map((x) => ({ value: x, label: `m = ${x}` }))} value={m} onChange={setM} />
      </div>
      <StripPlot m={m} pts={pts} />
      <p className="fig-dm-readout">
        <span>Smallest |E| on the strip: <b>{num(low, 3)}</b></span>
      </p>
    </div>
  )
}
