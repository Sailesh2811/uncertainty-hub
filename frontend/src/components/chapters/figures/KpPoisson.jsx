import { useState } from 'react'
import { poisson, multiPhoton } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - photons per pulse of an attenuated laser.
 *
 * P(n) = e^−μ μ^n / n!. The bars are n = 0, 1, 2 and 3 or more. The
 * readout gives the share of non-empty pulses that carry two or more
 * photons, which is what a photon-number-splitting attack feeds on.
 */

const W = 280
const H = 160
const PAD = 30
const BARS = ['0', '1', '2', '3+']

export default function KpPoisson() {
  const [mu, setMu] = useState(0.1)
  const p = [poisson(mu, 0), poisson(mu, 1), poisson(mu, 2), 1 - poisson(mu, 0) - poisson(mu, 1) - poisson(mu, 2)]
  const multi = multiPhoton(mu)
  const share = multi / (1 - p[0])
  const bw = (W - 2 * PAD) / BARS.length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Mean μ</span>
          <input type="range" min="0.05" max="1" step="0.05" value={mu} onChange={(e) => setMu(Number(e.target.value))}
            aria-label="Mean photon number mu" aria-valuetext={mu.toFixed(2)} />
          <b>{mu.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '22rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`Photon number probabilities at mu ${mu.toFixed(2)}: ${p.map((v, i) => `${BARS[i]} photons ${v.toFixed(4)}`).join(', ')}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        {p.map((v, i) => {
          const hgt = (H - 2 * PAD) * v
          const x = PAD + i * bw + 8
          return (
            <g key={BARS[i]}>
              <rect x={x} y={H - PAD - hgt} width={bw - 16} height={Math.max(hgt, 0.5)}
                fill={i >= 2 ? 'var(--signal)' : 'var(--ch-accent)'} opacity={i === 0 ? 0.45 : 1} />
              <text x={x + (bw - 16) / 2} y={H - PAD - hgt - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{v.toFixed(4)}</text>
              <text x={x + (bw - 16) / 2} y={H - PAD + 13} fontSize="10" textAnchor="middle" fill="var(--text-muted)">{BARS[i]}</text>
            </g>
          )
        })}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">photons in the pulse, n</text>
      </svg>

      <p className="fig-dm-readout">
        <span>P(1) = <b>{p[1].toFixed(4)}</b></span>
        <span>P(n ≥ 2) = <b>{multi.toFixed(5)}</b></span>
        <span>Multi among non-empty: <b>{(share * 100).toFixed(1)}%</b></span>
      </p>
      <SettledReadout text={`At mu ${mu.toFixed(2)}: one photon ${p[1].toFixed(4)}, two or more ${multi.toFixed(5)}, which is ${(share * 100).toFixed(1)} percent of the pulses that carry any photon.`} />
    </div>
  )
}
