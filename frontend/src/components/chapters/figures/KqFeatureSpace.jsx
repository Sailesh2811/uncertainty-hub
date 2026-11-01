import { useState } from 'react'
import { angleKernel, rbfKernel, featureDimension } from '../../../lib/ml/quantumKernels.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'

/**
 * Fig. - a kernel is a similarity that falls with distance.
 *
 * Two one-input kernels against the gap Δ between two points: the angle map
 * on one qubit, cos²(Δ/2), and the RBF kernel exp(−Δ²/2). Both are 1 at Δ = 0
 * and fall as the points move apart. The readout gives the feature space each
 * one lives in: a qubit is a vector of 2 amplitudes, n qubits of 2ⁿ.
 */

const W = 300
const H = 160
const s = scales({ W, H, x0: 0, x1: Math.PI, y0: 0, y1: 1 })

export default function KqFeatureSpace() {
  const [d, setD] = useState(1)
  const [n, setN] = useState(2)
  const q = angleKernel([0], [d])
  const r = rbfKernel([0], [d], 0.5)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Gap Δ" value={d} min={0} max={3.14} step={0.01} onChange={setD} aria="Gap between the two inputs" show={(v) => v.toFixed(2)} />
        <OsSlider label="Qubits n" value={n} min={1} max={10} step={1} onChange={setN} aria="Number of qubits" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At a gap of ${d.toFixed(2)} the angle-map kernel is ${q.toFixed(3)} and the RBF kernel is ${r.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 0.5, 1]} xLabel="gap Δ" yLabel="k" />
        <path d={path((v) => angleKernel([0], [v]), 0, Math.PI, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((v) => rbfKernel([0], [v], 0.5), 0, Math.PI, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1={s.sx(d)} y1={s.top} x2={s.sx(d)} y2={s.bottom} stroke="var(--border-strong)" />
        <circle cx={s.sx(d)} cy={s.sy(q)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={s.sx(d)} cy={s.sy(r)} r="3" fill="var(--text-secondary)" />
        <text x={s.right - 2} y={s.top + 10} fontSize="8" textAnchor="end" fill="var(--ch-accent)">angle map, one qubit</text>
        <text x={s.right - 2} y={s.top + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">RBF, γ = 0.5 (dashed)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Angle map: <b>{q.toFixed(3)}</b></span>
        <span>RBF: <b>{r.toFixed(3)}</b></span>
        <span>{n} qubit{n === 1 ? '' : 's'}: a feature vector of <b>{featureDimension(n).toLocaleString('en-US')}</b> amplitudes</span>
      </p>
    </div>
  )
}
