import { useState } from 'react'
import { fractionLeft, fromDbm } from '../../../lib/comm/links.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import { Pow10 } from './snShared.jsx'
import { num, sci, dbm } from './olShared.js'

/**
 * Fig. - decibels: losses add, powers multiply.
 *
 * 1 mW (0 dBm) goes into a loss of L dB. The bar is the power that comes out
 * on a logarithmic scale from 1 mW down to 10⁻⁴ mW, so each 10 dB is one
 * equal step. The readout gives the power in dBm and mW and the fraction
 * left, 10^(−L/10).
 */

const W = 300
const H = 80
const L = 20
const R = 280
const sx = (mW) => L + ((R - L) * -Math.log10(mW)) / 4

export default function OlDecibel() {
  const [loss, setLoss] = useState(16)
  const out = fromDbm(-loss)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Loss" value={loss} min={0} max={40} step={1} onChange={setLoss} aria="Loss in decibels" show={(v) => `${v} dB`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`1 milliwatt through ${loss} decibels of loss leaves ${sci(out, 2)} milliwatts, ${dbm(-loss, 0)}.`}>
        <rect x={L} y={18} width={Math.max(0, Math.min(R, sx(Math.max(out, 1e-4))) - L)} height="16" fill="var(--ch-accent)" opacity="0.85" />
        <line x1={L} y1={40} x2={R} y2={40} stroke="var(--border-strong)" />
        {[0, -1, -2, -3, -4].map((e) => (
          <g key={e}>
            <line x1={sx(10 ** e)} y1={37} x2={sx(10 ** e)} y2={43} stroke="var(--border-strong)" />
            <Pow10 x={sx(10 ** e)} y={54} e={String(e).replace('-', '−')} />
            <text x={sx(10 ** e)} y={66} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{num(10 * e, 0)} dBm</text>
          </g>
        ))}
        <text x={R} y={77} fontSize="8" textAnchor="end" fill="var(--text-secondary)">power out (mW), longer bar is weaker</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Out: <b>{dbm(-loss, 0)}</b></span>
        <span>In mW: <b>{sci(out, 2)} mW</b></span>
        <span>Fraction left: <b>{sci(fractionLeft(loss), 2)}</b></span>
      </p>
    </div>
  )
}
