import { useState } from 'react'
import { coherentDist, fockDist, thermalDist, thin, meanOf, fano, g2 } from '../../../lib/sensing/photodetection.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - loss before a counter is binomial thinning.
 *
 * Three states of mean photon number 2. Outlined bars: the photon-number
 * distribution reaching the detector. Filled bars: the counts a perfect
 * counter records after each photon survives with probability η. A coherent
 * state stays Poisson, a thermal state stays thermal, and the Fock state |2⟩
 * spreads into a binomial. The Fano factor moves toward 1; g2 does not move.
 */

const STATES = [
  { value: 'coherent', label: 'Coherent' },
  { value: 'fock', label: 'Fock |2⟩' },
  { value: 'thermal', label: 'Thermal' },
]

const dist = (id) => (id === 'coherent' ? coherentDist(2, 60) : id === 'fock' ? fockDist(2, 60) : thermalDist(2, 200))

const W = 300
const H = 150
const PAD = 26
const N = 7
const f3 = (v) => v.toFixed(3)

export default function QdThinning() {
  const [id, setId] = useState('fock')
  const [eta, setEta] = useState(0.5)
  const before = dist(id)
  const after = thin(before, eta)
  const top = Math.max(0.5, ...before.slice(0, N), ...after.slice(0, N))
  const slot = (W - 2 * PAD) / N
  const sy = (p) => H - PAD - ((H - 2 * PAD) * p) / top

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Input state" options={STATES} value={id} onChange={setId} />
        <OsSlider label="η" value={eta} min={0.05} max={1} step={0.05} onChange={setEta} aria="Detection efficiency eta" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Counts after efficiency ${eta.toFixed(2)}: ${after.slice(0, 4).map((p, n) => `${n} photons ${f3(p)}`).join(', ')}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {before.slice(0, N).map((p, n) => {
          const x = PAD + n * slot
          return (
            <g key={n}>
              <rect x={x + 4} y={sy(p)} width={slot - 8} height={sy(0) - sy(p)} fill="none" stroke="var(--text-muted)" strokeDasharray="3 2" />
              <rect x={x + 10} y={sy(after[n])} width={slot - 20} height={sy(0) - sy(after[n])} fill="var(--ch-accent)" opacity="0.85" />
              <text x={x + slot / 2} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{n}</text>
            </g>
          )
        })}
        <text x={W - PAD} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">counts</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Mean counted: <b>{f3(meanOf(after))}</b></span>
        <span>Fano factor: <b>{f3(fano(after))}</b></span>
        <span>g2: <b>{f3(g2(after))}</b></span>
      </p>
      <SettledReadout text={`${id}, efficiency ${eta.toFixed(2)}: mean ${f3(meanOf(after))}, Fano ${f3(fano(after))}, g2 ${f3(g2(after))}.`} />
    </div>
  )
}
