import { useState } from 'react'
import { BELOW_2024, projectEps, distanceFromAnchor, patchQubits } from '../../../lib/ft/roadmap.js'
import { svgStyle, lin, logScale } from './snScales.js'
import { Pow10 } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num, sci, whole } from './nlShared.js'

/**
 * Fig. - What Λ buys: logical error per cycle against code distance.
 *
 * Anchored at the 2024 below threshold experiment, distance 7 at 0.143% per
 * cycle, and projected with a suppression factor Λ per step of two in
 * distance. The slider sets Λ from the measured 2.14 up to 6. The measured
 * point is drawn in the signal colour; the line is a projection. The dotted
 * line is a target of one error in a million cycles, and the readout gives
 * the distance that reaches it and the physical qubits per logical qubit at
 * about 2d².
 */

const LAMBDAS = [2.14, 3, 4, 6]
const W = 280
const H = 190

export default function NrLambda() {
  const [k, setK] = useState(0)
  const anchor = { ...BELOW_2024, lambda: LAMBDAS[k] }
  const left = 30
  const right = W - 10
  const top = 8
  const bottom = H - 26
  const sx = lin(3, 31, left, right)
  const sy = logScale(1e-8, 1e-1, bottom, top)
  const d = distanceFromAnchor(1e-6, anchor)
  let p = ''
  for (let x = 3; x <= 31; x += 2) p += `${x === 3 ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(Math.max(1e-8, projectEps(x, anchor))).toFixed(1)}`
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Λ" value={k} min={0} max={LAMBDAS.length - 1} step={1} onChange={setK}
          aria="Suppression factor per distance step" show={(i) => num(LAMBDAS[i], LAMBDAS[i] === 2.14 ? 2 : 0)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`With suppression factor ${LAMBDAS[k]}, a target of one error per million cycles needs distance ${d}, about ${whole(patchQubits(d))} physical qubits per logical qubit.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[3, 7, 11, 15, 19, 23, 27, 31].map((t) => <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        {[-8, -6, -4, -2].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">code distance d</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">logical error per cycle</text>
        <line x1={left} y1={sy(1e-6)} x2={right} y2={sy(1e-6)} stroke="var(--border)" strokeDasharray="2 3" />
        <path d={p} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
        {d && <line x1={sx(d)} y1={sy(1e-6)} x2={sx(d)} y2={bottom} stroke="var(--border-strong)" strokeDasharray="2 3" />}
        <circle cx={sx(BELOW_2024.d)} cy={sy(BELOW_2024.eps)} r="3" fill="var(--signal)" />
        <text x={sx(BELOW_2024.d) + 5} y={sy(BELOW_2024.eps) - 4} fontSize="8" fill="var(--text-secondary)">measured, 2024</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Distance for 10⁻⁶: <b>{d}</b></span>
        <span>Qubits per logical: <b>{whole(patchQubits(d))}</b></span>
        <span>At d = 15: <b>{sci(projectEps(15, anchor))}</b></span>
      </p>
    </div>
  )
}
