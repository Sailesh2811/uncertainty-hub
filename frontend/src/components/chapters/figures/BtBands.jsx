import { useState } from 'react'
import { bandGap, kT } from '../../../lib/materials/bands.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Three solids, three fillings.
 *
 * Two bands drawn as boxes with the filled states shaded and the Fermi level
 * EF dashed. A metal has EF inside a band. A semiconductor and an insulator
 * have a full lower band, an empty upper band and EF in the gap; what tells
 * them apart is the gap measured in units of kT at 300 K.
 */

const BT_SOLIDS = {
  metal: { label: 'Copper', Eg: 0, verdict: 'Metal: EF lies inside a band, with empty states just above it' },
  semi: { label: 'Silicon', Eg: bandGap('Si', 300), verdict: 'Semiconductor: full band, empty band, a gap of a few dozen kT' },
  ins: { label: 'Diamond', Eg: 5.5, verdict: 'Insulator: full band, empty band, a gap of hundreds of kT' },
}

const W = 230
const H = 210

export default function BtBands() {
  const [k, setK] = useState('semi')
  const s = BT_SOLIDS[k]
  const bandH = 50
  const metal = s.Eg === 0
  const gapPx = metal ? 0 : 14 + Math.min(s.Eg, 5.5) * 12
  const lowerTop = H - 16 - bandH
  // A metal is drawn as one band, half full, so EF sits inside it.
  const upperTop = metal ? lowerTop - bandH : lowerTop - gapPx - bandH
  const EFy = metal ? lowerTop : lowerTop - gapPx / 2
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Solid" options={Object.keys(BT_SOLIDS).map((x) => ({ value: x, label: BT_SOLIDS[x].label }))} value={k} onChange={setK} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img" aria-label={s.verdict}>
        <rect x={60} y={upperTop} width={110} height={bandH} fill="none" stroke="var(--border-strong)" />
        <rect x={60} y={lowerTop} width={110} height={bandH} fill="var(--ch-accent)" fillOpacity="0.4" stroke="var(--border-strong)" />
        <line x1={50} y1={EFy} x2={180} y2={EFy} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <text x={184} y={EFy + 3} fontSize="8" fill="var(--text-secondary)">EF</text>
        <text x={56} y={upperTop + bandH / 2 + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{metal ? 'empty' : 'upper band'}</text>
        <text x={56} y={lowerTop + bandH / 2 + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{metal ? 'filled' : 'lower band'}</text>
        {!metal && <text x={115} y={lowerTop - gapPx / 2 - 5} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">gap {num(s.Eg, 2)} eV</text>}
      </svg>
      <p className="fig-dm-readout">
        <span>{s.verdict}</span>
        {!metal && <span>Gap in units of kT at 300 K: <b>{num(s.Eg / kT(300), 1)}</b></span>}
      </p>
    </div>
  )
}
