import { useMemo, useState } from 'react'
import { exactOscillator, quarticFirst } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - the oscillator's lowest four levels before and after a small
 * quartic term λx⁴ is added.
 *
 * Left column: the levels of H0, n + ½. Right column: the exact levels of
 * H0 + λx⁴, found by diagonalising H in 80 number states. A thin line joins
 * each level to where it moves. A small tick beside each exact level marks
 * the first-order estimate.
 */

const W = 280
const H = 190
const E_MAX = 5.6
const sy = (e) => H - 22 - ((H - 34) * e) / E_MAX
const L0 = 40
const L1 = 110
const R0 = 170
const R1 = 240

export default function AmLevels() {
  const [lam, setLam] = useState(0.1)
  const exact = useMemo(() => exactOscillator(lam, 'quartic', 40).slice(0, 4), [lam])
  const first = [0, 1, 2, 3].map((n) => quarticFirst(n, lam))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>λ</span>
          <input type="range" min="0" max="0.3" step="0.01" value={lam} onChange={(e) => setLam(Number(e.target.value))}
            aria-label="Strength of the quartic term lambda" aria-valuetext={lam.toFixed(2)} />
          <b>{lam.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Oscillator levels at lambda ${lam.toFixed(2)}: exact ${exact.map((e) => e.toFixed(3)).join(', ')}.`}>
        <text x={(L0 + L1) / 2} y={12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">H0</text>
        <text x={(R0 + R1) / 2} y={12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">H0 + λx⁴</text>
        {[0, 1, 2, 3].map((n) => (
          <g key={n}>
            <line x1={L0} y1={sy(n + 0.5)} x2={L1} y2={sy(n + 0.5)} stroke="var(--text-secondary)" strokeWidth="2" />
            <text x={L0 - 6} y={sy(n + 0.5) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">n = {n}</text>
            <line x1={L1} y1={sy(n + 0.5)} x2={R0} y2={sy(exact[n])} stroke="var(--border-strong)" strokeDasharray="3 3" />
            <line x1={R0} y1={sy(exact[n])} x2={R1} y2={sy(exact[n])} stroke="var(--ch-accent)" strokeWidth="2" />
            {first[n] < E_MAX && <line x1={R1 + 3} y1={sy(first[n])} x2={R1 + 13} y2={sy(first[n])} stroke="var(--signal)" strokeWidth="2" />}
            <text x={R0 - 4} y={sy(exact[n]) - 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{exact[n].toFixed(2)}</text>
          </g>
        ))}
        <line x1={20} y1={H - 22} x2={W - 10} y2={H - 22} stroke="var(--border)" />
        <text x={W - 10} y={H - 8} fontSize="8" textAnchor="end" fill="var(--text-muted)">energy 0</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Ground, exact: <b>{exact[0].toFixed(4)}</b></span>
        <span>First order: <b>{first[0].toFixed(4)}</b></span>
        <span>n = 3, exact: <b>{exact[3].toFixed(3)}</b></span>
        <span>n = 3, first order: <b>{first[3].toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Lambda ${lam.toFixed(2)}: ground level ${exact[0].toFixed(4)} exact, ${first[0].toFixed(4)} at first order.`} />
    </div>
  )
}
