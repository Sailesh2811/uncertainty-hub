import { useState } from 'react'
import { infoProduct, infoGhz, infoBound, PRODUCT_PEAK, BOUND_PEAK } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - information per unit time under dephasing.
 *
 * A frequency ω is measured for a fixed total time T, in runs of probe time
 * t, with every qubit dephasing at rate γ (γ = 1 here, so t is in units of
 * 1/γ). The vertical axis is the quantum Fisher information about ω per
 * qubit per unit of T. Product state: t e^{−2γt}, peak 1/(2e) at t = 1/(2γ).
 * GHZ of N qubits: N t e^{−2Nγt}, the same peak, reached N times sooner. The
 * dashed curve is the bound for any state, t/(e^{2γt} − 1), quoted from
 * Escher et al. 2011 and Demkowicz-Dobrzański et al. 2012, not derived here;
 * its ceiling is 1/2, e times the product peak.
 */

const W = 300
const H = 170
const PAD = 32
const TMAX = 2
const sx = (t) => PAD + (W - 2 * PAD) * (t / TMAX)
const sy = (v) => H - PAD - (H - 2 * PAD) * (v / 0.55)
const ts = Array.from({ length: 201 }, (_, i) => (TMAX * i) / 200)
const path = (f) => ts.map((t) => `${sx(t).toFixed(1)},${sy(f(t)).toFixed(1)}`).join(' ')

export default function LimDephasing() {
  const [N, setN] = useState(4)
  const ghzBest = 1 / (2 * N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>GHZ size N</span>
          <input type="range" min="1" max="20" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="GHZ size N" aria-valuetext={`${N} qubits`} />
          <b>{N}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Information per qubit per unit time against probe time. Product and GHZ of ${N} both peak at ${PRODUCT_PEAK().toFixed(3)}; the bound for any state reaches ${BOUND_PEAK().toFixed(2)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 0.5, 1, 1.5, 2].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        {[0, 0.184, 0.5].map((v) => (
          <text key={v} x={PAD - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        <polyline points={path((t) => infoBound(t))} fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="5 3" />
        <polyline points={path((t) => infoProduct(t))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <polyline points={path((t) => infoGhz(t, N))} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <circle cx={sx(0.5)} cy={sy(PRODUCT_PEAK())} r="3.5" fill="var(--ch-accent)" />
        <circle cx={sx(ghzBest)} cy={sy(PRODUCT_PEAK())} r="3.5" fill="var(--signal)" />
        <text x={sx(1.2)} y={sy(infoBound(1.2)) - 6} fontSize="9" fill="var(--text-muted)">bound, any state</text>
        <text x={sx(0.9)} y={sy(infoProduct(0.9)) + 14} fontSize="9" fill="var(--ch-accent)">product</text>
        <text x={sx(ghzBest) + 6} y={sy(PRODUCT_PEAK()) - 6} fontSize="9" fill="var(--signal)">GHZ</text>
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">probe time γt</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Product peak: <b>{PRODUCT_PEAK().toFixed(3)}</b> at γt = 0.5</span>
        <span>GHZ peak: <b>{infoGhz(ghzBest, N).toFixed(3)}</b> at γt = {ghzBest.toFixed(3)}</span>
        <span>Bound: <b>{BOUND_PEAK().toFixed(3)}</b> as t → 0</span>
      </p>
      <SettledReadout text={`GHZ of ${N} qubits peaks at ${infoGhz(ghzBest, N).toFixed(3)} at probe time ${ghzBest.toFixed(3)}, the same as the product state's ${PRODUCT_PEAK().toFixed(3)}.`} />
    </div>
  )
}
