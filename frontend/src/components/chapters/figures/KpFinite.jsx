import { useState } from 'react'
import { finiteFraction, minimumBlock, secretFractionF, F_CASCADE } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - key fraction against block size.
 *
 * ℓ/n = 1 − h(Q + δ) − f h(Q) − 3 log2(1/ε)/n with δ = √(ln(1/ε)/(2n)),
 * ε = 10⁻¹⁰, f = 1.16 and as many test bits as key bits. The dashed line is
 * the asymptotic 1 − h(Q) − f h(Q). Small blocks give nothing at all.
 */

const SUP = { 2: '²', 4: '⁴', 6: '⁶', 8: '⁸' }
const W = 300
const H = 170
const PAD = 32
const LMIN = 2
const LMAX = 8
const sx = (lg) => PAD + ((W - 2 * PAD) * (lg - LMIN)) / (LMAX - LMIN)
const sy = (y) => H - PAD - ((H - 2 * PAD) * y) / 0.8

export default function KpFinite() {
  const [qPct, setQPct] = useState(3)
  const [lg, setLg] = useState(4)
  const q = qPct / 100
  const n = Math.round(10 ** lg)
  const frac = finiteFraction(n, q)
  const asym = Math.max(0, secretFractionF(q, F_CASCADE))
  const nMin = minimumBlock(q)
  const path = Array.from({ length: 121 }, (_, k) => {
    const l = LMIN + ((LMAX - LMIN) * k) / 120
    return `${k ? 'L' : 'M'}${sx(l).toFixed(1)},${sy(finiteFraction(10 ** l, q)).toFixed(1)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Error rate Q</span>
          <input type="range" min="1" max="8" step="1" value={qPct} onChange={(e) => setQPct(Number(e.target.value))}
            aria-label="Error rate Q" aria-valuetext={`${qPct}%`} />
          <b>{qPct}%</b>
        </label>
        <label className="fig-dm-slider">
          <span>Block n</span>
          <input type="range" min={LMIN} max={LMAX} step="0.5" value={lg} onChange={(e) => setLg(Number(e.target.value))}
            aria-label="Block size, log base 10" aria-valuetext={`${n} bits`} />
          <b>10<sup>{lg}</sup></b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`Secret fraction against block size at Q ${qPct}%. At ${n} bits it is ${frac.toFixed(3)}; the asymptote is ${asym.toFixed(3)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 0.4, 0.8].map((y) => (
          <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
        ))}
        {[2, 4, 6, 8].map((l) => (
          <text key={l} x={sx(l)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">10{SUP[l]}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">block size n (bits)</text>
        <line x1={PAD} y1={sy(asym)} x2={W - PAD} y2={sy(asym)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(asym) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">asymptote {asym.toFixed(3)}</text>
        {Number.isFinite(nMin) && Math.log10(nMin) <= LMAX && (
          <g>
            <line x1={sx(Math.log10(nMin))} y1={PAD} x2={sx(Math.log10(nMin))} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
            <text x={sx(Math.log10(nMin)) + 3} y={PAD + 8} fontSize="9" fill="var(--text-muted)">no key below {nMin}</text>
          </g>
        )}
        <path d={path} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(lg)} cy={sy(frac)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>n = <b>{n.toLocaleString('en-US')}</b></span>
        <span>ℓ/n = <b>{frac.toFixed(3)}</b></span>
        <span>Smallest block: <b>{Number.isFinite(nMin) ? nMin.toLocaleString('en-US') : 'none'}</b></span>
      </p>
      <SettledReadout text={`Q ${qPct} percent, block ${n} bits: secret fraction ${frac.toFixed(3)}. No key below ${nMin} bits.`} />
    </div>
  )
}
