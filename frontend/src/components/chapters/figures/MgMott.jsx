import { useState } from 'react'
import { mottGap } from '../../../lib/materials/magnetism.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Band picture against Mott picture at one electron per site. Band
 * theory gives one half-filled band of width W: a metal. With a strong
 * on-site repulsion U the band splits in two, one for adding an electron to
 * an empty site and one, U higher, for adding it to an occupied site. When
 * U exceeds W a gap of about U − W opens and the solid insulates.
 */

const W = 280
const H = 180
const PX = 34 // pixels per unit of W

export default function MgMott() {
  const [u, setU] = useState(1.5)
  const gap = mottGap(u, 1)
  const base = 158
  const lowerTop = base - PX
  const upperBottom = base - PX * u
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="U / W" value={u} min={0} max={3} step={0.25} onChange={setU} aria="On-site repulsion over bandwidth" show={(v) => num(v, 2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={gap > 0 ? `U over W of ${num(u, 2)}: a gap of ${num(gap, 2)} W, an insulator.` : `U over W of ${num(u, 2)}: the bands overlap, a metal.`}>
        <text x="60" y="11" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">band picture</text>
        <rect x="35" y={base - PX} width="50" height={PX} fill="none" stroke="var(--border-strong)" />
        <rect x="35" y={base - PX / 2} width="50" height={PX / 2} fill="var(--ch-accent)" fillOpacity="0.35" />
        <text x="60" y={base - PX - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">half full: metal</text>
        <text x="195" y="11" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">with repulsion U</text>
        <rect x="170" y={lowerTop} width="50" height={PX} fill="var(--ch-accent)" fillOpacity="0.35" stroke="var(--border-strong)" />
        <rect x="170" y={upperBottom - PX} width="50" height={PX} fill="none" stroke="var(--border-strong)" />
        {gap > 0 && (
          <g>
            <line x1="230" y1={lowerTop} x2="230" y2={upperBottom} stroke="var(--signal)" strokeWidth="1.5" />
            <text x="235" y={(lowerTop + upperBottom) / 2 + 3} fontSize="8" fill="var(--signal)">gap</text>
          </g>
        )}
        <text x="195" y={base + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">filled lower band</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Gap: <b>{gap > 0 ? `${num(gap, 2)} W` : 'none'}</b></span>
        <span>{gap > 0 ? 'Mott insulator' : 'Bands overlap: metal'}</span>
      </p>
    </div>
  )
}
