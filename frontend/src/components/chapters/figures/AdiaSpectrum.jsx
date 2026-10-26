import { useMemo, useState } from 'react'
import { ising3Problem, spectrum, bitsOf } from '../../../lib/quantum/adiabatic.js'
import AdiaFrame from './AdiaFrame.jsx'
import { pathOf } from './adiaPath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the spectrum along the path, for the three-qubit Ising instance.
 *
 * H(s) = (1 − s)(−X₀ − X₁ − X₂) + s H_P, with H_P = Z₀Z₁ + Z₁Z₂ + 0.5 Z₀Z₂
 * − 0.5 Z₀. The eight curves are the eigenvalues of H(s). The bars are the
 * probabilities of the eight bit strings in the ground state at the chosen s:
 * flat at s = 0, all on 010 at s = 1.
 */

export default function AdiaSpectrum() {
  const problem = useMemo(() => ising3Problem(), [])
  const sp = useMemo(() => spectrum(problem, 101), [problem])
  const [k, setK] = useState(50)
  const s = sp.s[k]
  const g = sp.ground[k]
  const probs = g.map((x) => x * x)
  const nLevels = sp.levels[0].length
  const top = probs.indexOf(Math.max(...probs))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Path s</span>
          <input type="range" min="0" max="100" step="1" value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-label="Path position s" aria-valuetext={s.toFixed(2)} />
          <b>{s.toFixed(2)}</b>
        </label>
      </div>

      <AdiaFrame x={[0, 1]} y={[-3.2, 3.2]} xticks={[0, 0.5, 1]} yticks={[-3, 0, 3]} xlabel="path s" ylabel="energy"
        label={`Eight energy levels against s. At s ${s.toFixed(2)} the ground energy is ${sp.levels[k][0].toFixed(3)} and the gap ${sp.gap[k].toFixed(3)}.`}>
        {(sx, sy) => (
          <>
            {Array.from({ length: nLevels }, (_, j) => (
              <path key={j} d={pathOf(sp.s.map((x, q) => [x, sp.levels[q][j]]), sx, sy)} fill="none"
                stroke={j === 0 ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={j === 0 ? 2 : 1} />
            ))}
            <line x1={sx(s)} y1={sy(3.2)} x2={sx(s)} y2={sy(-3.2)} stroke="var(--signal)" strokeDasharray="2 3" />
            <circle cx={sx(s)} cy={sy(sp.levels[k][0])} r="3.5" fill="var(--ch-accent)" />
          </>
        )}
      </AdiaFrame>

      <svg viewBox="0 0 300 70" role="img" style={{ display: 'block', width: '100%', maxWidth: '24rem', margin: '0 auto' }}
        aria-label={`Ground state probabilities at s ${s.toFixed(2)}. Largest on ${bitsOf(top, 3)}: ${probs[top].toFixed(2)}.`}>
        {probs.map((p, x) => (
          <g key={x}>
            <rect x={20 + x * 34} y={50 - 44 * p} width="24" height={44 * p} fill={x === 2 ? 'var(--ch-accent)' : 'var(--border-strong)'} />
            <text x={32 + x * 34} y={63} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{bitsOf(x, 3)}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Ground energy: <b>{sp.levels[k][0].toFixed(3)}</b></span>
        <span>Gap to the next level: <b>{sp.gap[k].toFixed(3)}</b></span>
        <span>P(010): <b>{probs[2].toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`s ${s.toFixed(2)}: ground energy ${sp.levels[k][0].toFixed(3)}, gap ${sp.gap[k].toFixed(3)}, probability of 010 ${probs[2].toFixed(3)}.`} />
    </div>
  )
}
