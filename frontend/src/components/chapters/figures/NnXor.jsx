import { useState } from 'react'
import { xorData, xorByHand } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - XOR on the unit square. "One line" draws the line
 * x1 + x2 = 0.5, the best a single neuron can do: it gets three points
 * right and (1, 1) wrong. "Two hidden units" draws the two lines the
 * hidden units use, x1 + x2 = 0.5 (OR) and x1 + x2 = 1.5 (AND), and shades
 * the band between them, where the output unit says 1: all four right.
 */

const W = 200
const H = 200
const P = 30
const sx = (x) => P + (W - 2 * P) * ((x + 0.25) / 1.5)
const sy = (y) => H - P - (H - 2 * P) * ((y + 0.25) / 1.5)
const lineFor = (c) => {
  // x1 + x2 = c, clipped to the drawn square [−0.25, 1.25]².
  const pts = [[-0.25, c + 0.25], [c + 0.25, -0.25], [1.25, c - 1.25], [c - 1.25, 1.25]]
    .filter(([x, y]) => x >= -0.25 - 1e-9 && x <= 1.25 + 1e-9 && y >= -0.25 - 1e-9 && y <= 1.25 + 1e-9)
  return pts.slice(0, 2)
}

export default function NnXor() {
  const [mode, setMode] = useState('one')
  const { X, Y } = xorData()
  const preds = X.map((x) => (mode === 'one' ? (x[0] + x[1] - 0.5 > 0 ? 1 : 0) : xorByHand(x).out))
  const right = preds.filter((p, i) => p === Y[i]).length
  const band = [lineFor(0.5), lineFor(1.5)]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Model" value={mode} onChange={setMode}
          options={[{ value: 'one', label: 'One line' }, { value: 'two', label: 'Two hidden units' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img"
        aria-label={`XOR points. ${mode === 'one' ? 'One line' : 'Two hidden units'}: ${right} of 4 correct.`}>
        <rect x={sx(-0.25)} y={sy(1.25)} width={sx(1.25) - sx(-0.25)} height={sy(-0.25) - sy(1.25)} fill="var(--surface-soft)" stroke="var(--border-strong)" />
        {mode === 'two' && (
          <polygon points={[...band[0], ...[...band[1]].reverse()].map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
            fill="var(--ch-accent)" fillOpacity="0.15" />
        )}
        {(mode === 'one' ? [band[0]] : band).map((seg, i) => (
          <line key={i} x1={sx(seg[0][0])} y1={sy(seg[0][1])} x2={sx(seg[1][0])} y2={sy(seg[1][1])} stroke="var(--ch-accent)" strokeWidth="1.6" />
        ))}
        {X.map((x, i) => {
          const wrong = preds[i] !== Y[i]
          return (
            <g key={i}>
              {Y[i] ? <circle cx={sx(x[0])} cy={sy(x[1])} r="7" fill="var(--text-primary)" />
                : <circle cx={sx(x[0])} cy={sy(x[1])} r="7" fill="var(--surface-overlay)" stroke="var(--text-primary)" strokeWidth="1.5" />}
              {wrong && <circle cx={sx(x[0])} cy={sy(x[1])} r="12" fill="none" stroke="var(--signal)" strokeWidth="1.6" strokeDasharray="3 2" />}
              <text x={sx(x[0])} y={sy(x[1]) + 20} fontSize="8" textAnchor="middle" fill="var(--text-muted)">({x[0]}, {x[1]})</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Correct: <b>{right} of 4</b></span>
        <span>Filled points: <b>XOR = 1</b></span>
      </p>
      <SettledReadout text={`${mode === 'one' ? 'One line' : 'Two hidden units'}: ${right} of 4 points correct.`} />
    </div>
  )
}
