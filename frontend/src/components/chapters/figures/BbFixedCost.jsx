import { useState } from 'react'
import { fixedCostProblem, solveLP, branchAndBound, BIG_M, toNum, show } from '../../../lib/optimisation/integer.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - a setup charge, as the integer model sees it and as its LP
 * relaxation sees it.
 *
 * Product 1 costs 20 to set up. With y binary and x ≤ M y, the charge 20 y is
 * 0 at x = 0 and 20 for any x > 0: a step. The LP relaxation lets y be a
 * fraction, and the cheapest y allowed is x/M, so the relaxation pays only
 * 20 x/M: a ramp under the step. A larger M makes the ramp flatter and the
 * relaxation's bound on the whole model weaker.
 */

const W = 260
const H = 160
const PAD = { l: 30, r: 10, t: 12, b: 26 }
const sx = (x) => PAD.l + ((W - PAD.l - PAD.r) * x) / 10
const sy = (c) => H - PAD.b - ((H - PAD.t - PAD.b) * c) / 24

export default function BbFixedCost() {
  const [M, setM] = useState(10)
  const lp = solveLP(fixedCostProblem(M))
  const bb = branchAndBound(fixedCostProblem(M))
  const ramp = (x) => (20 * x) / M

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Big-M value" options={BIG_M.map((m) => ({ value: m, label: `M = ${m}` }))} value={M} onChange={setM} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Setup charge against units of product 1. The integer model charges 0 at zero units and 20 above. The relaxation with M = ${M} charges 20 x / ${M}, reaching ${(200 / M).toFixed(0)} at 10 units.`}>
        <line x1={sx(0)} y1={sy(0)} x2={sx(10)} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(24)} stroke="var(--border-strong)" />
        {[0, 2, 4, 6, 8, 10].map((x) => <text key={x} x={sx(x)} y={H - 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{x}</text>)}
        {[0, 10, 20].map((c) => <text key={c} x={sx(0) - 5} y={sy(c) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{c}</text>)}
        <text x={sx(10)} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-muted)">units of product 1</text>
        <text x={sx(0) + 4} y={sy(24) + 6} fontSize="8" fill="var(--text-muted)">setup charge</text>
        {/* The integer model: a step. */}
        <circle cx={sx(0)} cy={sy(0)} r="2.5" fill="var(--ch-accent)" />
        <line x1={sx(0)} y1={sy(20)} x2={sx(10)} y2={sy(20)} stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(0)} cy={sy(20)} r="2.5" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
        <text x={sx(5)} y={sy(20) - 5} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">integer: 0 or 20</text>
        {/* The relaxation: a ramp. */}
        <line x1={sx(0)} y1={sy(0)} x2={sx(10)} y2={sy(ramp(10))} stroke="var(--text-primary)" strokeDasharray="4 2" strokeWidth="1.5" />
        <text x={sx(10) - 2} y={sy(ramp(10)) - 5} fontSize="8" textAnchor="end" fill="var(--text-secondary)">relaxation: 20x/{M}</text>
      </svg>
      <p className="fig-dm-readout">
        <span>LP bound: <b>{show(lp.z)}</b></span>
        <span>LP setups: y₁ = <b>{show(lp.x[2])}</b>, y₂ = <b>{show(lp.x[3])}</b></span>
        <span>Integer answer: <b>{bb.best.z}</b></span>
        <span>Nodes: <b>{bb.count}</b></span>
      </p>
      <p className="fig-dm-readout" style={{ marginTop: 0 }}>
        <span>Gap between bound and answer: <b>{toNum(lp.z) - bb.best.z}</b></span>
      </p>
    </div>
  )
}
