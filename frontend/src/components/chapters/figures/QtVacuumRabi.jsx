import { useState } from 'react'
import { jcExcitedTruncated } from '../../../lib/programming/qutipChecks.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - Jaynes-Cummings on resonance, with and without enough levels.
 *
 * The qubit starts excited with n photons in the cavity, and g = 2π × 0.25.
 * P(excited) = cos²(g√(n + 1) t) when the cut N leaves room for one more
 * photon (N ≥ n + 2). With N = n + 1 the state the qubit would decay into,
 * |n + 1, g⟩, is not in the space, and the curve is frozen at 1: the program
 * runs without an error and is simply wrong.
 */

const W = 280
const H = 160
const G = 2 * Math.PI * 0.25
const s = scales({ W, H, x0: 0, x1: 4, y0: 0, y1: 1 })

export default function QtVacuumRabi() {
  const [n, setN] = useState(0)
  const [enough, setEnough] = useState(true)
  const N = enough ? n + 3 : n + 1
  const at = jcExcitedTruncated(0.5, G, n, N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Photons at the start">
        {[0, 1, 2].map((k) => (
          <button key={k} type="button" aria-pressed={n === k} className={`fig-dm-chip${n === k ? ' is-on' : ''}`} onClick={() => setN(k)}>
            n = {k}
          </button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Cavity cut">
        <button type="button" aria-pressed={enough} className={`fig-dm-chip${enough ? ' is-on' : ''}`} onClick={() => setEnough(true)}>N = n + 3</button>
        <button type="button" aria-pressed={!enough} className={`fig-dm-chip${!enough ? ' is-on' : ''}`} onClick={() => setEnough(false)}>N = n + 1</button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Starting with ${n} photons and a cut at ${N} levels, the excited probability at t 0.5 is ${at.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4]} yTicks={[0, 0.5, 1]} xLabel="t" yLabel="P(e)" />
        <path d={path((t) => jcExcitedTruncated(t, G, n, N), 0, 4, s.sx, s.sy, 240)} fill="none" stroke={enough ? 'var(--ch-accent)' : 'var(--danger)'} strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Cut N: <b>{N}</b></span>
        <span>P(e) at t = 0.5: <b>{at.toFixed(3)}</b></span>
        <span>Period: <b>{(Math.PI / (G * Math.sqrt(n + 1))).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${n} photons, cut ${N}: P(e) at t 0.5 is ${at.toFixed(3)}.`} />
    </div>
  )
}
