import { useState } from 'react'
import { GRID, MOVE_ARROWS, qLearn, policyOf, greedyPathLength, distances, optimalValue } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - Q-learning on a 4 × 4 grid with two walls. After the chosen number
 * of episodes (α = 0.5, γ = 0.9, ε = 0.2, seed 1) each cell shows its best
 * learned value and the move the agent would now take. The optimal value of
 * a cell d moves from the goal is 0.9 to the power d − 1.
 */

const CELL = 42
const P = 8

export function QGrid({ Q }) {
  const pol = policyOf(Q)
  return (
    <svg viewBox={`0 0 ${GRID.cols * CELL + 2 * P} ${GRID.rows * CELL + 2 * P}`} style={svgStyle(13)} role="img"
      aria-label={`Learned values. Start ${pol[0][0].v.toFixed(3)}.`}>
      {pol.map((row, r) => row.map((cell, c) => {
        const x = P + c * CELL
        const y = P + r * CELL
        const wall = GRID.walls.some(([wr, wc]) => wr === r && wc === c)
        const goal = r === GRID.goal[0] && c === GRID.goal[1]
        return (
          <g key={`${r}-${c}`}>
            <rect x={x} y={y} width={CELL} height={CELL} stroke="var(--border-strong)" strokeWidth="0.6"
              fill={wall ? 'var(--text-secondary)' : 'var(--ch-accent)'} fillOpacity={wall ? 0.5 : goal ? 0.5 : Math.max(0.03, cell?.v ?? 0) * 0.45} />
            {goal && <text x={x + CELL / 2} y={y + CELL / 2 + 3} fontSize="9" textAnchor="middle" fill="var(--text-primary)">goal</text>}
            {cell && (
              <>
                <text x={x + CELL / 2} y={y + 16} fontSize="12" textAnchor="middle" fill="var(--text-primary)">{cell.v > 0 ? MOVE_ARROWS[cell.a] : '·'}</text>
                <text x={x + CELL / 2} y={y + CELL - 8} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{cell.v.toFixed(3)}</text>
              </>
            )}
            {r === GRID.start[0] && c === GRID.start[1] && (
              <rect x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} fill="none" stroke="var(--signal)" strokeWidth="1.4" />
            )}
          </g>
        )
      }))}
    </svg>
  )
}

export default function NnQlearn() {
  const [episodes, setEpisodes] = useState(50)
  const { Q } = qLearn({ episodes, seed: 1 })
  const v = policyOf(Q)[0][0].v
  const pathLen = greedyPathLength(Q)
  const best = optimalValue(distances()[0][0])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Episodes" value={episodes} onChange={setEpisodes}
          options={[10, 50, 200].map((n) => ({ value: n, label: `${n} episodes` }))} />
      </div>
      <QGrid Q={Q} />
      <p className="fig-dm-readout">
        <span>Value of the start: <b>{v.toFixed(3)}</b></span>
        <span>Optimal: <b>{best.toFixed(3)}</b></span>
        <span>Greedy path: <b>{pathLen ? `${pathLen} moves` : 'does not reach the goal'}</b></span>
      </p>
      <SettledReadout text={`${episodes} episodes: start value ${v.toFixed(3)}, greedy path ${pathLen ? `${pathLen} moves` : 'does not reach the goal'}.`} />
    </div>
  )
}
