import { useState } from 'react'
import { ACTIVATIONS } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { scales, path, svgStyle, signed } from './deShared.js'

/**
 * Fig. - one neuron's three common activations. The weighted sum z runs
 * along the bottom; sigmoid, tanh and ReLU are drawn against it, and the
 * dots mark the value of each at the chosen z.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: -4, x1: 4, y0: -1.2, y1: 2, padL: 28 })
const KEYS = [
  { key: 'sigmoid', stroke: 'var(--ch-accent)', dash: null },
  { key: 'tanh', stroke: 'var(--text-primary)', dash: '5 3' },
  { key: 'relu', stroke: 'var(--signal)', dash: '2 2' },
]

export default function NnNeuron() {
  const [z, setZ] = useState(-0.5)
  const vals = Object.fromEntries(KEYS.map(({ key }) => [key, ACTIVATIONS[key].f(z)]))
  const fmt = (v) => signed(v, 3)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="z" value={z} min={-4} max={4} step={0.5} onChange={setZ} aria="Weighted sum z" show={(v) => signed(v, 1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Sigmoid, tanh and ReLU against z. At z = ${signed(z, 1)}: sigmoid ${fmt(vals.sigmoid)}, tanh ${fmt(vals.tanh)}, ReLU ${fmt(vals.relu)}.`}>
        <Axes s={s} xTicks={[-4, -2, 0, 2, 4]} yTicks={[-1, 0, 1, 2]} fmtX={(t) => signed(t)} fmtY={(t) => signed(t)} xLabel="z" y0Line={0} />
        {KEYS.map(({ key, stroke, dash }) => (
          <path key={key} d={path(ACTIVATIONS[key].f, -4, 4, s.sx, s.sy, 160, -1.2, 2)} fill="none" stroke={stroke} strokeWidth="1.8" strokeDasharray={dash ?? undefined} />
        ))}
        <line x1={s.sx(z)} y1={s.top} x2={s.sx(z)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="2 3" />
        {KEYS.map(({ key, stroke }) => (
          <circle key={key} cx={s.sx(z)} cy={s.sy(Math.min(2, vals[key]))} r="3.2" fill={stroke} />
        ))}
        <text x={s.sx(3.9)} y={s.sy(1) - 4} fontSize="8" textAnchor="end" fill="var(--ch-accent)">sigmoid</text>
        <text x={s.sx(-3.9)} y={s.sy(-1) - 4} fontSize="8" fill="var(--text-primary)">tanh</text>
        <text x={s.sx(1.9)} y={s.sy(1.9)} fontSize="8" fill="var(--signal)">ReLU</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Sigmoid: <b>{fmt(vals.sigmoid)}</b></span>
        <span>tanh: <b>{fmt(vals.tanh)}</b></span>
        <span>ReLU: <b>{fmt(vals.relu)}</b></span>
      </p>
      <SettledReadout text={`z ${signed(z, 1)}: sigmoid ${fmt(vals.sigmoid)}, tanh ${fmt(vals.tanh)}, ReLU ${fmt(vals.relu)}.`} />
    </div>
  )
}
