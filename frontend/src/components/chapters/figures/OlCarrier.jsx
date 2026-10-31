import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips, Pow10 } from './snShared.jsx'
import { readableHz, CARRIERS } from './olShared.js'

/**
 * Fig. - why light: the carrier sets how much bandwidth a channel can have.
 *
 * One row per carrier on a logarithmic frequency axis: Wi-Fi at 2.4 GHz, a
 * microwave link at 80 GHz and C-band light at 193.4 THz. A dot marks the
 * carrier and the bar runs up to 1% of it, the bandwidth a channel could use:
 * 24 MHz, 0.8 GHz and 1.93 THz.
 */

const W = 300
const H = 130
const L = 70
const R = 290
const X0 = 6 // 10⁶ Hz
const X1 = 15 // 10¹⁵ Hz
const sx = (hz) => L + ((R - L) * (Math.log10(hz) - X0)) / (X1 - X0)
const ROWS = Object.entries(CARRIERS)

export default function OlCarrier() {
  const [key, setKey] = useState('light')
  const c = CARRIERS[key]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Carrier" value={key} onChange={setKey}
          options={ROWS.map(([k, v]) => ({ value: k, label: v.label }))} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${c.label}: one percent of the carrier is ${readableHz(c.hz * 0.01)}.`}>
        {ROWS.map(([k, v], i) => {
          const y = 18 + i * 28
          const on = k === key
          return (
            <g key={k}>
              <text x={L - 6} y={y + 4} fontSize="8" textAnchor="end" fill={on ? 'var(--text-primary)' : 'var(--text-muted)'}>{v.short}</text>
              <rect x={L} y={y - 4} width={sx(v.hz * 0.01) - L} height="8" fill="var(--ch-accent)" opacity={on ? 0.85 : 0.3} />
              <circle cx={sx(v.hz)} cy={y} r="3.5" fill={on ? 'var(--signal)' : 'var(--text-muted)'} />
            </g>
          )
        })}
        <line x1={L} y1={100} x2={R} y2={100} stroke="var(--border-strong)" />
        {[6, 9, 12, 15].map((e) => (
          <g key={e}>
            <line x1={sx(10 ** e)} y1={97} x2={sx(10 ** e)} y2={103} stroke="var(--border-strong)" />
            <Pow10 x={sx(10 ** e)} y={114} e={e} />
          </g>
        ))}
        <text x={R} y={126} fontSize="8" textAnchor="end" fill="var(--text-secondary)">frequency (Hz)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Carrier: <b>{readableHz(c.hz)}</b></span>
        <span>1% of it: <b>{readableHz(c.hz * 0.01)}</b></span>
      </p>
    </div>
  )
}
