import { useState } from 'react'
import { fockFidelity, coherentFidelity } from '../../../lib/quantum/bosonic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. 2: how well a stored state survives photon loss. Fidelity against κt
 * for a Fock state |n⟩ (e^{−nκt}) and a coherent state with the same mean
 * photon number (e^{−n(1 − e^{−κt/2})²}). The closed forms are the exact
 * pure-loss channel, which bosonic.test.js checks against the Kraus sum.
 */

const W = 300
const H = 150
const L = 34
const R = 10
const T = 10
const B = 28
const KMAX = 0.5
const sx = (k) => L + (W - L - R) * (k / KMAX)
const sy = (f) => H - B - (H - B - T) * f
const KS = Array.from({ length: 51 }, (_, i) => (i * KMAX) / 50)

export default function BosonLoss() {
  const [n, setN] = useState(4)
  const [kt, setKt] = useState(0.1)
  const path = (fn) => KS.map((k, i) => `${i ? 'L' : 'M'} ${sx(k).toFixed(1)} ${sy(fn(k)).toFixed(1)}`).join(' ')
  const fF = fockFidelity(n, kt)
  const fC = coherentFidelity(n, kt)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>photons n</span>
          <input type="range" min="1" max="8" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Photon number n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
        <label className="fig-dm-slider">
          <span>κt</span>
          <input type="range" min="0" max="0.5" step="0.01" value={kt} onChange={(e) => setKt(Number(e.target.value))}
            aria-label="Loss κt" aria-valuetext={kt.toFixed(2)} />
          <b>{kt.toFixed(2)}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Fidelity at kappa t ${kt.toFixed(2)}: Fock state ${fF.toFixed(3)}, coherent state ${fC.toFixed(3)}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={L - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[0, 0.25, 0.5].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <path d={path((k) => coherentFidelity(n, k))} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={path((k) => fockFidelity(n, k))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(kt)} y1={T} x2={sx(kt)} y2={H - B} stroke="var(--border-strong)" />
        <circle cx={sx(kt)} cy={sy(fF)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={sx(kt)} cy={sy(fC)} r="3.5" fill="var(--text-secondary)" />
        <text x={W - R} y={sy(fockFidelity(n, KMAX)) - 5} fontSize="8" textAnchor="end" fill="var(--ch-accent-text)">Fock |n⟩</text>
        <text x={W - R} y={sy(coherentFidelity(n, KMAX)) + 11} fontSize="8" textAnchor="end" fill="var(--text-secondary)">coherent, mean n</text>
        <text x={(L + W) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">κt (fidelity on the left)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>η = e<sup>−κt</sup> = <b>{Math.exp(-kt).toFixed(3)}</b></span>
        <span>Fock |{n}⟩ <b>{fF.toFixed(3)}</b></span>
        <span>Coherent <b>{fC.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`kappa t ${kt.toFixed(2)}, ${n} photons: Fock fidelity ${fF.toFixed(3)}, coherent fidelity ${fC.toFixed(3)}.`} />
    </div>
  )
}
