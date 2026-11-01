import { useState } from 'react'
import { mValues, raiseCoefficient, jLength, coneAngleDeg, fracLabel } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Chips } from './AjControls.jsx'
import { svgStyle } from './ajShared.js'

/**
 * Fig. - the ladder of states for one j.
 *
 * Left: the 2j + 1 rungs m = j down to −j, one ħ apart. Each arrow is J+,
 * labelled with the number it multiplies by, √(j(j + 1) − m(m + 1)). There is
 * no arrow off the top rung: J+ gives zero there. Right: the vector model.
 * The vector has length √(j(j + 1)), longer than its largest z component j,
 * so it can never point straight up.
 */

const W = 300
const H = 200
const J_OPTIONS = [0.5, 1, 1.5, 2].map((j) => ({ value: j, label: `j = ${fracLabel(j)}` }))

export default function AjLadder() {
  const [j, setJ] = useState(1)
  const ms = mValues(j)
  const top = 22
  const bottom = H - 22
  const step = (bottom - top) / 4
  const yOf = (m) => (top + bottom) / 2 - m * step
  const L = jLength(j)
  // Vector model, right half: scale so the longest (j = 2) fits.
  const vx = 220
  const vy = (top + bottom) / 2
  const k = step * 0.75

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Choose j" options={J_OPTIONS} value={j} onChange={setJ} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`j = ${fracLabel(j)}: ${ms.length} states from m = ${fracLabel(j)} to ${fracLabel(-j)}.`}>
        {ms.map((m) => (
          <g key={m}>
            <line x1="40" y1={yOf(m)} x2="110" y2={yOf(m)} stroke="var(--ch-accent)" strokeWidth="2" />
            <text x="34" y={yOf(m) + 3} fontSize="10" textAnchor="end" fill="var(--text-secondary)" fontFamily="var(--font-mono)">m = {fracLabel(m)}</text>
          </g>
        ))}
        {ms.slice(1).map((m) => (
          <g key={`up${m}`}>
            <line x1="125" y1={yOf(m) - 3} x2="125" y2={yOf(m + 1) + 6} stroke="var(--signal)" strokeWidth="1.5" />
            <path d={`M 121 ${yOf(m + 1) + 8} L 125 ${yOf(m + 1) + 2} L 129 ${yOf(m + 1) + 8} z`} fill="var(--signal)" />
            <text x="133" y={(yOf(m) + yOf(m + 1)) / 2 + 3} fontSize="9" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{raiseCoefficient(j, m).toFixed(2)}</text>
          </g>
        ))}
        <text x="125" y={yOf(j) - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">J+ gives 0</text>

        <line x1={vx} y1={top - 6} x2={vx} y2={bottom + 6} stroke="var(--border-strong)" />
        <text x={vx + 4} y={top - 8} fontSize="9" fill="var(--text-muted)">z</text>
        {ms.map((m) => {
          const dx = Math.sqrt(Math.max(0, L * L - m * m)) * k
          return (
            <g key={`v${m}`}>
              <line x1={vx} y1={vy} x2={vx + dx} y2={vy - m * k} stroke="var(--ch-accent)" strokeWidth="1.5" opacity="0.8" />
              <line x1={vx} y1={vy} x2={vx - dx} y2={vy - m * k} stroke="var(--ch-accent)" strokeWidth="1" strokeDasharray="2 2" opacity="0.5" />
              <line x1={vx - 3} y1={vy - m * k} x2={vx + 3} y2={vy - m * k} stroke="var(--text-muted)" />
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>States: <b>{ms.length}</b></span>
        <span>|J| = √(j(j + 1)): <b>{L.toFixed(3)} ħ</b></span>
        <span>Smallest angle to z: <b>{coneAngleDeg(j).toFixed(1)}°</b></span>
      </p>
      <SettledReadout text={`j ${fracLabel(j)}: ${ms.length} states, length ${L.toFixed(3)}.`} />
    </div>
  )
}
