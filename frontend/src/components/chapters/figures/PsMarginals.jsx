import { useState } from 'react'
import PsMap from './PsMap.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { fmt, presetGrid, LEVELS } from './psShared.js'
import { makeState, quadratureDensity } from '../../../lib/sensing/phaseSpace.js'

/**
 * Fig. Shadows. The Wigner function is not a probability, but its shadows
 * are: integrate over p and you get the distribution of x; integrate over x
 * and you get the distribution of p. Below the map, P(x); beside it, P(p).
 */
const L = 4
const OPTIONS = [
  { value: 'squeezed', label: 'Squeezed' },
  { value: 'fock1', label: 'Fock |1⟩' },
  { value: 'cat', label: 'Cat' },
]

function Curve({ rho, theta, label }) {
  const W = 200
  const H = 70
  const PAD = 24
  const xs = Array.from({ length: 161 }, (_, i) => -L + (2 * L * i) / 160)
  const ys = xs.map((x) => quadratureDensity(rho, theta, x))
  const top = Math.max(0.2, ...ys) * 1.1
  const sx = (x) => PAD + ((W - PAD - 8) * (x + L)) / (2 * L)
  const sy = (y) => H - 16 - ((H - 24) * y) / top
  const d = xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(ys[i]).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img" aria-label={label}>
      <line x1={sx(-L)} y1={sy(0)} x2={sx(L)} y2={sy(0)} stroke="var(--border-strong)" />
      <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
      <text x={sx(L)} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{theta ? 'P(p) against p' : 'P(x) against x'}</text>
    </svg>
  )
}

export default function PsMarginals() {
  const [key, setKey] = useState('squeezed')
  const rho = makeState(key, LEVELS[key])
  const g = presetGrid(key, 'W', L)
  const peakX = quadratureDensity(rho, 0, 0)
  const peakP = quadratureDensity(rho, Math.PI / 2, 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="State" options={OPTIONS} value={key} onChange={setKey} />
      </div>
      <PsMap g={g} label={`Wigner function of the ${key} state, with its two marginals below.`} />
      <Curve rho={rho} theta={0} label="The distribution of x: the Wigner function summed over p." />
      <Curve rho={rho} theta={Math.PI / 2} label="The distribution of p: the Wigner function summed over x." />
      <p className="fig-dm-readout">
        <span>P(x = 0): <b>{fmt(peakX)}</b></span>
        <span>P(p = 0): <b>{fmt(peakP)}</b></span>
      </p>
      <SettledReadout text={`${key}: P(x = 0) is ${fmt(peakX)} and P(p = 0) is ${fmt(peakP)}.`} />
    </div>
  )
}
