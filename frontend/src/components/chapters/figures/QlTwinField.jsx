import { useState } from 'react'
import { channelEta } from '../../../lib/qcomm/links.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { sci } from './qlShared.js'

/**
 * Fig. - Twin-field QKD: two half links meeting in the middle.
 *
 * Alice and Bob each send a weak pulse with a chosen phase towards Charlie,
 * L/2 away. Charlie interferes them on a beam splitter and announces which
 * detector clicked. A click needs one photon from either side to cross one
 * half, so it scales with η(L/2) = √η(L). At 400 km: η = 10⁻⁸ for the whole
 * link, 10⁻⁴ for one half.
 */

const W = 300
const H = 130

export default function QlTwinField() {
  const [L, setL] = useState(400)
  const whole = channelEta(L)
  const half = channelEta(L / 2)
  const cy = 58
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Link length" options={[200, 400, 600].map((v) => ({ value: v, label: `${v} km` }))} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Twin field over ${L} km: the whole link transmits ${sci(whole, 2)}, each half ${sci(half, 2)}, the square root.`}>
        {/* Alice */}
        <rect x="8" y={cy - 14} width="44" height="28" rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="30" y={cy - 1} fontSize="8" textAnchor="middle" fill="var(--text-primary)">Alice</text>
        <text x="30" y={cy + 9} fontSize="7" textAnchor="middle" fill="var(--text-muted)">pulse, phase</text>
        {/* Bob */}
        <rect x={W - 52} y={cy - 14} width="44" height="28" rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x={W - 30} y={cy - 1} fontSize="8" textAnchor="middle" fill="var(--text-primary)">Bob</text>
        <text x={W - 30} y={cy + 9} fontSize="7" textAnchor="middle" fill="var(--text-muted)">pulse, phase</text>
        {/* fibres */}
        <line x1="52" y1={cy} x2="134" y2={cy} stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <line x1="166" y1={cy} x2={W - 52} y2={cy} stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <text x="93" y={cy - 6} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{L / 2} km</text>
        <text x={W - 93} y={cy - 6} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{L / 2} km</text>
        {/* Charlie: beam splitter and two detectors */}
        <rect x="134" y={cy - 16} width="32" height="32" fill="none" stroke="var(--border-strong)" />
        <line x1="134" y1={cy + 16} x2="166" y2={cy - 16} stroke="var(--text-primary)" strokeWidth="1.2" />
        <circle cx="150" cy={cy - 30} r="6" fill="none" stroke="var(--signal)" />
        <circle cx="150" cy={cy + 30} r="6" fill="none" stroke="var(--signal)" />
        <line x1="150" y1={cy - 16} x2="150" y2={cy - 24} stroke="var(--border-strong)" />
        <line x1="150" y1={cy + 16} x2="150" y2={cy + 24} stroke="var(--border-strong)" />
        <text x="162" y={cy - 28} fontSize="7" fill="var(--text-muted)">D0</text>
        <text x="162" y={cy + 33} fontSize="7" fill="var(--text-muted)">D1</text>
        <text x="150" y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-primary)">Charlie, untrusted</text>
      </svg>
      <p className="fig-dm-readout">
        <span>η whole link: <b>{sci(whole, 2)}</b></span>
        <span>η one half: <b>{sci(half, 2)}</b></span>
        <span>Ratio: <b>{sci(half / whole, 2)}</b></span>
      </p>
    </div>
  )
}
