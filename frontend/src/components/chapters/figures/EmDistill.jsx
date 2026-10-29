import { useState } from 'react'
import { distill } from '../../../lib/info/entanglementMeasures.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - distillation trades many pairs for a few better ones.
 *
 * Five rounds of the BBPSSW recurrence from a starting fidelity F0. Dots:
 * the fidelity after each round, climbing towards 1 whenever F0 is above ½.
 * Bars: how many pairs are kept per starting pair, which falls by more than
 * half every round.
 */

const ROUNDS = 5
const W = 280
const H = 170
const s = scales({ W, H, x0: -0.5, x1: ROUNDS + 0.5, y0: 0, y1: 1 })

export default function EmDistill() {
  const [F0, setF0] = useState(0.75)
  const run = distill(F0, ROUNDS)
  const last = run[run.length - 1]
  const bw = (s.sx(1) - s.sx(0)) * 0.5

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Starting F</span>
          <input type="range" min="0.4" max="0.95" step="0.05" value={F0} onChange={(e) => setF0(Number(e.target.value))}
            aria-label="Starting fidelity" aria-valuetext={F0.toFixed(2)} />
          <b>{F0.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Distillation from fidelity ${F0.toFixed(2)}: after ${ROUNDS} rounds the fidelity is ${last.F.toFixed(3)} and ${last.yield.toFixed(4)} pairs are kept per starting pair.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 0.5, 1]} xLabel="round" />
        <line x1={s.left} y1={s.sy(0.5)} x2={s.right} y2={s.sy(0.5)} stroke="var(--border)" strokeDasharray="3 3" />
        {run.map((r) => (
          <rect key={`y${r.round}`} x={s.sx(r.round) - bw / 2} y={s.sy(r.yield)} width={bw} height={s.sy(0) - s.sy(r.yield)}
            fill="var(--ch-accent)" opacity="0.25" />
        ))}
        <path d={run.map((r, i) => `${i ? 'L' : 'M'}${s.sx(r.round).toFixed(1)} ${s.sy(r.F).toFixed(1)}`).join('')} fill="none" stroke="var(--signal)" strokeWidth="1.5" />
        {run.map((r) => <circle key={`f${r.round}`} cx={s.sx(r.round)} cy={s.sy(r.F)} r="3.5" fill="var(--signal)" />)}
      </svg>

      <p className="fig-dm-readout">
        <span>After one round: <b>F = {run[1].F.toFixed(3)}</b>, success <b>{run[1].success.toFixed(3)}</b></span>
        <span>After {ROUNDS}: <b>F = {last.F.toFixed(3)}</b>, kept per pair <b>{last.yield.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Starting fidelity ${F0.toFixed(2)}: one round gives ${run[1].F.toFixed(3)}, five rounds give ${last.F.toFixed(3)}.`} />
    </div>
  )
}
