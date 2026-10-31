import { useState } from 'react'
import { homodyne, heterodyne, heterodyneSamples, rFromDb } from '../../../lib/sensing/photodetection.js'
import { Chips } from './snShared.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales } from './deShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - heterodyne reads both quadratures and pays one vacuum unit.
 *
 * 400 seeded heterodyne outcomes (x, p) as dots. The dashed ellipse is the
 * state's own one-standard-deviation spread in x and p, which homodyne would
 * find one quadrature at a time. The solid ellipse is the heterodyne spread:
 * each variance plus ½. For the vacuum the radius goes from √½ to 1, twice
 * the variance. For 10 dB of squeezing the narrow axis grows from 0.05 to
 * 0.55, so most of the squeezing is hidden.
 */

const STATES = [
  { value: 'vacuum', label: 'Vacuum' },
  { value: 'coherent', label: 'Coherent, α = 2' },
  { value: 'squeezed', label: 'Squeezed, 10 dB' },
]

const stateOf = (id) => ({
  vacuum: { kind: 'vacuum' },
  coherent: { kind: 'coherent', alpha: 2, phase: 0 },
  squeezed: { kind: 'squeezed', r: rFromDb(10) },
}[id])

const W = 230
const H = 230
const R = 5

export default function QdHeterodyne() {
  const [id, setId] = useState('vacuum')
  const st = stateOf(id)
  const hx = homodyne(st, 0)
  const hp = homodyne(st, Math.PI / 2)
  const het = heterodyne(st)
  const pts = heterodyneSamples(st, 1, 400, 7)
  const s = scales({ W, H, padL: 24, padB: 22, x0: -R, x1: R, y0: -R, y1: R })
  const rx = (v) => s.sx(Math.sqrt(v)) - s.sx(0)
  const ry = (v) => s.sy(0) - s.sy(Math.sqrt(v))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Signal state" options={STATES} value={id} onChange={setId} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(17)} role="img"
        aria-label={`Heterodyne outcomes. Variance in x ${het.x.variance.toFixed(2)}, in p ${het.p.variance.toFixed(2)}, against ${hx.variance.toFixed(2)} and ${hp.variance.toFixed(2)} for homodyne.`}>
        <Axes s={s} xTicks={[-4, 0, 4]} yTicks={[-4, 0, 4]} fmtX={(t) => (t < 0 ? `−${-t}` : `${t}`)} fmtY={(t) => (t < 0 ? `−${-t}` : `${t}`)} xLabel="x" yLabel="p" />
        {pts.map(([x, p], i) => (
          Math.abs(x) < R && Math.abs(p) < R
            ? <circle key={i} cx={s.sx(x)} cy={s.sy(p)} r="1.4" fill="var(--signal)" opacity="0.45" />
            : null
        ))}
        <ellipse cx={s.sx(hx.mean)} cy={s.sy(hp.mean)} rx={rx(hx.variance)} ry={ry(hp.variance)} fill="none" stroke="var(--text-primary)" strokeDasharray="4 3" />
        <ellipse cx={s.sx(het.x.mean)} cy={s.sy(het.p.mean)} rx={rx(het.x.variance)} ry={ry(het.p.variance)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Homodyne variances x, p: <b>{hx.variance.toFixed(2)}, {hp.variance.toFixed(2)}</b></span>
        <span>Heterodyne variances x, p: <b>{het.x.variance.toFixed(2)}, {het.p.variance.toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${id}: heterodyne variances ${het.x.variance.toFixed(2)} and ${het.p.variance.toFixed(2)}.`} />
    </div>
  )
}
