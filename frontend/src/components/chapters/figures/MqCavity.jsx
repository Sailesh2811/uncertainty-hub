import { useState } from 'react'
import { fockDecay, poisson, moments, coherentAmplitude } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - a cavity leaking into a cold bath. Photon-number bars for a Fock
 * state |4⟩ (binomial thinning) or a coherent state with α = 2 (Poisson with
 * mean 4e^(−κt)), at a chosen κt. The outlined bars are the start.
 */

const W = 260
const H = 130
const L = 26
const B = 22
const T = 8
const MAX_N = 8
const bw = (W - L - 8) / (MAX_N + 1)
const sy = (p) => H - B - (H - B - T) * p

export default function MqCavity() {
  const [kind, setKind] = useState('fock')
  const [kt, setKt] = useState(0.69)
  const start = kind === 'fock' ? [0, 0, 0, 0, 1] : poisson(4, 40)
  // Poisson to 40 so the mean and variance are exact; the bars stop at 8.
  const now = kind === 'fock' ? fockDecay(4, 1, kt) : poisson(coherentAmplitude(2, 1, kt) ** 2, 40)
  const { mean, variance } = moments(now)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Starting state" value={kind} onChange={setKind}
          options={[{ value: 'fock', label: 'Fock |4⟩' }, { value: 'coherent', label: 'Coherent α = 2' }]} />
        <OsSlider label="κt" value={kt} min={0} max={3} step={0.01} onChange={setKt} aria="Elapsed time times the decay rate" show={(v) => v.toFixed(2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Photon number distribution at kappa t ${kt.toFixed(2)}: mean ${mean.toFixed(3)}, variance ${variance.toFixed(3)}.`}>
        <line x1={L} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((v) => <text key={v} x={L - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>)}
        {Array.from({ length: MAX_N + 1 }, (_, m) => (
          <g key={m}>
            <rect x={L + m * bw + 3} y={sy(now[m] ?? 0)} width={bw - 6} height={sy(0) - sy(now[m] ?? 0)} fill="var(--ch-accent)" opacity="0.85" />
            <rect x={L + m * bw + 3} y={sy(start[m] ?? 0)} width={bw - 6} height={sy(0) - sy(start[m] ?? 0)} fill="none" stroke="var(--text-muted)" strokeDasharray="2 2" />
            <text x={L + m * bw + bw / 2} y={H - 9} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{m}</text>
          </g>
        ))}
        <text x={W - 8} y={H - 1} fontSize="8" textAnchor="end" fill="var(--text-secondary)">photons</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Mean: <b>{mean.toFixed(3)}</b></span>
        <span>Variance: <b>{variance.toFixed(3)}</b></span>
        <span>Survival e<sup>−κt</sup>: <b>{Math.exp(-kt).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`At kappa t ${kt.toFixed(2)}: mean ${mean.toFixed(3)}, variance ${variance.toFixed(3)}.`} />
    </div>
  )
}
