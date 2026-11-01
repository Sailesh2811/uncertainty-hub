import { useState } from 'react'
import { overlap, usdSuccess, b92Conclusive, b92Qber } from '../../../lib/qcomm/protocols.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { ANGLES, LAB, pct } from './bcdShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the two B92 states and Bob's two tests.
 *
 * ψ0 is horizontal and ψ1 sits θ degrees from it; the dashed lines are their
 * orthogonal complements, the outcomes Bob keeps. A click on the complement
 * of ψ0 rules ψ0 out, so the photon was ψ1. The readout gives the overlap
 * s = cos θ, the best unambiguous discrimination 1 − s, the fraction of
 * received photons that give a conclusive result, sin²θ/2, and the QBER of
 * those results for a misalignment of 3.3%.
 */

const C = 80
const R = 62
const tip = (deg, r = R) => [C + r * Math.cos((deg * Math.PI) / 180), C - r * Math.sin((deg * Math.PI) / 180)]

function Ray({ deg, dashed, label, colour }) {
  const [x, y] = tip(deg)
  const [lx, ly] = tip(deg, R + 12)
  return (
    <g>
      <line x1={C} y1={C} x2={x} y2={y} stroke={colour} strokeWidth="2" strokeDasharray={dashed ? '4 3' : undefined} />
      <text x={lx} y={ly + 3} fontSize="9" textAnchor="middle" fill={colour}>{label}</text>
    </g>
  )
}

export default function BcdB92() {
  const [theta, setTheta] = useState(45)
  const s = overlap(theta)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Angle between the states" options={ANGLES.map((a) => ({ value: a, label: `θ = ${a}°` }))} value={theta} onChange={setTheta} />
      </div>
      <svg viewBox="0 0 170 110" style={svgStyle(16)} role="img"
        aria-label={`B92 states ${theta} degrees apart, overlap ${s.toFixed(3)}, unambiguous discrimination ${usdSuccess(s).toFixed(3)}.`}>
        <line x1={C - R - 4} y1={C} x2={C + R + 4} y2={C} stroke="var(--border)" />
        <line x1={C} y1={C} x2={C} y2={10} stroke="var(--border)" />
        <Ray deg={0} label="ψ0" colour="var(--text-primary)" />
        <Ray deg={theta} label="ψ1" colour="var(--ch-accent, var(--accent))" />
        <Ray deg={90} dashed label="not ψ0" colour="var(--text-primary)" />
        <Ray deg={theta + 90} dashed label="not ψ1" colour="var(--ch-accent, var(--accent))" />
        <text x={C + 22} y={C - 4} fontSize="8" fill="var(--text-secondary)">θ</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Overlap s: <b>{s.toFixed(3)}</b></span>
        <span>USD at best: <b>{usdSuccess(s).toFixed(3)}</b></span>
        <span>Conclusive: <b>{b92Conclusive(theta).toFixed(3)}</b></span>
        <span>QBER at e<sub>d</sub> 3.3%: <b>{pct(b92Qber(theta, LAB.b92.ed), 1)}</b></span>
      </p>
      <SettledReadout text={`At ${theta} degrees the overlap is ${s.toFixed(3)} and ${pct(b92Conclusive(theta), 1)} of received photons give a conclusive result.`} />
    </div>
  )
}
