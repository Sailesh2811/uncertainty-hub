import { useMemo, useState } from 'react'
import { cat, densityOf, applyLoss, parityOf, photonDistribution } from '../../../lib/quantum/bosonic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. 4: an even cat before and after photon loss. Outlined bars are the
 * stored |C+⟩, which has only even photon numbers; filled bars are the state
 * after κt of loss, which leaks into odd numbers. The parity ⟨Π⟩ is the
 * even weight minus the odd weight, and P(phase flip) = (1 − ⟨Π⟩)/2.
 */

const W = 300
const H = 140
const L = 30
const B = 26
const T = 10
const NMAX = 14
const bw = (W - L - 8) / (NMAX + 1)

export default function BosonCatParity() {
  const [nbar, setNbar] = useState(4)
  const [kt, setKt] = useState(0.05)
  const { before, after, par } = useMemo(() => {
    const psi = cat(Math.sqrt(nbar), 1)
    const rho = applyLoss(densityOf(psi), kt)
    return { before: photonDistribution(psi), after: rho.map((r, i) => r[i]), par: parityOf(rho) }
  }, [nbar, kt])
  const top = Math.max(0.2, ...before.slice(0, NMAX + 1), ...after.slice(0, NMAX + 1))
  const sy = (p) => H - B - (H - B - T) * (p / top)
  const pZ = (1 - par) / 2
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>|α|²</span>
          <input type="range" min="1" max="6" step="0.5" value={nbar} onChange={(e) => setNbar(Number(e.target.value))}
            aria-label="Mean photon number |α|²" aria-valuetext={String(nbar)} />
          <b>{nbar}</b>
        </label>
        <label className="fig-dm-slider">
          <span>κt</span>
          <input type="range" min="0" max="0.3" step="0.01" value={kt} onChange={(e) => setKt(Number(e.target.value))}
            aria-label="Loss κt" aria-valuetext={kt.toFixed(2)} />
          <b>{kt.toFixed(2)}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Photon numbers of an even cat after loss kappa t ${kt.toFixed(2)}: parity ${par.toFixed(3)}.`}>
        <line x1={L} y1={H - B} x2={W - 8} y2={H - B} stroke="var(--border)" />
        {after.slice(0, NMAX + 1).map((p, k) => (
          <rect key={`a${k}`} x={L + k * bw + 2} y={sy(p)} width={bw - 4} height={H - B - sy(p)}
            fill={k % 2 ? 'var(--warning)' : 'var(--ch-accent)'} />
        ))}
        {before.slice(0, NMAX + 1).map((p, k) => (p > 0 ? (
          <rect key={`b${k}`} x={L + k * bw + 0.5} y={sy(p)} width={bw - 1} height={H - B - sy(p)}
            fill="none" stroke="var(--text-secondary)" strokeDasharray="2 2" />
        ) : null))}
        {[0, 2, 4, 6, 8, 10, 12, 14].map((k) => (
          <text key={k} x={L + k * bw + bw / 2} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k}</text>
        ))}
        <text x={L - 4} y={sy(top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{top.toFixed(2)}</text>
        <text x={(L + W) / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">photon number n (odd n in the warning hue)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Parity ⟨Π⟩ <b>{par.toFixed(3)}</b></span>
        <span>P(phase flip) <b>{pZ.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Even cat, |α|² ${nbar}, kappa t ${kt.toFixed(2)}: parity ${par.toFixed(3)}, phase flip probability ${pZ.toFixed(3)}.`} />
    </div>
  )
}
