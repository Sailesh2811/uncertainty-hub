import { useState } from 'react'
import { SENSOR_RANGES, NV_SINGLE_CONTRAST, ramseySensitivity, ensembleSensitivity, fmtSens } from '../../../lib/quantum/fieldSensors.js'
import { logScale, decades, tenTo } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - where an NV ensemble sits among magnetometers.
 *
 * Bars are order-of-magnitude ranges of sensitivity for four kinds of
 * magnetometer (SENSOR_RANGES, labelled as such). The dot is a natural
 * diamond read by Ramsey at its best wait, 312 nT/√Hz for one NV, divided
 * by √n for n NVs. To first order only: real ensembles lose contrast.
 */

const W = 320
const ROW = 30
const L = 112
const R = 12
const TOP = 10
const H = TOP + ROW * SENSOR_RANGES.length + 34
const SPAN = [1e-16, 1e-5]
const sx = logScale(SPAN[0], SPAN[1], W - R, L) // better (smaller) to the right

const ONE = ramseySensitivity(NV_SINGLE_CONTRAST, 1e-6, 2e-6)

export default function FieldRivals() {
  const [logN, setLogN] = useState(0)
  const n = 10 ** logN
  const eta = ensembleSensitivity(ONE, n)
  const inside = SENSOR_RANGES.filter((r) => eta >= r.lo * 0.999 && eta <= r.hi * 1.001).map((r) => r.label)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>NVs n</span>
          <input type="range" min="0" max="12" step="1" value={logN} onChange={(e) => setLogN(Number(e.target.value))}
            aria-label="Number of NV centres, power of ten" aria-valuetext={`10 to the ${logN}`} />
          <b>{tenTo(logN)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Sensitivity ranges of four magnetometers on a log scale, better to the right. ${n === 1 ? 'One NV' : `10 to the ${logN} NVs`} at ${fmtSens(eta)}.`}>
        {decades(...SPAN).filter((e) => e % 2 === 0).map((e) => (
          <g key={e}>
            <line x1={sx(10 ** e)} y1={TOP} x2={sx(10 ** e)} y2={H - 30} stroke="var(--border)" strokeDasharray="2 3" />
            <text x={sx(10 ** e)} y={H - 18} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{tenTo(e)}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">η (T/√Hz), better to the right</text>
        {SENSOR_RANGES.map((r, i) => {
          const y = TOP + ROW * i + ROW / 2
          return (
            <g key={r.id}>
              <text x={L - 6} y={y + 3} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{r.label}</text>
              <rect x={sx(r.hi)} y={y - 7} width={sx(r.lo) - sx(r.hi)} height="14" rx="3"
                fill={r.id.startsWith('nv') ? 'var(--ch-accent)' : 'var(--border-strong)'} opacity="0.55" />
            </g>
          )
        })}
        <line x1={sx(eta)} y1={TOP} x2={sx(eta)} y2={H - 30} stroke="var(--signal)" strokeWidth="1.5" />
        <circle cx={sx(eta)} cy={TOP + 4} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Your diamond: <b>{fmtSens(eta)}</b></span>
        <span>Gain over one NV: <b>{Math.sqrt(n).toLocaleString('en-US', { maximumFractionDigits: 0 })}×</b></span>
        <span>Falls in: <b>{inside.length ? inside.join(', ') : 'no listed range'}</b></span>
      </p>
      <SettledReadout text={`${n === 1 ? 'One NV' : `10 to the ${logN} NVs`}: ${fmtSens(eta)}, a gain of ${Math.sqrt(n).toFixed(0)}.`} />
    </div>
  )
}
