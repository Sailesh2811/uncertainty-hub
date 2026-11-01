import { useState } from 'react'
import { LAB_DEVICE, circuitCounts, circuitFidelity } from '../../../lib/ft/roadmap.js'
import { svgStyle, lin, logScale } from './snScales.js'
import { Pow10 } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { sig3 } from './grShared.js'

/**
 * Fig. - The error budget of a brickwork circuit.
 *
 * Circuit fidelity F against depth for widths 10, 20 and 50, on a log axis,
 * with one-qubit error 0.05% and readout error 1% fixed and the two-qubit
 * error on a slider. Every layer multiplies F by the same factor, so each
 * curve is a straight line on the log axis, and a wider circuit falls
 * faster because it has more gates per layer. The dotted lines mark F = 0.5
 * (most runs right) and F = 0.01 (the edge of what mitigation can rescue).
 */

const WIDTHS = [10, 20, 50]
const BUDGET_STEPS = [0.001, 0.002, 0.005, 0.01]
const W = 280
const H = 190

export default function NrBudget() {
  const [k, setK] = useState(2)
  const errs = { ...LAB_DEVICE, e2: BUDGET_STEPS[k] }
  const left = 30
  const right = W - 36
  const top = 8
  const bottom = H - 26
  const sx = lin(0, 60, left, right)
  const sy = logScale(1e-4, 1, bottom, top)
  const F = (w, d) => circuitFidelity(circuitCounts(w, d), errs)
  const curve = (w) => {
    let p = ''
    for (let d = 0; d <= 60; d += 1) p += `${d ? 'L' : 'M'}${sx(d).toFixed(1)} ${sy(Math.max(1e-4, F(w, d))).toFixed(1)}`
    return p
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Two-qubit error" value={k} min={0} max={BUDGET_STEPS.length - 1} step={1} onChange={setK}
          aria="Two-qubit gate error" show={(i) => `${(BUDGET_STEPS[i] * 100).toFixed(1)}%`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Circuit fidelity against depth at two-qubit error ${(BUDGET_STEPS[k] * 100).toFixed(1)} percent. At depth 20, width 10 keeps ${sig3(F(10, 20))}, width 20 keeps ${sig3(F(20, 20))}, width 50 keeps ${sig3(F(50, 20))}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 20, 40, 60].map((t) => <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        {[-4, -3, -2, -1, 0].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">depth (layers)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">circuit fidelity F</text>
        {[0.5, 0.01].map((f) => <line key={f} x1={left} y1={sy(f)} x2={right} y2={sy(f)} stroke="var(--border)" strokeDasharray="2 3" />)}
        {WIDTHS.map((w) => {
          // Label each curve where it leaves the plot: the right edge, or the floor.
          let d = 60
          while (d > 0 && F(w, d) < 1e-4) d -= 1
          const atEdge = d === 60
          return (
            <g key={w}>
              <path d={curve(w)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
              <text x={atEdge ? right + 3 : sx(d) + 3} y={atEdge ? sy(F(w, d)) + 3 : bottom - 4} fontSize="8" fill="var(--text-secondary)">n = {w}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Depth 20, n = 10: <b>{sig3(F(10, 20))}</b></span>
        <span>n = 20: <b>{sig3(F(20, 20))}</b></span>
        <span>n = 50: <b>{sig3(F(50, 20))}</b></span>
      </p>
    </div>
  )
}
