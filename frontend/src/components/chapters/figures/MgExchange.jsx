import { useState } from 'react'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - Exchange as a level splitting. Two spins have a singlet (S = 0, one
 * state) and a triplet (S = 1, three states). H = −J S1·S2 puts the triplet
 * at −J/4 and the singlet at +3J/4, so the sign of J decides whether the
 * spins prefer to be parallel or antiparallel.
 */

const W = 260
const H = 160
const LOW = 112
const HIGH = 46

function Pair({ x, y, parallel }) {
  return (
    <g>
      <text x={x} y={y} fontSize="13" textAnchor="middle" fill="var(--text-primary)">↑</text>
      <text x={x + 14} y={y} fontSize="13" textAnchor="middle" fill="var(--text-primary)">{parallel ? '↑' : '↓'}</text>
    </g>
  )
}

function Level({ y, low, name, dot }) {
  return (
    <g>
      <line x1="40" y1={y} x2="120" y2={y} stroke={low ? 'var(--ch-accent)' : 'var(--text-secondary)'} strokeWidth="2.5" />
      <text x="130" y={y + 3} fontSize="9" fill="var(--text-primary)">{name}</text>
      <text x="130" y={y + 14} fontSize="8" fill="var(--text-muted)">{dot}</text>
    </g>
  )
}

export default function MgExchange() {
  const [ferro, setFerro] = useState(true)
  const tripletY = ferro ? LOW : HIGH
  const singletY = ferro ? HIGH : LOW
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Sign of J" options={[{ value: true, label: 'J > 0' }, { value: false, label: 'J < 0' }]} value={ferro} onChange={setFerro} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={ferro ? 'With J positive the triplet is lower: parallel spins.' : 'With J negative the singlet is lower: antiparallel spins.'}>
        <line x1="24" y1="140" x2="24" y2="26" stroke="var(--border-strong)" />
        <text x="20" y="20" fontSize="8" fill="var(--text-muted)">energy</text>
        <Level y={tripletY} low={ferro} name="triplet, S = 1, 3 states" dot="S1·S2 = +1/4" />
        <Level y={singletY} low={!ferro} name="singlet, S = 0, 1 state" dot="S1·S2 = −3/4" />
        <Pair x={73} y={tripletY - 6} parallel />
        <Pair x={73} y={singletY - 6} parallel={false} />
        <text x="40" y="152" fontSize="8" fill="var(--text-secondary)">the two levels are |J| apart</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Lower level: <b>{ferro ? 'triplet, spins parallel' : 'singlet, spins antiparallel'}</b></span>
      </p>
    </div>
  )
}
