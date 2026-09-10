import { useMemo, useState } from 'react'
import { hadamardWalkDistribution, classicalWalkDistribution } from './quantumWalks.js'

/**
 * Fig. — three steps, quantum against classical, side by side.
 *
 * Steps 1 and 2 agree with the classical binomial distribution exactly, a
 * fact worth seeing rather than taking on faith. Step 3 is where they first
 * disagree: the quantum walk sends 5/8 of the probability to position -1,
 * against the classical 3/8, at the direct expense of position +1. Part 4
 * pushes the same walk out to a large step count and shows where that early
 * asymmetry ends up.
 */

const W = 280
const H = 140
const PAD = 26

export default function QwOneStep() {
  const [steps, setSteps] = useState(1)
  const q = useMemo(() => hadamardWalkDistribution(steps), [steps])
  const c = useMemo(() => classicalWalkDistribution(steps), [steps])
  const cMap = new Map(c.map((r) => [r.pos, r.prob]))

  const positions = q.map((r) => r.pos)
  const maxProb = Math.max(...q.map((r) => r.prob), ...c.map((r) => r.prob))
  const barW = (W - 2 * PAD) / positions.length

  const xPix = (i) => PAD + i * barW
  const yPix = (p) => PAD + (1 - p / maxProb) * (H - 2 * PAD)

  return (
    <div className="fig12-panel fig-qw-panel">
      <div className="fig12-chips">
        {[1, 2, 3].map((s) => (
          <button
            key={s}
            type="button"
            className={`fig12-chip${s === steps ? ' is-active' : ''}`}
            onClick={() => setSteps(s)}
          >
            step {s}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Quantum and classical probability, position by position">
        <line className="fig12-axis is-faint" x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} />
        {q.map((row, i) => {
          const classicalP = cMap.get(row.pos) ?? 0
          return (
            <g key={row.pos}>
              {classicalP > 1e-6 && (
                <rect
                  className="fig-qw-bar is-classical"
                  x={xPix(i) + barW * 0.1}
                  y={yPix(classicalP)}
                  width={barW * 0.35}
                  height={H - PAD - yPix(classicalP)}
                />
              )}
              {row.prob > 1e-6 && (
                <rect
                  className="fig-qw-bar is-quantum"
                  x={xPix(i) + barW * 0.5}
                  y={yPix(row.prob)}
                  width={barW * 0.35}
                  height={H - PAD - yPix(row.prob)}
                />
              )}
              {(row.prob > 1e-6 || classicalP > 1e-6) && (
                <text className="fig12-axis-label" x={xPix(i) + barW / 2} y={H - 8} textAnchor="middle">
                  {row.pos > 0 ? `+${row.pos}` : row.pos}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <dl className="fig12-readout">
        {q.filter((row) => row.prob > 1e-6 || cMap.has(row.pos)).map((row) => (
          <div key={row.pos}>
            <dt>position {row.pos > 0 ? `+${row.pos}` : row.pos}</dt>
            <dd>quantum <b className="is-key">{row.prob.toFixed(3)}</b>, classical {(cMap.get(row.pos) ?? 0).toFixed(3)}</dd>
          </div>
        ))}
      </dl>

      <p className={`fig12-verdict${steps === 3 ? ' is-on' : ''}`}>
        {steps < 3
          ? 'Quantum and classical agree exactly at this step count.'
          : 'They now disagree. Position -1 holds 5/8 of the probability, not the classical 3/8, and position +1 holds only 1/8: the same interference that keeps this walk unitary also breaks its left-right symmetry.'}
      </p>
    </div>
  )
}
