import { useState } from 'react'
import { svgStyle, scales, path, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './qnShared.js'
import { output } from '../../../lib/ml/qnn.js'

/**
 * Fig. - the smallest quantum neural network: |0⟩, encode x with RX(x),
 * turn by a trainable RY(θ), read ⟨Z⟩. The output is cos θ · cos x, so the
 * one angle sets the amplitude of a cosine. The target 0.8 cos x (dashed)
 * is reached at cos θ = 0.8.
 */

const W = 300
const H = 170
const MODEL = { n: 1, ops: [{ g: 'rx', q: 0, x: 0 }, { g: 'ry', q: 0, p: 0 }], readout: [0] }

function Box({ x, label }) {
  return (
    <g>
      <rect x={x} y={4} width={44} height={18} rx={3} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      <text x={x + 22} y={16} fontSize="8.5" textAnchor="middle" fill="var(--text-primary)">{label}</text>
    </g>
  )
}

export default function QnModel() {
  const [theta, setTheta] = useState(0.6)
  const s = scales({ W, H, padT: 34, x0: -Math.PI, x1: Math.PI, y0: -1.05, y1: 1.05 })
  const f = (x) => output(MODEL, [theta], [x])
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Trainable angle θ" value={theta} min={0} max={3.1} step={0.05} onChange={setTheta} aria="Trainable angle theta in radians" show={(v) => `${v.toFixed(2)} rad`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Model output against x. With theta ${theta.toFixed(2)} the output is ${fmt(Math.cos(theta), 3)} times cos x. The dashed target is 0.8 cos x.`}>
        <line x1={20} y1={13} x2={W - 20} y2={13} stroke="var(--border-strong)" />
        <text x={14} y={16} fontSize="8.5" textAnchor="end" fill="var(--text-secondary)">|0⟩</text>
        <Box x={70} label="RX(x)" />
        <Box x={140} label="RY(θ)" />
        <Box x={210} label="read Z" />
        <Axes s={s} xTicks={[-3, 0, 3]} yTicks={[-1, 0, 1]} xLabel="input x" yLabel="output ⟨Z⟩" fmtX={(v) => signed(v)} fmtY={(v) => signed(v)} y0Line={0} />
        <path d={path((x) => 0.8 * Math.cos(x), -Math.PI, Math.PI, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={path(f, -Math.PI, Math.PI, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>
      <p className="fig-dm-readout">
        <span>Amplitude cos θ: <b>{fmt(Math.cos(theta), 3)}</b></span>
        <span>Target amplitude: <b>0.800</b></span>
        <span>Output at x = 0: <b>{fmt(f(0), 3)}</b></span>
      </p>
      <SettledReadout text={`Theta ${theta.toFixed(2)}: output amplitude ${fmt(Math.cos(theta), 3)}.`} />
    </div>
  )
}
