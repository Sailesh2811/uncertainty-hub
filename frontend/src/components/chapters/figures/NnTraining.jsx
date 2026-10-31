import { useState } from 'react'
import { moonsComparison } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - training curves on the moons data. Three runs of 300 full-batch
 * epochs from the same seeded start: no hidden layer with SGD, a 2-4-1 tanh
 * network with SGD at η = 0.5, and the same network with Adam at η = 0.05.
 * The slider reads all three losses at one epoch.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 300, y0: 0, y1: 0.6, padL: 30 })
const RUNS = [
  { key: 'line', label: 'No hidden layer, SGD', stroke: 'var(--text-secondary)', dash: '2 2' },
  { key: 'sgd', label: '2-4-1, SGD', stroke: 'var(--text-primary)', dash: '5 3' },
  { key: 'adam', label: '2-4-1, Adam', stroke: 'var(--ch-accent)', dash: null },
]

const poly = (h) => h.map((v, i) => `${i ? 'L' : 'M'}${s.sx(i).toFixed(1)} ${s.sy(Math.min(0.6, v)).toFixed(1)}`).join('')

export default function NnTraining() {
  const [ep, setEp] = useState(300)
  const runs = moonsComparison()
  const at = Object.fromEntries(RUNS.map(({ key }) => [key, runs[key].history[ep]]))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Epoch" value={ep} min={0} max={300} step={10} onChange={setEp} aria="Epoch" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Loss against epoch on the moons data. At epoch ${ep}: no hidden layer ${at.line.toFixed(4)}, SGD ${at.sgd.toFixed(4)}, Adam ${at.adam.toFixed(4)}.`}>
        <Axes s={s} xTicks={[0, 100, 200, 300]} yTicks={[0, 0.2, 0.4, 0.6]} fmtY={(t) => t.toFixed(1)} xLabel="epoch" yLabel="loss" />
        {RUNS.map(({ key, stroke, dash }) => (
          <path key={key} d={poly(runs[key].history)} fill="none" stroke={stroke} strokeWidth="1.8" strokeDasharray={dash ?? undefined} />
        ))}
        <line x1={s.sx(ep)} y1={s.top} x2={s.sx(ep)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="2 3" />
        {RUNS.map(({ key, label, stroke }, i) => (
          <text key={key} x={s.right - 2} y={s.top + 10 + i * 10} fontSize="7.5" textAnchor="end" fill={stroke}>{label}</text>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>No hidden layer: <b>{at.line.toFixed(4)}</b></span>
        <span>SGD: <b>{at.sgd.toFixed(4)}</b></span>
        <span>Adam: <b>{at.adam.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Epoch ${ep}: no hidden layer ${at.line.toFixed(4)}, SGD ${at.sgd.toFixed(4)}, Adam ${at.adam.toFixed(4)}.`} />
    </div>
  )
}
