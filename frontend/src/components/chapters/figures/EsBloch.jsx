import { useState } from 'react'
import { NFE_DEFAULT, blochState, blochRatio, nfeAtK } from '../../../lib/solid/electrons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - A Bloch state.
 *
 * The lowest two bands of the cosine crystal V(x) = 2U cos(2πx/a) with
 * U = 0.3 eV and a = 0.5 nm, solved on plane waves. The real part of ψ
 * oscillates with the wavevector k, but |ψ|² repeats every cell. The ratio
 * ψ(x + a)/ψ(x) is the phase e^(ika), the same at every x.
 */

const KS = [0, 0.25, 0.5, 1]
const BANDS = [{ value: 0, label: 'Band 1' }, { value: 1, label: 'Band 2' }]
const W = 300
const H = 170

const line = (pts, s) => pts.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p[0]).toFixed(1)} ${s.sy(p[1]).toFixed(1)}`).join('')

export default function EsBloch() {
  const [frac, setFrac] = useState(0.25)
  const [band, setBand] = useState(0)
  const P = NFE_DEFAULT
  const k = (frac * Math.PI) / P.a
  const { re, prob } = blochState(k, P, { band, cells: 4, samples: 320 })
  const pmax = Math.max(...prob.map((p) => p[1]))
  const scaleTo = (pts, top) => pts.map(([x, y]) => [x, (y / pmax) * top])
  const reN = re.map(([x, y]) => [x, y / Math.sqrt(pmax)])
  const ratio = blochRatio(k, P, 0.13, { band })
  const raw = (Math.atan2(ratio[1], ratio[0]) * 180) / Math.PI
  // e^(iπ) can come back as −180°; the same phase reads better as 180°.
  const phase = raw <= -179.95 ? 180 : raw
  const E = nfeAtK(k, P).values[band]
  const s = scales({ W, H, padL: 22, padR: 8, padT: 8, padB: 26, x0: 0, x1: 4 * P.a, y0: -1.15, y1: 1.15 })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Wavevector" options={KS.map((f) => ({ value: f, label: f === 0 ? 'k = 0' : f === 1 ? 'k = π/a' : `k = ${f}π/a` }))} value={frac} onChange={setFrac} />
        <Chips label="Band" options={BANDS} value={band} onChange={setBand} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Bloch state in band ${band + 1} at k = ${frac} pi over a: the probability repeats every cell and the phase advances by ${num(phase, 0)} degrees per cell.`}>
        <Axes s={s} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[]} xLabel="x (nm)" y0Line={0} />
        {[1, 2, 3].map((c) => <line key={c} x1={s.sx(c * P.a)} y1={s.top} x2={s.sx(c * P.a)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />)}
        <path d={line(scaleTo(prob, 1), s)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" />
        <path d={line(reN, s)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
      </svg>
      <p className="fig-dm-readout">
        <span>Phase of ψ(x + a)/ψ(x): <b>{num(Math.abs(phase) < 0.05 ? 0 : phase, 1)}°</b> (ka = {num(frac * 180, 1)}°)</span>
        <span>Size of the ratio: <b>{num(Math.hypot(ratio[0], ratio[1]), 3)}</b></span>
        <span>Energy: <b>{num(E, 3)}</b> eV</span>
      </p>
    </div>
  )
}
