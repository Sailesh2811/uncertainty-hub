import { useState } from 'react'
import { isolator } from '../../../lib/materials/magnetism.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - A Faraday isolator. Input polariser at 0°, a rotator meant to turn
 * the light by 45°, output polariser at 45°. The rotation sense is fixed by
 * B, not by the direction of travel, so reflected light comes back turned a
 * further 45° and meets the input polariser at 90°. A rotator off by δ lets
 * sin²(2δ) of the reflection back.
 */

const W = 290
const H = 150

function Arrow({ x, y, deg, color }) {
  const r = 13
  const a = (deg * Math.PI) / 180
  const dx = r * Math.sin(a)
  const dy = -r * Math.cos(a)
  return <line x1={x - dx} y1={y - dy} x2={x + dx} y2={y + dy} stroke={color} strokeWidth="2" />
}

export default function MgIsolator() {
  const [delta, setDelta] = useState(1)
  const iso = isolator(delta)
  const rot = 45 + delta
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Error δ" value={delta} min={0} max={5} step={0.5} onChange={setDelta} aria="Rotation error in degrees" show={(v) => `${num(v, 1)}°`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Rotation error ${delta} degrees: forward transmission ${num(iso.forward * 100, 2)} percent, isolation ${Number.isFinite(iso.isolationDb) ? num(iso.isolationDb, 1) : 'unlimited'} decibels.`}>
        <rect x="55" y="40" width="8" height="70" fill="var(--border-strong)" />
        <rect x="120" y="50" width="60" height="50" rx="4" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <rect x="235" y="40" width="8" height="70" fill="var(--border-strong)" />
        <text x="59" y="122" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">polariser 0°</text>
        <text x="150" y="122" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">rotator in B</text>
        <text x="239" y="122" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">polariser 45°</text>
        <text x="8" y="58" fontSize="8" fill="var(--text-muted)">forward</text>
        <Arrow x={92} y={60} deg={0} color="var(--ch-accent)" />
        <Arrow x={208} y={60} deg={rot} color="var(--ch-accent)" />
        <text x="8" y="98" fontSize="8" fill="var(--text-muted)">back</text>
        <Arrow x={208} y={92} deg={45} color="var(--text-secondary)" />
        <Arrow x={92} y={92} deg={45 + rot} color="var(--signal)" />
        <text x="92" y="142" fontSize="8" textAnchor="middle" fill="var(--signal)">returns at {num(90 + 2 * delta, 0)}°</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Forward through: <b>{num(iso.forward * 100, 2)}%</b></span>
        <span>Reflection let back: <b>{iso.back === 0 ? '0' : sci(iso.back, 2)}</b></span>
        <span>Isolation: <b>{Number.isFinite(iso.isolationDb) ? `${num(iso.isolationDb, 1)} dB` : 'unlimited'}</b></span>
      </p>
    </div>
  )
}
