import { useState } from 'react'
import { monoOmega, displacement } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import PhChainView from './PhChainView.jsx'
import { num, curve } from './phShared.js'

/**
 * Fig. - the monatomic chain and its dispersion relation.
 *
 * Top: ω(k) = 2√(C/M)|sin(ka/2)| across the first zone, with the chosen k
 * marked. Bottom: twelve atoms displaced by cos(kna − ωt), drawn along the
 * chain. C = M = a = 1, so ω is in units of √(C/M). The time slider steps the
 * phase ωt by hand rather than animating.
 */

const W = 300
const H = 140

export default function PhChain() {
  const [kk, setKk] = useState(0.5)
  const [phase, setPhase] = useState(0)
  const k = kk * Math.PI
  const w = monoOmega(k)
  const s = scales({ W, H, x0: -1, x1: 1, y0: 0, y1: 2.2 })
  const t = w > 0 ? ((phase * Math.PI) / 180) / w : 0
  const atoms = Array.from({ length: 12 }, (_, n) => ({ x: n, kind: 1, d: displacement(n, k, { omega: w, t }) }))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="k" value={kk} min={-1} max={1} step={0.05} onChange={setKk} aria="Wavevector k in units of pi over a" show={(v) => `${num(v, 2)}π/a`} />
        <OsSlider label="Phase ωt" value={phase} min={0} max={345} step={15} onChange={setPhase} aria="Phase omega t in degrees" show={(v) => `${v}°`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Dispersion of the monatomic chain. At k = ${num(kk, 2)} pi over a the frequency is ${num(w)} in units of the square root of C over M.`}>
        <Axes s={s} xTicks={[-1, 0, 1]} yTicks={[0, 1, 2]} xLabel="k (π/a)" yLabel="ω (√(C/M))" fmtX={(v) => num(v, 0)} fmtY={(v) => num(v, 0)} />
        <path d={curve((x) => monoOmega(x * Math.PI), -1, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.left} y1={s.sy(2)} x2={s.right} y2={s.sy(2)} stroke="var(--border)" strokeDasharray="3 3" />
        <circle cx={s.sx(kk)} cy={s.sy(w)} r="4" fill="var(--signal)" />
      </svg>
      <PhChainView atoms={atoms} label={`Twelve atoms of the chain at phase ${phase} degrees for k = ${num(kk, 2)} pi over a.`} />
      <p className="fig-dm-readout">
        <span>ω = <b>{num(w)}</b></span>
        <span>Wavelength = <b>{kk === 0 ? 'infinite' : `${num(2 / Math.abs(kk), 2)}a`}</b></span>
      </p>
    </div>
  )
}
