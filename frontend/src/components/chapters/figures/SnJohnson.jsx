import { useMemo, useState } from 'react'
import { johnsonVrms, noiseTrace, volts } from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - Johnson noise across a 50 Ω resistor.
 *
 * The rms voltage is √(4kTRΔf). The trace is one seeded run of white
 * Gaussian noise scaled to that rms, drawn on a fixed ±30 µV axis, so
 * cooling and narrowing the bandwidth visibly flatten it. The trace is an
 * illustration of size; its sample-to-sample timing is not to scale.
 */

const R = 50
const W = 300
const H = 130
const PAD = 30
const N = 200
const FULL = 30e-6
const sx = lin(0, N - 1, PAD, W - 8)
const sy = lin(-FULL, FULL, H - 12, 12)
const TEMPS = [{ value: 300, label: '300 K' }, { value: 4, label: '4 K' }, { value: 0.02, label: '20 mK' }]
const BANDS = [{ value: 1e4, label: '10 kHz' }, { value: 1e6, label: '1 MHz' }, { value: 1e8, label: '100 MHz' }]

export default function SnJohnson() {
  const [t, setT] = useState(300)
  const [bw, setBw] = useState(1e6)
  const v = johnsonVrms(t, R, bw)
  const unit = useMemo(() => noiseTrace('white', N, 3), [])
  const pts = unit.map((u, i) => `${sx(i).toFixed(1)},${sy(Math.max(-FULL, Math.min(FULL, u * v))).toFixed(1)}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" value={t} onChange={setT} options={TEMPS} />
        <Chips label="Bandwidth" value={bw} onChange={setBw} options={BANDS} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Noise voltage across 50 ohms at ${TEMPS.find((x) => x.value === t).label} in ${BANDS.find((x) => x.value === bw).label}: ${volts(v)} rms.`}>
        <line x1={PAD} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
        {[-30, -15, 0, 15, 30].map((m) => (
          <text key={m} x={PAD - 4} y={sy(m * 1e-6) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{m < 0 ? `−${-m}` : m}</text>
        ))}
        <text x={4} y={10} fontSize="8" fill="var(--text-secondary)">µV</text>
        <rect x={PAD} y={sy(v)} width={W - 8 - PAD} height={Math.max(0.3, sy(-v) - sy(v))} fill="var(--signal)" opacity="0.15" />
        <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="1" />
      </svg>

      <p className="fig-dm-readout">
        <span>V<sub>rms</sub>: <b>{volts(v)}</b></span>
        <span>R: <b>50 Ω</b></span>
      </p>
      <SettledReadout text={`Johnson noise ${volts(v)} rms.`} />
    </div>
  )
}
