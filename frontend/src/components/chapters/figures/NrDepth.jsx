import { LAB_DEVICE, maxDepth } from '../../../lib/ft/roadmap.js'
import { svgStyle, logScale } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'

/**
 * Fig. - How deep a circuit can go before its signal is gone.
 *
 * The largest brickwork depth that keeps F at or above 0.01 against the
 * two-qubit error, for widths 20, 50 and 100, with one-qubit error 0.05% and
 * readout error 1% fixed. Log axes on both sides. Over most of the range
 * the depth grows as one over the two-qubit error; at the left the
 * one-qubit gates and the readout take over and the curves flatten.
 */

const WIDTHS = [20, 50, 100]
const W = 280
const H = 190

export default function NrDepth() {
  const left = 30
  const right = W - 40
  const top = 8
  const bottom = H - 26
  const sx = logScale(1e-4, 1e-2, left, right)
  const sy = logScale(1, 1e4, bottom, top)
  const curve = (w) => {
    let p = ''
    let started = false
    for (let i = 0; i <= 80; i += 1) {
      const e2 = 10 ** (-4 + (2 * i) / 80)
      const d = maxDepth(w, { ...LAB_DEVICE, e2 }, 0.01)
      if (d < 1) continue
      p += `${started ? 'L' : 'M'}${sx(e2).toFixed(1)} ${sy(Math.min(1e4, d)).toFixed(1)}`
      started = true
    }
    return p
  }
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Largest depth keeping fidelity above 0.01 at two-qubit error 0.5 percent: ${WIDTHS.map((w) => `width ${w}, ${maxDepth(w, LAB_DEVICE, 0.01)} layers`).join('; ')}.`}>
        <CsLogAxes sx={sx} sy={sy} x0={1e-4} x1={1e-2} y0={1} y1={1e4} left={left} right={right} top={top} bottom={bottom}
          xLabel="two-qubit error" yLabel="largest depth with F ≥ 0.01" />
        <line x1={sx(LAB_DEVICE.e2)} y1={top} x2={sx(LAB_DEVICE.e2)} y2={bottom} stroke="var(--border)" strokeDasharray="2 3" />
        {WIDTHS.map((w) => {
          const d = maxDepth(w, { ...LAB_DEVICE, e2: 1e-2 }, 0.01)
          return (
            <g key={w}>
              <path d={curve(w)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
              <text x={right + 3} y={sy(Math.max(1, d)) + 3} fontSize="8" fill="var(--text-secondary)">n = {w}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        {WIDTHS.map((w) => <span key={w}>n = {w} at 0.5%: <b>{maxDepth(w, LAB_DEVICE, 0.01)}</b></span>)}
      </p>
    </div>
  )
}
