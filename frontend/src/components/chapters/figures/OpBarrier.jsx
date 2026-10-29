import { useState } from 'react'
import { barrierWave, barrierT, barrierTThick } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'
import { sci } from './opShared.js'

/**
 * Fig. - an electron of energy E meets a barrier 2 eV high and w wide.
 *
 * The curve is |ψ|², with the incident wave scaled to amplitude 1. On the
 * left, incident and reflected waves interfere into ripples. Inside the
 * barrier |ψ|² falls roughly as e^(−2κx). On the right a flat |ψ|² = T is
 * the transmitted wave.
 */

const W = 280
const H = 160
const V0 = 2

export default function OpBarrier() {
  const [w, setW] = useState(0.5)
  const [E, setE] = useState(1)
  const x1 = w + 1
  const s = scales({ W, H, x0: -1, x1, y0: 0, y1: 4 })
  const { density, T } = barrierWave(E, V0, w)
  const exact = barrierT(E, V0, w)
  const thick = E < V0 ? barrierTThick(E, V0, w) : null

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>width w (nm)</span>
          <input type="range" min="0.1" max="1.5" step="0.05" value={w} onChange={(e) => setW(Number(e.target.value))}
            aria-label="Barrier width w in nanometres" aria-valuetext={`${w.toFixed(2)} nanometres`} />
          <b>{w.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>energy E (eV)</span>
          <input type="range" min="0.1" max="4" step="0.1" value={E} onChange={(e) => setE(Number(e.target.value))}
            aria-label="Electron energy E in electronvolts" aria-valuetext={`${E.toFixed(1)} electronvolts`} />
          <b>{E.toFixed(1)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Barrier 2 electronvolts high and ${w.toFixed(2)} nanometres wide, electron energy ${E.toFixed(1)}. Transmission ${sci(exact)}.`}>
        <rect x={s.sx(0)} y={s.top} width={s.sx(w) - s.sx(0)} height={s.bottom - s.top} fill="var(--border-strong)" opacity="0.25" />
        <Axes s={s} xTicks={[-1, 0, Number(w.toFixed(2))]} yTicks={[0, 2, 4]} xLabel="x (nm)" yLabel="|ψ|²" />
        <path d={path(density, -1, x1, s.sx, s.sy, 300, 0, 4)} fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>T exact: <b>{sci(exact)}</b></span>
        <span>T thick-barrier: <b>{thick == null ? '·' : sci(thick)}</b></span>
        <span>R: <b>{(1 - T).toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Width ${w.toFixed(2)} nanometres, energy ${E.toFixed(1)}: transmission ${sci(exact)}.`} />
    </div>
  )
}
