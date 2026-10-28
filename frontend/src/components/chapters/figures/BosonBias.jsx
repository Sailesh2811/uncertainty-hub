import { useMemo, useState } from 'react'
import { bitFlipScale, catPhaseFlip } from '../../../lib/quantum/bosonic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. 5: the cat qubit's two error scales against |α|², on a log axis.
 * The bit-flip scale ⟨α|−α⟩ = e^{−2|α|²} falls as a straight line; the
 * phase-flip probability after κt of loss, computed by the loss channel,
 * rises roughly in proportion to |α|². The gap between them is the bias.
 */

const W = 300
const H = 160
const L = 36
const R = 10
const T = 10
const B = 28
const XMAX = 10
const LMIN = -8
const sx = (n) => L + (W - L - R) * (n / XMAX)
const sy = (p) => {
  const l = Math.max(LMIN, Math.log10(Math.max(p, 1e-12)))
  return T + (H - B - T) * (-l / -LMIN)
}
const NS = Array.from({ length: 20 }, (_, i) => 0.5 * (i + 1))

export default function BosonBias() {
  const [kt, setKt] = useState(0.01)
  const [nbar, setNbar] = useState(4)
  const pz = useMemo(() => NS.map((n) => catPhaseFlip(n, kt)), [kt])
  const here = useMemo(() => catPhaseFlip(nbar, kt), [nbar, kt])
  const bx = bitFlipScale(nbar)
  const curve = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'} ${sx(NS[i]).toFixed(1)} ${sy(v).toFixed(1)}`).join(' ')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Loss per cycle κt">
          {[0.001, 0.01, 0.05].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${kt === v ? ' is-on' : ''}`} aria-pressed={kt === v} onClick={() => setKt(v)}>κt = {v}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>|α|²</span>
          <input type="range" min="0.5" max="10" step="0.5" value={nbar} onChange={(e) => setNbar(Number(e.target.value))}
            aria-label="Mean photon number |α|²" aria-valuetext={String(nbar)} />
          <b>{nbar}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`At |α|² ${nbar} and kappa t ${kt}: bit flip scale ${bx.toExponential(2)}, phase flip probability ${here.toFixed(4)}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border)" />
        {[0, -2, -4, -6, -8].map((e) => (
          <text key={e} x={L - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{e === 0 ? '1' : `1e−${-e}`}</text>
        ))}
        {[0, 2, 4, 6, 8, 10].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <path d={curve(NS.map(bitFlipScale))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={curve(pz)} fill="none" stroke="var(--warning)" strokeWidth="2" />
        <line x1={sx(nbar)} y1={T} x2={sx(nbar)} y2={H - B} stroke="var(--border-strong)" />
        <circle cx={sx(nbar)} cy={sy(bx)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={sx(nbar)} cy={sy(here)} r="3.5" fill="var(--warning)" />
        <text x={sx(5)} y={sy(bitFlipScale(5)) - 6} fontSize="8" fill="var(--ch-accent-text)">bit flips, e<tspan dy="-3" fontSize="6">−2|α|²</tspan></text>
        <text x={W - R} y={sy(pz[pz.length - 1]) + 12} fontSize="8" textAnchor="end" fill="var(--text-secondary)">phase flips</text>
        <text x={(L + W) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">mean photon number |α|²</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Bit-flip scale <b>{bx.toExponential(2).replace('-', '−')}</b></span>
        <span>P(phase flip) <b>{here.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`|α|² ${nbar}, kappa t ${kt}: bit flip scale ${bx.toExponential(2)}, phase flip ${here.toFixed(4)}.`} />
    </div>
  )
}
