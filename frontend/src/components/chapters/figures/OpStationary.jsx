import { useState } from 'react'
import { wellEnergy, wellPsi, H_EV_FS, HBAR_EV_FS } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - a stationary state Ψ(x, t) = ψn(x) e^(−iEn t/ħ) in a 1 nm box.
 *
 * The real part (solid) and imaginary part (dashed) of Ψ swing as t moves,
 * but |Ψ|² (cyan) does not change: that is why the state is called
 * stationary. One full turn of the phase takes h/En.
 */

const W = 280
const H = 160
const L = 1
const s = scales({ W, H, x0: 0, x1: L, y0: -1.6, y1: 2.2 })

export default function OpStationary() {
  const [n, setN] = useState(1)
  const [t, setT] = useState(0)
  const E = wellEnergy(n, L)
  const turn = H_EV_FS / E
  const ph = (E * t) / HBAR_EV_FS
  const re = (x) => wellPsi(n, x, L) * Math.cos(ph)
  const im = (x) => -wellPsi(n, x, L) * Math.sin(ph)
  const dens = (x) => wellPsi(n, x, L) ** 2

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>state n</span>
          <input type="range" min="1" max="3" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="State number n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
        <label className="fig-dm-slider">
          <span>time t (fs)</span>
          <input type="range" min="0" max="11" step="0.5" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Time t in femtoseconds" aria-valuetext={`${t} femtoseconds`} />
          <b>{t.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`State ${n} of a 1 nanometre box at ${t} femtoseconds. The real and imaginary parts change with time; the probability density does not.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[-1, 0, 1, 2]} xLabel="x (nm)" y0Line={0} />
        <path d={path(dens, 0, L, s.sx, s.sy, 160)} fill="none" stroke="var(--signal)" strokeWidth="2.5" />
        <path d={path(re, 0, L, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path(im, 0, L, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray="4 3" />
        <text x={s.right - 2} y={s.top + 8} fontSize="8" textAnchor="end" fill="var(--text-secondary)">|Ψ|² cyan, Re Ψ solid, Im Ψ dashed</text>
      </svg>

      <p className="fig-dm-readout">
        <span>E{n}: <b>{E.toFixed(3)} eV</b></span>
        <span>One turn of phase: <b>{turn.toFixed(2)} fs</b></span>
      </p>
      <SettledReadout text={`State ${n}, energy ${E.toFixed(3)} electronvolts, time ${t.toFixed(1)} femtoseconds. The density is unchanged.`} />
    </div>
  )
}
