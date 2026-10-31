import { useState } from 'react'
import { riseTimeBudget, RISE_80 } from '../../../lib/comm/links.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { num } from './olShared.js'

/**
 * Fig. - the rise-time budget: how fast the link can switch.
 *
 * Four bars in picoseconds: the transmitter (20 ps), the receiver (30 ps),
 * the spread chromatic dispersion adds, |D| L Δλ, and their root sum of
 * squares, the system rise time. A non-return-to-zero signal needs it below
 * about 0.7 of a bit, so the readout gives the highest bit rate, 0.7/t_sys.
 * A directly modulated laser 0.1 nm wide limits 80 km to about 5 Gb/s; an
 * external modulator 0.01 nm wide lifts it to about 18 Gb/s.
 */

const W = 300
const H = 110
const L = 76
const R = 288
const MAX = 260 // ps on the axis

export default function OlRise() {
  const [width, setWidth] = useState(0.1)
  const [len, setLen] = useState(80)
  const r = riseTimeBudget({ ...RISE_80, linewidthNm: width, lengthKm: len })
  const bars = [
    ['Transmitter', RISE_80.txPs],
    ['Receiver', RISE_80.rxPs],
    ['Dispersion', r.dispersionPs],
    ['System', r.systemPs],
  ]
  const sx = (ps) => L + ((R - L) * Math.min(ps, MAX)) / MAX

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Laser" value={width} onChange={setWidth}
          options={[{ value: 0.1, label: 'Direct, 0.1 nm' }, { value: 0.01, label: 'External, 0.01 nm' }]} />
        <OsSlider label="Span" value={len} min={10} max={120} step={10} onChange={setLen} aria="Span length in kilometres" show={(v) => `${v} km`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`System rise time ${num(r.systemPs, 1)} picoseconds, so at most ${num(r.maxGbps, 1)} gigabits per second.`}>
        {bars.map(([label, ps], i) => (
          <g key={label}>
            <text x={L - 6} y={16 + i * 20} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{label}</text>
            <rect x={L} y={9 + i * 20} width={sx(ps) - L} height="10"
              fill={label === 'System' ? 'var(--text-primary)' : 'var(--ch-accent)'} opacity={label === 'System' ? 0.8 : 0.75} />
            <text x={sx(ps) + 3} y={17 + i * 20} fontSize="7" fill="var(--text-muted)">{num(ps, 1)} ps{ps > MAX ? ' (off scale)' : ''}</text>
          </g>
        ))}
        <line x1={L} y1={92} x2={R} y2={92} stroke="var(--border-strong)" />
        {[0, 100, 200].map((t) => <text key={t} x={sx(t)} y={103} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        <text x={R} y={103} fontSize="7" textAnchor="end" fill="var(--text-secondary)">ps</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Dispersion: <b>{num(r.dispersionPs, 1)} ps</b></span>
        <span>System: <b>{num(r.systemPs, 1)} ps</b></span>
        <span>Highest rate: <b>{num(r.maxGbps, 1)} Gb/s</b></span>
      </p>
    </div>
  )
}
