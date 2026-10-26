import { useState } from 'react'
import { ket, norm, normalise, fmt } from '../../../lib/toolkit/vectorsAndKets.js'
import { Arrow, Grid } from './ketPlane.jsx'
import { plane } from './ketPlaneScale.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - normalising a vector.
 *
 * A real column (a, b) drawn as an arrow, the circle of length 1, and the
 * normalised arrow (a, b)/‖(a, b)‖ that lies on the circle and points the
 * same way. Dividing by the length keeps the direction and fixes the length
 * at 1, so the squared entries then add to 1.
 */

const SPAN = 3
const p = plane(240, 240 / (2 * SPAN + 1))

function Slider({ label, value, onChange }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={-3} max={3} step={0.5} value={value}
        onChange={(e) => onChange(Number(e.target.value))} aria-label={label} aria-valuetext={String(value)} />
      <b>{fmt(value, 1)}</b>
    </label>
  )
}

export default function KetNormalise() {
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)
  const v = ket(a, b)
  const len = norm(v)
  const zero = len < 1e-12
  const u = normalise(v)
  const ua = u[0].re
  const ub = u[1].re

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Slider label="a, the |0⟩ entry" value={a} onChange={setA} />
        <Slider label="b, the |1⟩ entry" value={b} onChange={setB} />
      </div>

      <svg viewBox={`0 0 ${p.size} ${p.size}`} role="img" style={{ maxWidth: '15rem', display: 'block', marginInline: 'auto' }}
        aria-label={zero ? 'The zero vector cannot be normalised.' : `The vector (${fmt(a, 1)}, ${fmt(b, 1)}) has length ${fmt(len)}. Normalised it is (${fmt(ua)}, ${fmt(ub)}) on the unit circle.`}>
        <Grid p={p} span={SPAN} />
        <circle cx={p.x(0)} cy={p.y(0)} r={p.unit} fill="none" stroke="var(--ch-accent)" strokeDasharray="3 3" />
        <Arrow p={p} to={[a, b]} color="var(--text-secondary)" label="(a, b)" />
        {!zero && <Arrow p={p} to={[ua, ub]} color="var(--ch-accent)" width={2.5} label="unit" labelDx={-28} labelDy={14} />}
        <text x={p.x(0) + p.unit * 0.72} y={p.y(0) + p.unit * 0.95} fontSize="9" fill="var(--text-muted)">length 1</text>
      </svg>

      <p className="fig-dm-readout">
        <span>length = √(a² + b²) = <b>{fmt(len)}</b></span>
        {zero ? <span>The zero vector has no direction to keep.</span> : (
          <>
            <span>factor 1/length = <b>{fmt(1 / len)}</b></span>
            <span>normalised = <b>({fmt(ua)}, {fmt(ub)})</b></span>
            <span>squares add to <b>{fmt(ua * ua + ub * ub)}</b></span>
          </>
        )}
      </p>
      <SettledReadout text={zero ? 'The zero vector cannot be normalised.' : `Length ${fmt(len)}. Multiply by ${fmt(1 / len)} to get (${fmt(ua)}, ${fmt(ub)}).`} />
    </div>
  )
}
