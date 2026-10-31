import { useState } from 'react'
import { BANDS, gridChannels, thz, GRID_ANCHOR } from '../../../lib/comm/fibres.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - Channels on the ITU grid.
 *
 * The grid is the set of frequencies 193.1 THz + nΔf. For a chosen band and
 * spacing, each channel inside the band is drawn as a tick on a frequency
 * axis; the anchor at 193.1 THz is marked. Halving the spacing doubles the
 * count, roughly.
 */

const SPACINGS = [100, 50, 12.5]
const W = 300
const H = 80

export default function FbWdm() {
  const [band, setBand] = useState('C')
  const [sp, setSp] = useState(100)
  const b = BANDS[band]
  const ch = gridChannels(b, sp)
  const fHi = thz(b.lo)
  const fLo = thz(b.hi)
  const sx = (f) => 20 + ((W - 40) * (f - fLo)) / (fHi - fLo)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Band" options={Object.keys(BANDS).map((k) => ({ value: k, label: BANDS[k].name }))} value={band} onChange={setBand} />
        <Chips label="Spacing" options={SPACINGS.map((v) => ({ value: v, label: `${v} GHz` }))} value={sp} onChange={setSp} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`${b.name} at ${sp} gigahertz spacing: ${ch.length} channels.`}>
        <line x1={20} y1={50} x2={W - 20} y2={50} stroke="var(--border-strong)" />
        {ch.map((f) => <line key={f} x1={sx(f)} y1={sp >= 50 ? 26 : 34} x2={sx(f)} y2={50} stroke="var(--ch-accent)" strokeWidth={sp >= 50 ? 1.2 : 0.5} />)}
        {GRID_ANCHOR >= fLo && GRID_ANCHOR <= fHi && (
          <text x={sx(GRID_ANCHOR)} y={20} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">193.1</text>
        )}
        <text x={20} y={64} fontSize="8" fill="var(--text-muted)">{num(fLo, 2)} THz ({whole(b.hi)} nm)</text>
        <text x={W - 20} y={64} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(fHi, 2)} THz ({whole(b.lo)} nm)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Band width: <b>{num(fHi - fLo, 2)} THz</b></span>
        <span>Channels: <b>{ch.length}</b></span>
      </p>
    </div>
  )
}
