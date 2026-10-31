import {
  PIN_DEFAULT, sensitivity, apdSensitivity, quantumLimitPhotons, photonsPerBit,
} from '../../../lib/comm/receivers.js'
import { Pow10 } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { num, whole } from './nlShared.js'

/**
 * Fig. - Photons per bit needed for BER 10⁻⁹ at 10 Gb/s and 1550 nm: the
 * PIN receiver, the APD receiver (kA = 0.7) and the quantum limit of a
 * perfect photon counter, on a log scale. Each step down is a better
 * receiver; the gap to the limit is what thermal noise costs.
 */

const W = 280
const H = 150

export default function RxLimit() {
  const rx = PIN_DEFAULT
  const rows = [
    { label: 'PIN', n: photonsPerBit(sensitivity(rx, 6), rx.bitRate, rx.lambdaNm) },
    { label: 'APD', n: photonsPerBit(apdSensitivity(rx, 6, 0.7).p, rx.bitRate, rx.lambdaNm) },
    { label: 'Quantum limit', n: quantumLimitPhotons(1e-9) },
  ]
  const x0 = 70
  const x1 = 260
  const sx = (n) => x0 + ((x1 - x0) * Math.log10(n)) / 4

  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Photons per bit for one error in a billion: PIN ${whole(rows[0].n)}, APD ${whole(rows[1].n)}, quantum limit ${num(rows[2].n, 1)}.`}>
        {rows.map((r, i) => {
          const y = 18 + i * 36
          return (
            <g key={r.label}>
              <text x={x0 - 6} y={y + 13} fontSize="8.5" textAnchor="end" fill="var(--text-primary)">{r.label}</text>
              <rect x={x0} y={y} width={sx(r.n) - x0} height={20} fill={i === 2 ? 'var(--signal)' : 'var(--ch-accent)'} fillOpacity="0.8" />
              <text x={sx(r.n) + 4} y={y + 13} fontSize="8" fill="var(--text-secondary)">{r.n < 100 ? num(r.n, 1) : whole(r.n)}</text>
            </g>
          )
        })}
        <line x1={x0} y1={128} x2={x1} y2={128} stroke="var(--border-strong)" />
        {[0, 1, 2, 3, 4].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={140} e={e} />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Average photons per bit for one error in a billion, 10 Gb/s at 1550 nm</span>
      </p>
    </div>
  )
}
