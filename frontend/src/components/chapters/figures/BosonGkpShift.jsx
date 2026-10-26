import { useState } from 'react'
import { gkpDecode, gkpLogicalError, effectiveSigma, deltaFromDb, SQRT_PI } from '../../../lib/quantum/bosonic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. 7: correcting a shift. Top: the x axis in units of √π. A shift u is
 * measured modulo √π and undone by rounding to the nearest multiple; shaded
 * bands are where that rounding lands on an even multiple, so the logical
 * state survives. Bottom: the logical error probability in either quadrature
 * against the noise width σ, with finite squeezing added as extra width.
 */

const W = 300
const NL_H = 56
const sxu = (u) => 20 + ((u + 2.5 * SQRT_PI) / (5 * SQRT_PI)) * (W - 40)
const PH = 130
const PL = 36
const PB = 26
const PT = 8
const SMAX = 0.7
const sxs = (s) => PL + (W - PL - 10) * (s / SMAX)
const sys = (p) => {
  const l = Math.max(-6, Math.log10(Math.max(p, 1e-12)))
  return PT + (PH - PB - PT) * (-l / 6)
}
const SS = Array.from({ length: 36 }, (_, i) => (i * SMAX) / 35)

export default function BosonGkpShift() {
  const [u, setU] = useState(0.6)
  const [sigma, setSigma] = useState(0.3)
  const [db, setDb] = useState(null)
  const dec = gkpDecode(u)
  const delta = db === null ? 0 : deltaFromDb(db)
  const sEff = effectiveSigma(sigma, delta)
  const pL = gkpLogicalError(sEff)
  const curve = SS.map((s, i) => `${i ? 'L' : 'M'} ${sxs(s).toFixed(1)} ${sys(gkpLogicalError(effectiveSigma(s, delta))).toFixed(1)}`).join(' ')
  const bands = [-2, 0, 2].map((k) => (
    <rect key={k} x={sxu((k - 0.5) * SQRT_PI)} y={14} width={sxu(0.5 * SQRT_PI) - sxu(-0.5 * SQRT_PI)} height={22}
      fill="var(--ch-accent)" fillOpacity="0.18" />
  ))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>shift u</span>
          <input type="range" min="-4" max="4" step="0.05" value={u} onChange={(e) => setU(Number(e.target.value))}
            aria-label="Shift u" aria-valuetext={u.toFixed(2)} />
          <b>{u.toFixed(2)}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${NL_H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Shift ${u.toFixed(2)} rounds to ${dec.m} times root pi: ${dec.flip ? 'logical flip' : 'corrected'}.`}>
        {bands}
        <line x1={sxu(-2.5 * SQRT_PI)} y1={36} x2={sxu(2.5 * SQRT_PI)} y2={36} stroke="var(--border-strong)" />
        {[-2, -1, 0, 1, 2].map((k) => (
          <g key={k}>
            <line x1={sxu(k * SQRT_PI)} y1={32} x2={sxu(k * SQRT_PI)} y2={40} stroke="var(--text-muted)" />
            <text x={sxu(k * SQRT_PI)} y={50} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k === 0 ? '0' : `${k < 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}√π`}</text>
          </g>
        ))}
        <line x1={sxu(0)} y1={24} x2={sxu(u)} y2={24} stroke="var(--text-secondary)" markerEnd="none" />
        <circle cx={sxu(u)} cy={24} r="4" fill={dec.flip ? 'var(--warning)' : 'var(--ch-accent)'} />
      </svg>
      <p className="fig-dm-readout">
        <span>nearest multiple m = <b>{dec.m}</b></span>
        <span>residual <b>{dec.residual.toFixed(2)}</b></span>
        <span><b>{dec.flip ? 'logical flip' : 'corrected'}</b></span>
      </p>

      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>noise σ</span>
          <input type="range" min="0" max="0.7" step="0.05" value={sigma} onChange={(e) => setSigma(Number(e.target.value))}
            aria-label="Noise width σ" aria-valuetext={sigma.toFixed(2)} />
          <b>{sigma.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Squeezing">
          {[[null, 'ideal grid'], [10, '10 dB'], [6, '6 dB']].map(([v, lbl]) => (
            <button key={lbl} type="button" className={`fig-dm-chip${db === v ? ' is-on' : ''}`} aria-pressed={db === v} onClick={() => setDb(v)}>{lbl}</button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${PH}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Logical error ${pL.toExponential(2)} at noise width ${sigma.toFixed(2)}.`}>
        <line x1={PL} y1={PH - PB} x2={W - 10} y2={PH - PB} stroke="var(--border)" />
        <line x1={PL} y1={PT} x2={PL} y2={PH - PB} stroke="var(--border)" />
        {[0, -2, -4, -6].map((e) => (
          <text key={e} x={PL - 4} y={sys(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{e === 0 ? '1' : `1e−${-e}`}</text>
        ))}
        {[0, 0.2, 0.4, 0.6].map((v) => (
          <text key={v} x={sxs(v)} y={PH - PB + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <path d={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sxs(sigma)} cy={sys(pL)} r="4" fill="var(--ch-accent)" />
        <text x={(PL + W) / 2} y={PH - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">noise width σ (logical error, log scale)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>σ<sub>eff</sub> = <b>{sEff.toFixed(3)}</b></span>
        <span>P(logical error) <b>{pL < 1e-3 ? pL.toExponential(2).replace('-', '−') : pL.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Shift ${u.toFixed(2)}: ${dec.flip ? 'logical flip' : 'corrected'}. Noise ${sigma.toFixed(2)}: logical error ${pL.toExponential(2)}.`} />
    </div>
  )
}
