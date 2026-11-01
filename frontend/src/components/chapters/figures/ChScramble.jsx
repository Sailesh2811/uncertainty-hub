import { useState } from 'react'
import { mcelieceKeygen, matMul } from '../../../lib/pqc/codeHash.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import ChBitGrid from './ChBitGrid.jsx'

/**
 * Fig. - hiding an easy code: G, then S·G, then S·G·P.
 *
 * The toy key from seed 1. The secret generator G has the Hamming code's
 * visible structure (parity columns at positions 1, 2 and 4); the scramble
 * S mixes its rows and the permutation P shuffles its columns. The public
 * key G' is what anyone sees.
 */

const W = 300
const H = 92
const VIEWS = [
  { value: 'G', label: 'Secret G' },
  { value: 'SG', label: 'S·G' },
  { value: 'pub', label: "Public G' = S·G·P" },
]

export default function ChScramble() {
  const [view, setView] = useState('pub')
  const key = mcelieceKeygen(3, 1)
  const SG = matMul(key.S, key.G)
  const rows = view === 'G' ? key.G : view === 'SG' ? SG : key.Gpub

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Matrix shown" options={VIEWS} value={view} onChange={setView} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${VIEWS.find((v) => v.value === view).label}: four rows of seven bits, ${rows.map((r) => r.join('')).join(', ')}.`}>
        <ChBitGrid rows={key.S} x={10} y={20} cell={14} gap={3} label="S (secret)" />
        <ChBitGrid rows={rows} x={110} y={20} cell={14} gap={3} label={VIEWS.find((v) => v.value === view).label} />
        <text x={110} y={H - 4} fontSize="8" fill="var(--text-muted)">P sends columns 1 to 7 to {key.perm.map((p) => p + 1).join(', ')}</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Rows of {VIEWS.find((v) => v.value === view).label}: <b>{rows.map((r) => r.join('')).join(' ')}</b></span>
      </p>
    </div>
  )
}
