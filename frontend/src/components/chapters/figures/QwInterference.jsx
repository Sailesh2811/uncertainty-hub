import { useMemo, useState } from 'react'
import { hadamardWalkDistribution, classicalWalkDistribution } from './quantumWalks.js'

/**
 * Fig. — the full distribution, quantum against classical, at a large step
 * count.
 *
 * The classical curve is the ordinary symmetric bell shape a fair coin always
 * gives. The quantum one is not a taller or narrower version of the same
 * shape: it is two asymmetric peaks near the edges of the reachable range,
 * with almost nothing in the classical distribution's own middle. That shape
 * is what interference between many paths looks like once it is drawn rather
 * than described.
 */

const W = 340
const H = 160
const PAD = 22

export default function QwInterference() {
  const [steps, setSteps] = useState(60)
  const q = useMemo(() => hadamardWalkDistribution(steps), [steps])
  const c = useMemo(() => classicalWalkDistribution(steps), [steps])

  const maxProb = Math.max(...q.map((r) => r.prob), ...c.map((r) => r.prob))
  const n = q.length
  const barW = (W - 2 * PAD) / n

  const xPix = (i) => PAD + i * barW
  const yPix = (p) => PAD + (1 - p / maxProb) * (H - 2 * PAD)

  const cLine = c.map((row, i) => `${(xPix(i) + barW / 2).toFixed(1)},${yPix(row.prob).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-qw-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The quantum walk's distribution, against the classical one, at a large step count">
        <line className="fig12-axis is-faint" x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} />
        {q.map((row, i) => (
          row.prob > 1e-6 && (
            <rect
              key={row.pos}
              className="fig-qw-bar is-quantum"
              x={xPix(i)}
              y={yPix(row.prob)}
              width={Math.max(barW - 0.5, 1)}
              height={H - PAD - yPix(row.prob)}
            />
          )
        ))}
        <polyline className="fig-qw-classical-line" points={cLine} />
        <text className="fig12-axis-label" x={PAD} y={H - 6}>-{steps}</text>
        <text className="fig12-axis-label" x={W / 2} y={H - 6} textAnchor="middle">0</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">+{steps}</text>
      </svg>

      <label className="fig12-slider">
        <span>Steps taken = <b>{steps}</b></span>
        <input type="range" min="10" max="120" step="2" value={steps} onChange={(e) => setSteps(Number(e.target.value))} aria-valuetext={`${steps} steps`} />
      </label>

      <p className="fig12-note">
        Bars are the quantum walk's probability at each position. The faint
        line traces the classical bell curve at the same step count. The
        quantum walk keeps almost all of its probability away from the
        centre, in two asymmetric peaks near the edges of where it can have
        reached at all, exactly where the classical walk is least likely to
        be.
      </p>
    </div>
  )
}
