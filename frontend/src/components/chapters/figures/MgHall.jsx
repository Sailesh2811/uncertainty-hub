import { useState } from 'react'
import { hallVoltage, hallCoefficient, volts, HALL_SAMPLES } from '../../../lib/materials/magnetism.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - A Hall bar. Current runs to the right, the field B points out of
 * the page. The magnetic force pushes the carriers toward the lower edge
 * whatever their sign, so the lower edge charges negative for electrons and
 * positive for holes. VH is read as the lower edge minus the upper edge.
 */

const W = 280
const H = 150

export default function MgHall() {
  const [key, setKey] = useState('cu')
  const [sign, setSign] = useState(-1)
  const [B, setB] = useState(1)
  const smp = HALL_SAMPLES[key]
  const V = hallVoltage({ I: smp.I, B, n: smp.n, t: smp.t, sign })
  const lower = sign < 0 ? '−' : '+'
  const upper = sign < 0 ? '+' : '−'
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Sample" options={Object.entries(HALL_SAMPLES).map(([k, v]) => ({ value: k, label: v.label }))} value={key} onChange={setKey} />
        <Chips label="Carriers" options={[{ value: -1, label: 'Electrons' }, { value: 1, label: 'Holes' }]} value={sign} onChange={setSign} />
        <OsSlider label="Field B" value={B} min={0} max={1} step={0.1} onChange={setB} aria="Magnetic field in tesla" show={(v) => `${num(v, 1)} T`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`${smp.label}, ${sign < 0 ? 'electrons' : 'holes'}, ${B} tesla: Hall voltage ${volts(V)}.`}>
        <rect x="40" y="45" width="200" height="60" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <line x1="20" y1="75" x2="260" y2="75" stroke="var(--ch-accent)" strokeWidth="1.5" markerEnd="url(#mg-hall-arrow)" />
        <defs>
          <marker id="mg-hall-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L8 4L0 8z" fill="var(--ch-accent)" />
          </marker>
        </defs>
        <text x="250" y="69" fontSize="8" textAnchor="end" fill="var(--text-secondary)">current I</text>
        {[70, 110, 150, 190, 230].map((x) => (
          <g key={x}>
            <text x={x - 10} y="58" fontSize="11" textAnchor="middle" fill="var(--text-primary)">{B > 0 ? upper : ''}</text>
            <text x={x - 10} y="101" fontSize="11" textAnchor="middle" fill="var(--text-primary)">{B > 0 ? lower : ''}</text>
          </g>
        ))}
        <circle cx="30" cy="25" r="7" fill="none" stroke="var(--text-secondary)" />
        <circle cx="30" cy="25" r="1.8" fill="var(--text-secondary)" />
        <text x="42" y="28" fontSize="8" fill="var(--text-secondary)">B out of the page</text>
        <line x1="140" y1="105" x2="140" y2="130" stroke="var(--signal)" />
        <line x1="140" y1="45" x2="140" y2="20" stroke="var(--signal)" />
        <text x="146" y="20" fontSize="8" fill="var(--signal)">voltmeter across the bar</text>
        <text x="146" y="140" fontSize="9" fill="var(--signal)">VH = {volts(V)}</text>
      </svg>
      <p className="fig-dm-readout">
        <span>{smp.note}, n = <b>{sci(smp.n, 2)}</b> per m³</span>
        <span>Hall coefficient: <b>{sci(hallCoefficient(smp.n, sign), 2)} m³/C</b></span>
        <span>VH: <b>{volts(V)}</b></span>
      </p>
    </div>
  )
}
