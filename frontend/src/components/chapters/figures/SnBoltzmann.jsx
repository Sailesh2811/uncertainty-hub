import { useState } from 'react'
import { boltzmann, ratio, meanPhotons, partition } from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - the Boltzmann distribution on an oscillator's ladder.
 *
 * A 5 GHz resonator has levels n = 0, 1, 2, ... spaced by hf. At
 * temperature T level n has probability e^(−n hf/kT)/Z. The bars are those
 * probabilities for the first six levels; the readout is hf/kT, Z and the
 * Gibbs average ⟨n⟩, the mean photon number. Two hundred levels are summed, which
 * is exact to the digits shown at every temperature offered.
 */

const F = 5e9
const LEVELS = 200
const TEMPS = [0.02, 0.05, 0.1, 0.3, 1]
const W = 300
const H = 160
const tLabel = (t) => (t < 1 ? `${Math.round(t * 1000)} mK` : `${t} K`)

export default function SnBoltzmann() {
  const [t, setT] = useState(0.1)
  const x = ratio(F, t)
  const e = Array.from({ length: LEVELS }, (_, n) => n * x)
  const p = boltzmann(e)
  const nbar = meanPhotons(F, t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" value={t} onChange={setT} options={TEMPS.map((v) => ({ value: v, label: tLabel(v) }))} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`5 GHz resonator at ${tLabel(t)}. Probabilities of 0, 1 and 2 photons: ${p.slice(0, 3).map((v) => v.toFixed(3)).join(', ')}. Mean photon number ${nbar.toFixed(3)}.`}>
        {p.slice(0, 6).map((v, n) => {
          const y = H - 26 - n * 22
          return (
            <g key={n}>
              <line x1={44} y1={y} x2={92} y2={y} stroke="var(--text-secondary)" strokeWidth="1.5" />
              <text x={38} y={y + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">n = {n}</text>
              <rect x={100} y={y - 7} width={Math.max(0.5, 160 * v)} height={10} fill="var(--ch-accent)" opacity="0.8" />
              <text x={104 + 160 * v} y={y + 1} fontSize="8" fill="var(--text-secondary)">{v.toFixed(3)}</text>
            </g>
          )
        })}
        <text x={68} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">levels, hf apart</text>
        <text x={180} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">probability</text>
      </svg>

      <p className="fig-dm-readout">
        <span>hf/kT: <b>{x.toFixed(2)}</b></span>
        <span>Z: <b>{partition(e).toFixed(3)}</b></span>
        <span>⟨n⟩: <b>{nbar.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${tLabel(t)}: hf over kT ${x.toFixed(2)}, mean photon number ${nbar.toFixed(3)}.`} />
    </div>
  )
}
