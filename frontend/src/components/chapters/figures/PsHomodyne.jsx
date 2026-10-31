import { useMemo, useState } from 'react'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { fmt, LEVELS } from './psShared.js'
import { makeState, quadratureDensity, sampleQuadrature, seededRng } from '../../../lib/sensing/phaseSpace.js'

/**
 * Fig. One phase of homodyne data. A homodyne detector set to phase θ
 * returns one value of x_θ per shot. The bars are a histogram of 1,000
 * seeded shots; the line is the true distribution, the shadow of W along
 * that direction. Each phase is one shadow; tomography needs many.
 */
const L = 5
const BINS = 40
const STATES = [
  { value: 'fock1', label: 'Fock |1⟩' },
  { value: 'cat', label: 'Cat' },
]
const PHASES = [
  { value: 0, label: '0°' },
  { value: 45, label: '45°' },
  { value: 90, label: '90°' },
]

export default function PsHomodyne() {
  const [key, setKey] = useState('cat')
  const [deg, setDeg] = useState(90)
  const theta = (deg * Math.PI) / 180
  const rho = useMemo(() => makeState(key, LEVELS[key]), [key])
  const xs = useMemo(() => sampleQuadrature(rho, theta, 1000, seededRng(1)), [rho, theta])
  const width = (2 * L) / BINS
  const counts = new Array(BINS).fill(0)
  for (const x of xs) {
    const i = Math.floor((x + L) / width)
    if (i >= 0 && i < BINS) counts[i] += 1
  }
  const dens = counts.map((cnt) => cnt / (xs.length * width))
  const curveX = Array.from({ length: 201 }, (_, i) => -L + (2 * L * i) / 200)
  const curve = curveX.map((x) => quadratureDensity(rho, theta, x))
  const top = Math.max(0.3, ...dens, ...curve) * 1.08

  const W = 300
  const H = 140
  const PAD = 24
  const sx = (x) => PAD + ((W - PAD - 8) * (x + L)) / (2 * L)
  const sy = (y) => H - 18 - ((H - 28) * y) / top
  const d = curveX.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(curve[i]).toFixed(1)}`).join('')
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="State" options={STATES} value={key} onChange={setKey} />
        <Chips label="Phase θ" options={PHASES} value={deg} onChange={setDeg} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Histogram of 1000 homodyne samples of the ${key} state at phase ${deg} degrees, with the true distribution.`}>
        <line x1={sx(-L)} y1={sy(0)} x2={sx(L)} y2={sy(0)} stroke="var(--border-strong)" />
        {dens.map((v, i) => (
          <rect key={i} x={sx(-L + i * width) + 0.5} y={sy(v)} width={sx(width) - sx(0) - 1} height={sy(0) - sy(v)}
            fill="var(--signal)" fillOpacity="0.35" />
        ))}
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {[-4, -2, 0, 2, 4].map((t) => (
          <text key={t} x={sx(t)} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
        ))}
        <text x={sx(L)} y={14} fontSize="8" textAnchor="end" fill="var(--text-secondary)">
          x<tspan baselineShift="sub" fontSize="6">θ</tspan>
        </text>
      </svg>
      <p className="fig-dm-readout">
        <span>Shots: <b>1,000</b></span>
        <span>Mean of the shots: <b>{fmt(mean, 2)}</b></span>
      </p>
      <SettledReadout text={`${key} at ${deg} degrees: 1000 shots with mean ${fmt(mean, 2)}.`} />
    </div>
  )
}
