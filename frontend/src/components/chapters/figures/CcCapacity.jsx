import { useState } from 'react'
import { bscCapacity, bscMutualInfo } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the mutual information of a BSC against the input bias q.
 *
 * The curve is I(X;Y) = h(q(1 − p) + (1 − q)p) − h(p) for the chosen flip
 * probability p; the dot is the chosen q. The curve peaks at q = ½, and the
 * peak is the capacity 1 − h(p), drawn as the dashed line.
 */

const W = 280
const H = 150
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1 })

export default function CcCapacity() {
  const [p, setP] = useState(0.1)
  const [q, setQ] = useState(0.2)
  const C = bscCapacity(p)
  const r = bscMutualInfo(q, p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Flip p" value={p} min={0} max={0.5} step={0.01} onChange={setP} aria="Flip probability" show={(v) => v.toFixed(2)} />
        <OsSlider label="Input bias q" value={q} min={0} max={1} step={0.05} onChange={setQ} aria="Probability the input is 1" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Mutual information against input bias for flip probability ${p.toFixed(2)}. At q ${q.toFixed(2)} it is ${r.I.toFixed(3)} bits; the capacity is ${C.toFixed(3)} bits.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="q = P(X = 1)" yLabel="I(X;Y), bits" fmtX={(v) => v.toFixed(1)} fmtY={(v) => v.toFixed(1)} />
        <line x1={s.left} x2={s.right} y1={s.sy(C)} y2={s.sy(C)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <path d={path((x) => bscMutualInfo(x, p).I, 0, 1, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(q)} cy={s.sy(r.I)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>P(Y = 1): <b>{r.y1.toFixed(3)}</b></span>
        <span>H(Y): <b>{r.HY.toFixed(3)}</b></span>
        <span>H(Y|X) = h(p): <b>{r.HYgX.toFixed(3)}</b></span>
        <span>I(X;Y): <b>{r.I.toFixed(3)} bits</b></span>
        <span>Capacity: <b>{C.toFixed(3)} bits</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}, q ${q.toFixed(2)}: mutual information ${r.I.toFixed(3)} bits, capacity ${C.toFixed(3)} bits.`} />
    </div>
  )
}
