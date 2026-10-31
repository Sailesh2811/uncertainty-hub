import { useState } from 'react'
import { svgStyle, scales, path, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './qnShared.js'
import { fitRun, fitData, fitTarget, FIT } from '../../../lib/ml/qnn.js'

/**
 * Fig. - fitting 0.8 cos(kx) with a one-qubit model that uploads x L times.
 * Each model is trained from the same seed by gradient descent with the
 * parameter-shift rule (lib/ml/qnn.js, FIT). Below the plot: the size of
 * each frequency in the trained model. Nothing appears above L.
 */

const W = 300
const H = 160
const BW = 300
const BH = 70

export default function QnFit() {
  const [k, setK] = useState(2)
  const [L, setL] = useState(1)
  const r = fitRun(k, L)
  const s = scales({ W, H, x0: -Math.PI, x1: Math.PI, y0: -1.05, y1: 1.05 })
  const data = fitData(k, FIT.N)
  const bx = (w) => 40 + w * 52
  const by = (a) => BH - 16 - (BH - 26) * Math.min(1, a)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Target frequency k" value={k} onChange={setK} options={[1, 2, 3].map((v) => ({ value: v, label: `cos ${v === 1 ? '' : v}x` }))} />
        <Chips label="Uploads L" value={L} onChange={setL} options={[1, 2, 3].map((v) => ({ value: v, label: `L = ${v}` }))} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Fitting 0.8 cos ${k}x with ${L} uploads. Final loss ${fmt(r.loss[r.loss.length - 1], 3)}.`}>
        <Axes s={s} xTicks={[-3, 0, 3]} yTicks={[-1, 0, 1]} xLabel="input x" yLabel="output" fmtX={(v) => signed(v)} fmtY={(v) => signed(v)} y0Line={0} />
        <path d={path(fitTarget(k), -Math.PI, Math.PI, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={path(r.f, -Math.PI, Math.PI, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {data.map((d) => <circle key={d.input[0]} cx={s.sx(d.input[0])} cy={s.sy(d.y)} r="2.2" fill="var(--text-secondary)" />)}
      </svg>
      <svg viewBox={`0 0 ${BW} ${BH}`} style={svgStyle(22)} role="img"
        aria-label={`Size of each frequency in the trained model: ${r.amps.map((a, w) => `frequency ${w}: ${fmt(a, 3)}`).join(', ')}.`}>
        <line x1={20} y1={BH - 16} x2={BW - 10} y2={BH - 16} stroke="var(--border-strong)" />
        {r.amps.map((a, w) => (
          <g key={w}>
            <rect x={bx(w) - 12} y={by(a)} width={24} height={BH - 16 - by(a)} fill={w <= L ? 'var(--ch-accent)' : 'var(--text-secondary)'} opacity="0.85" />
            <text x={bx(w)} y={BH - 5} fontSize="8" textAnchor="middle" fill="var(--text-muted)">ω = {w}</text>
            <text x={bx(w)} y={by(a) - 3} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{fmt(a, 2)}</text>
          </g>
        ))}
        <line x1={bx(L) + 26} y1={6} x2={bx(L) + 26} y2={BH - 16} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={bx(L) + 30} y={14} fontSize="7.5" fill="var(--text-muted)">reachable up to ω = L</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Angles: <b>{r.params}</b></span>
        <span>Loss before: <b>{fmt(r.loss[0], 3)}</b></span>
        <span>Loss after {FIT.steps} steps: <b>{fmt(r.loss[r.loss.length - 1], 3)}</b></span>
      </p>
      <SettledReadout text={`Target 0.8 cos ${k}x, ${L} uploads: loss after training ${fmt(r.loss[r.loss.length - 1], 3)}.`} />
    </div>
  )
}
