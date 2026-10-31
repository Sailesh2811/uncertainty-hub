import { useState } from 'react'
import { kernelSE, shotsFor } from '../../../lib/ml/quantumKernels.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'

/**
 * Fig. - two circuits for one kernel entry, and what each costs in shots.
 *
 * The standard error of the estimate of k after S shots, against k, for
 * compute-uncompute, √(k(1 − k)/S), and for the swap test, √((1 − k²)/S).
 * The swap test is never better and is worst where kernels usually sit, at
 * small k.
 */

const W = 300
const H = 160
const SHOTS = [100, 1000, 10000]

export default function KqEstimators() {
  const [shots, setShots] = useState(1000)
  const [k, setK] = useState(0.25)
  const top = 1 / Math.sqrt(shots)
  const s = scales({ W, H, padL: 40, x0: 0, x1: 1, y0: 0, y1: top * 1.05 })
  const cu = kernelSE(k, shots, 'cu')
  const sw = kernelSE(k, shots, 'swap')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Shots per entry" options={SHOTS.map((v) => ({ value: v, label: `${v.toLocaleString('en-US')} shots` }))} value={shots} onChange={setShots} />
        <OsSlider label="Kernel value k" value={k} min={0.01} max={0.99} step={0.01} onChange={setK} aria="Kernel value k" show={(v) => v.toFixed(2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At k = ${k.toFixed(2)} and ${shots} shots the standard error is ${cu.toFixed(4)} for compute-uncompute and ${sw.toFixed(4)} for the swap test.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, top / 2, top]} fmtY={(v) => v.toFixed(3)} xLabel="kernel value k" yLabel="standard error" />
        <path d={path((v) => kernelSE(v, shots, 'cu'), 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((v) => kernelSE(v, shots, 'swap'), 0, 1, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1={s.sx(k)} y1={s.top} x2={s.sx(k)} y2={s.bottom} stroke="var(--border-strong)" />
        <text x={s.right - 2} y={s.top + 10} fontSize="8" textAnchor="end" fill="var(--text-secondary)">swap test (dashed)</text>
        <text x={s.right - 2} y={s.top + 21} fontSize="8" textAnchor="end" fill="var(--ch-accent)">compute-uncompute</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Compute-uncompute: <b>±{cu.toFixed(4)}</b></span>
        <span>Swap test: <b>±{sw.toFixed(4)}</b></span>
        <span>Shots for ±0.01: <b>{shotsFor(k, 0.01, 'cu').toLocaleString('en-US')}</b> against <b>{shotsFor(k, 0.01, 'swap').toLocaleString('en-US')}</b></span>
      </p>
    </div>
  )
}
