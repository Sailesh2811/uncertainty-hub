import { useState } from 'react'
import { solveGrid, wellEnergy, wellPsi } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - the ground state of a 1 nm box, solved on a grid of N points.
 *
 * The dots are the grid solution: the lowest eigenvector of the N × N
 * matrix. The line is the exact √2 sin(πx). The readout gives the grid
 * energy against the exact 0.376 eV; the error falls about four times each
 * time the spacing halves.
 */

const W = 280
const H = 150
const L = 1
const NS = [10, 20, 50, 100]
const s = scales({ W, H, x0: 0, x1: L, y0: 0, y1: 1.6 })

export default function OpGrid() {
  const [N, setN] = useState(10)
  const [state] = solveGrid(() => 0, 0, L, N, 1)
  const exact = wellEnergy(1, L)
  const rel = state.E / exact - 1

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls" role="group" aria-label="Grid points">
        {NS.map((k) => (
          <button key={k} type="button" className={`fig-dm-chip${N === k ? ' is-on' : ''}`} aria-pressed={N === k} onClick={() => setN(k)}>N = {k}</button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Ground state on ${N} grid points: energy ${state.E.toFixed(4)} electronvolts against the exact ${exact.toFixed(4)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 1]} xLabel="x (nm)" yLabel="ψ1" />
        <path d={path((x) => wellPsi(1, x, L), 0, L, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {state.xs.map((x, i) => (
          <circle key={x} cx={s.sx(x)} cy={s.sy(state.psi[i])} r={N > 50 ? 1.6 : 2.8} fill="var(--signal)" />
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Grid E1: <b>{state.E.toFixed(4)} eV</b></span>
        <span>Exact: <b>{exact.toFixed(4)} eV</b></span>
        <span>Error: <b>{(100 * rel).toFixed(3).replace('-', '−')}%</b></span>
      </p>
      <SettledReadout text={`${N} grid points: ground energy ${state.E.toFixed(4)} electronvolts, error ${(100 * rel).toFixed(3)} percent.`} />
    </div>
  )
}
