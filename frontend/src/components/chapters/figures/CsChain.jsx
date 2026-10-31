import { useState } from 'react'
import { bandwidthOf, si } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './snScales.js'

/**
 * Fig. - the measurement chain, and what averaging does to the bandwidth.
 *
 * Five boxes from the quantity to the reading. Below them, the averaging
 * time τ sets the noise bandwidth Δf = 1/(2τ), and a white noise of
 * 10 nV/√Hz becomes an rms noise of 10 nV × √Δf.
 */

const W = 300
const H = 92
const BOXES = ['Quantity', 'Transducer', 'Amplifier', 'Filter', 'Reading']
const DENSITY = 10e-9
const TAUS = [
  { value: 1e-3, label: '1 ms' },
  { value: 1e-2, label: '10 ms' },
  { value: 0.1, label: '100 ms' },
  { value: 1, label: '1 s' },
]

export default function CsChain() {
  const [tau, setTau] = useState(1e-3)
  const df = bandwidthOf(tau)
  const noise = DENSITY * Math.sqrt(df)
  const bw = 50
  const gap = (W - 10 - BOXES.length * bw) / (BOXES.length - 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Averaging time" options={TAUS} value={tau} onChange={setTau} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`A sensor chain: quantity, transducer, amplifier, filter, reading. Averaging for ${TAUS.find((t) => t.value === tau).label} gives a bandwidth of ${si(df, 'Hz')}.`}>
        {BOXES.map((b, i) => {
          const x = 5 + i * (bw + gap)
          const on = b === 'Filter'
          return (
            <g key={b}>
              <rect x={x} y={14} width={bw} height={30} rx="4" fill={on ? 'var(--ch-accent)' : 'var(--surface-soft)'}
                fillOpacity={on ? 0.15 : 1} stroke={on ? 'var(--ch-accent)' : 'var(--border-strong)'} />
              <text x={x + bw / 2} y={33} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{b}</text>
              {i < BOXES.length - 1 && (
                <path d={`M${x + bw + 1} 29 L${x + bw + gap - 3} 29 M${x + bw + gap - 7} 26 L${x + bw + gap - 3} 29 L${x + bw + gap - 7} 32`}
                  fill="none" stroke="var(--text-muted)" />
              )}
            </g>
          )
        })}
        <text x={W / 2} y={62} fontSize="8.5" textAnchor="middle" fill="var(--text-secondary)">
          noise enters at every stage; the filter sets the bandwidth Δf
        </text>
        <text x={W / 2} y={80} fontSize="9" textAnchor="middle" fill="var(--signal)">
          Δf = 1/(2τ) = {si(df, 'Hz')}
        </text>
      </svg>

      <p className="fig-dm-readout">
        <span>Bandwidth: <b>{si(df, 'Hz')}</b></span>
        <span>Noise from 10 nV/√Hz: <b>{si(noise, 'V')}</b></span>
      </p>
      <SettledReadout text={`Averaging time ${TAUS.find((t) => t.value === tau).label}: bandwidth ${si(df, 'Hz')}, noise ${si(noise, 'V')}.`} />
    </div>
  )
}
