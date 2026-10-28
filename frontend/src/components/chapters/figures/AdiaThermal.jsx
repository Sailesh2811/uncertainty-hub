import { useState } from 'react'
import { ising3Problem, thermalGroundProbability, bitsOf } from '../../../lib/quantum/adiabatic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a finite temperature spreads the answer.
 *
 * A model, not a device: if an anneal of the three-qubit instance ends in
 * thermal equilibrium at temperature kT, each bit string x is read with
 * probability ∝ exp(−E(x)/kT). The bars are those probabilities; the
 * ground state 010 (E = −2) is the coloured bar. The three strings at
 * E = −1 are the first to take probability as kT rises.
 */

const TEMPS = [0.1, 0.25, 0.5, 1, 2, 5]
const problem = ising3Problem()
const E = problem.costs

export default function AdiaThermal() {
  const [i, setI] = useState(2)
  const kT = TEMPS[i]
  const e0 = Math.min(...E)
  const w = E.map((e) => Math.exp(-(e - e0) / kT))
  const Z = w.reduce((a, b) => a + b, 0)
  const probs = w.map((x) => x / Z)
  const pg = thermalGroundProbability(E, kT)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Temperature kT</span>
          <input type="range" min="0" max={TEMPS.length - 1} step="1" value={i} onChange={(e) => setI(Number(e.target.value))}
            aria-label="Temperature kT" aria-valuetext={String(kT)} />
          <b>{kT}</b>
        </label>
      </div>

      <svg viewBox="0 0 300 110" role="img" style={{ display: 'block', width: '100%', maxWidth: '24rem', margin: '0 auto' }}
        aria-label={`Thermal probabilities of the eight bit strings at kT ${kT}. The ground state 010 has ${pg.toFixed(3)}.`}>
        <line x1="14" y1="80" x2="292" y2="80" stroke="var(--border-strong)" />
        {probs.map((p, x) => (
          <g key={x}>
            <rect x={20 + x * 34} y={80 - 70 * p} width="24" height={70 * p} fill={E[x] === e0 ? 'var(--ch-accent)' : 'var(--border-strong)'} />
            <text x={32 + x * 34} y={92} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{bitsOf(x, 3)}</text>
            <text x={32 + x * 34} y={104} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{E[x] < 0 ? `−${-E[x]}` : E[x]}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>P(ground 010): <b>{pg.toFixed(3)}</b></span>
        <span>Energy row: E(x) of each string</span>
      </p>
      <SettledReadout text={`kT ${kT}: the ground state is read with probability ${pg.toFixed(3)}.`} />
    </div>
  )
}
