import { useState } from 'react'
import { addVec, scaleVec, vecLength, fmt } from '../../../lib/toolkit/vectorsAndKets.js'
import { Arrow, Grid } from './ketPlane.jsx'
import { plane } from './ketPlaneScale.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a vector is a list of numbers and an arrow.
 *
 * Two real vectors u and v in the plane. Their sum u + v adds entry by entry
 * and is the far corner of the parallelogram they span; c·u multiplies each
 * entry by c and stretches (or, for c < 0, reverses) the arrow.
 */

const SPAN = 6
const p = plane(250, 250 / (2 * SPAN + 1))
const list = (u) => `(${u.map((x) => fmt(x, 1).replace('.0', '')).join(', ')})`

function Slider({ label, value, min, max, step, onChange }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} aria-label={label} aria-valuetext={String(value)} />
      <b>{fmt(value, step < 1 ? 1 : 0)}</b>
    </label>
  )
}

export default function KetArrows() {
  const [u, setU] = useState([2, 1])
  const [v, setV] = useState([1, 3])
  const [c, setC] = useState(2)
  const sum = addVec(u, v)
  const cu = scaleVec(c, u)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="u first entry" value={u[0]} min={-3} max={3} step={1} onChange={(x) => setU([x, u[1]])} />
        <Slider label="u second entry" value={u[1]} min={-3} max={3} step={1} onChange={(x) => setU([u[0], x])} />
        <Slider label="v first entry" value={v[0]} min={-3} max={3} step={1} onChange={(x) => setV([x, v[1]])} />
        <Slider label="v second entry" value={v[1]} min={-3} max={3} step={1} onChange={(x) => setV([v[0], x])} />
        <Slider label="scale c" value={c} min={-2} max={2} step={0.5} onChange={setC} />
      </div>

      <svg viewBox={`0 0 ${p.size} ${p.size}`} role="img" style={{ maxWidth: '16rem', display: 'block', marginInline: 'auto' }}
        aria-label={`u is ${list(u)}, v is ${list(v)}, u plus v is ${list(sum)}, c times u is ${list(cu)}.`}>
        <Grid p={p} span={SPAN} />
        <line x1={p.x(u[0])} y1={p.y(u[1])} x2={p.x(sum[0])} y2={p.y(sum[1])} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <line x1={p.x(v[0])} y1={p.y(v[1])} x2={p.x(sum[0])} y2={p.y(sum[1])} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <Arrow p={p} to={cu} color="var(--ch-accent)" width={1.5} dash="4 3" label="cu" labelDy={12} />
        <Arrow p={p} to={u} color="var(--ch-accent)" label="u" />
        <Arrow p={p} to={v} color="var(--text-secondary)" label="v" />
        <Arrow p={p} to={sum} color="var(--text-primary)" width={2.5} label="u + v" />
      </svg>

      <p className="fig-dm-readout">
        <span>u + v = <b>{list(sum)}</b></span>
        <span>cu = <b>{list(cu)}</b></span>
        <span>length of u + v = <b>{fmt(vecLength(sum))}</b></span>
      </p>
      <SettledReadout text={`u plus v is ${list(sum)}, length ${fmt(vecLength(sum))}. c times u is ${list(cu)}.`} />
    </div>
  )
}
