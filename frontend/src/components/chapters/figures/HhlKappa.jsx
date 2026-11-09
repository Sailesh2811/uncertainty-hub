import { useState } from 'react'
import { successAt, repetitions } from '../../../lib/quantum/hhlLesson.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - success probability against the condition number.
 *
 * Eigenvalues 1/κ and 1, C = 1/κ, ideal phase estimation. A fraction w of b
 * lies on the small eigenvalue and the rest on the large one, so the success
 * probability is w + (1 − w)/κ². The dashed line is the worst case w = 0,
 * which is 1/κ². Log scales on both axes, κ from 1 to 1000.
 */

const W = 290
const H = 160
const PAD = 32
const LK = 3
const LP = 6
const sx = (k) => PAD + (W - 2 * PAD) * (Math.log10(k) / LK)
const sy = (p) => PAD / 2 + (H - PAD - PAD / 2) * (-Math.log10(Math.max(p, 1e-6)) / LP)

export default function HhlKappa() {
  const [lk, setLk] = useState(1)
  const [w, setW] = useState(0)
  const kappa = 10 ** lk
  const p = successAt(kappa, w)
  const reps = repetitions(p)
  const curve = (wt) => {
    const out = []
    for (let x = 0; x <= LK + 1e-9; x += 0.05) out.push(`${sx(10 ** x).toFixed(1)},${sy(successAt(10 ** x, wt)).toFixed(1)}`)
    return out.join(' ')
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Condition number κ</span>
          <input type="range" min="0" max="3" step="0.25" value={lk} onChange={(e) => setLk(Number(e.target.value))}
            aria-label="Condition number, power of ten" aria-valuetext={`kappa ${kappa.toFixed(1)}`} />
          <b>{kappa < 100 ? kappa.toFixed(1) : kappa.toFixed(0)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Weight w on 1/κ</span>
          <input type="range" min="0" max="1" step="0.05" value={w} onChange={(e) => setW(Number(e.target.value))}
            aria-label="Weight of b on the smallest eigenvalue" aria-valuetext={w.toFixed(2)} />
          <b>{w.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 340, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Success probability against kappa on log scales. At kappa ${kappa.toFixed(1)} and weight ${w.toFixed(2)} it is ${p.toExponential(2)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD / 2} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[1, 10, 100, 1000].map((k) => (
          <text key={k} x={sx(k)} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{k}</text>
        ))}
        {[0, 2, 4, 6].map((e) => (
          <text key={e} x={PAD - 4} y={sy(10 ** -e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{e ? `1e−${e}` : '1'}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">condition number κ</text>
        <polyline points={curve(0)} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" strokeWidth="1.5" />
        <polyline points={curve(w)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(kappa)} cy={sy(p)} r="4.5" fill="var(--signal)" />
        <text x={W - PAD} y={sy(1e-6) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">dashed: 1/κ²</text>
      </svg>

      <p className="fig-dm-readout">
        <span>P(success): <b>{p < 0.001 ? p.toExponential(2) : p.toFixed(4)}</b></span>
        <span>Runs per success: <b>{reps.plain < 1e4 ? reps.plain.toFixed(1) : reps.plain.toExponential(2)}</b></span>
        <span>Amplification rounds: <b>{reps.amplified.toFixed(1)}</b></span>
      </p>
      <SettledReadout text={`Kappa ${kappa.toFixed(1)}, weight ${w.toFixed(2)}: success probability ${p.toPrecision(3)}, about ${reps.plain.toPrecision(3)} runs, or ${reps.amplified.toFixed(1)} rounds with amplitude amplification.`} />
    </div>
  )
}
