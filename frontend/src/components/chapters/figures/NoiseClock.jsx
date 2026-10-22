import { useState } from 'react'
import { dampingProbability } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - turning a T1 into a damping probability.
 *
 * A hardware sheet quotes T1, a time. The channel needs p, a probability. The
 * bridge is p = 1 - exp(-t / T1): the chance that a |1> has relaxed after
 * waiting t. The curve is that function for the chosen T1; the dashed line is
 * the chosen wait. At t = T1 the probability is 1 - 1/e, about 0.63, which is
 * what "the T1 time" means.
 */

const W = 260
const H = 150
const PAD = 30
const T_MAX = 300
const N = 120

export default function NoiseClock() {
  const [t1, setT1] = useState(100)
  const [t, setT] = useState(50)
  const p = dampingProbability(t, t1)
  const x = (time) => PAD + (time / T_MAX) * (W - 2 * PAD)
  const y = (prob) => H - PAD - prob * (H - 2 * PAD)
  const d = Array.from({ length: N + 1 }, (_, i) => {
    const time = (i / N) * T_MAX
    return `${i === 0 ? 'M' : 'L'} ${x(time).toFixed(2)} ${y(dampingProbability(time, t1)).toFixed(2)}`
  }).join(' ')

  return (
    <div className="fig-nm-panel">
      <div className="fig-nm-controls">
        <label className="fig-nm-slider">
          <span>T1 (µs)</span>
          <input
            type="range"
            min="20"
            max="300"
            step="5"
            value={t1}
            onChange={(e) => setT1(Number(e.target.value))}
            aria-label="T1 in microseconds"
            aria-valuetext={`T1 ${t1} microseconds`}
          />
          <b>{t1}</b>
        </label>
        <label className="fig-nm-slider">
          <span>Wait t (µs)</span>
          <input
            type="range"
            min="0"
            max={T_MAX}
            step="1"
            value={t}
            onChange={(e) => setT(Number(e.target.value))}
            aria-label="Waiting time in microseconds"
            aria-valuetext={`t ${t} microseconds`}
          />
          <b>{t}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Damping probability against waiting time">
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <text x={PAD - 6} y={PAD + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">1</text>
        <text x={PAD - 6} y={H - PAD + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">0</text>
        <text x={PAD} y={H - PAD + 14} fontSize="9" fill="var(--text-muted)">t = 0</text>
        <text x={W - PAD} y={H - PAD + 14} textAnchor="end" fontSize="9" fill="var(--text-muted)">{T_MAX} µs</text>
        <line x1={x(t1)} y1={PAD} x2={x(t1)} y2={H - PAD} stroke="var(--border)" />
        <text x={x(t1) + 3} y={PAD + 8} fontSize="9" fill="var(--text-muted)">T1</text>
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={x(t)} y1={PAD} x2={x(t)} y2={H - PAD} stroke="var(--text-muted)" strokeDasharray="2 3" />
        <circle cx={x(t)} cy={y(p)} r="3.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-nm-readout">
        <span>Damping probability p: <b>{p.toFixed(3)}</b></span>
        <span>t / T1: <b>{(t / t1).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`T1 ${t1} microseconds, wait ${t} microseconds: damping probability ${p.toFixed(3)}.`} />
    </div>
  )
}
