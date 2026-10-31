import { useState } from 'react'
import { GAPS, intrinsicFactor } from '../../../lib/solid/electrons.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Filling decides the material.
 *
 * Two bands separated by a gap, drawn as boxes, with the occupied states
 * shaded. One electron per atom half fills the lower band: a metal. Two fill
 * it exactly: an insulator if the gap is wide, a semiconductor if it is
 * narrow enough that heat lifts a few electrons across. The readout is the
 * Boltzmann factor exp(−Eg/2kT) at 300 K that sets how many are lifted.
 */

const FILLINGS = [
  { value: 'half', label: 'One electron per atom' },
  { value: 'full', label: 'Two electrons per atom' },
]
const W = 220
const H = 200

export default function EsFilling() {
  const [fill, setFill] = useState('half')
  const [mat, setMat] = useState('Si')
  const Eg = GAPS[mat].Eg
  const factor = intrinsicFactor(Eg, 300)
  const gapPx = 12 + Math.min(Eg, 5.5) * 10
  const bandH = 45
  const lowerTop = H - 14 - bandH
  const upperBottom = lowerTop - gapPx
  const verdict = fill === 'half' ? 'Metal: empty states sit just above the top electrons'
    : Eg < 3 ? 'Semiconductor: full band, but the gap is small enough for heat to lift a few electrons'
      : 'Insulator: full band and a wide gap'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Filling" options={FILLINGS} value={fill} onChange={setFill} />
        {fill === 'full' && (
          <Chips label="Material" options={Object.keys(GAPS).map((k) => ({ value: k, label: GAPS[k].name }))} value={mat} onChange={setMat} />
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img" aria-label={verdict}>
        <rect x={50} y={upperBottom - bandH} width={120} height={bandH} fill="none" stroke="var(--border-strong)" />
        <rect x={50} y={lowerTop} width={120} height={bandH} fill="none" stroke="var(--border-strong)" />
        <rect x={50} y={fill === 'half' ? lowerTop + bandH / 2 : lowerTop} width={120} height={fill === 'half' ? bandH / 2 : bandH}
          fill="var(--ch-accent)" fillOpacity="0.45" />
        {fill === 'full' && <text x={175} y={(upperBottom + lowerTop) / 2 + 3} fontSize="8" fill="var(--text-secondary)">Eg = {num(Eg, 2)} eV</text>}
        <text x={46} y={upperBottom - bandH / 2 + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">upper band</text>
        <text x={46} y={lowerTop + bandH / 2 + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">lower band</text>
      </svg>
      <p className="fig-dm-readout">
        <span>{verdict}</span>
        {fill === 'full' && <span>exp(−Eg/2kT) at 300 K: <b>{sci(factor, 2)}</b></span>}
      </p>
    </div>
  )
}
