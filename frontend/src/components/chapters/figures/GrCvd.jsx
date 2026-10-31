import { useState } from 'react'
import { CVD, cvdRate, cvdReactionRate, cvdRegime, cvdSensitivity } from '../../../lib/materials/growth.js'
import { svgStyle, logScale, lin } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'
import { sig3 } from './grShared.js'

/**
 * Fig. - The two regimes of CVD.
 *
 * An Arrhenius plot: the deposition rate on a log axis against 1000/T, so
 * hot is on the left. At low temperature the surface reaction is the slow
 * step and the rate falls on a straight line of slope −Ea/k (dashed). At high
 * temperature gas cannot bring precursor fast enough and the rate flattens at
 * the transport limit, 100 nm per minute. The crossover is at 1000 K.
 */

const W = 280
const H = 190

export default function GrCvd() {
  const [T, setT] = useState(800)
  const left = 30
  const right = W - 8
  const top = 8
  const bottom = H - 26
  const sx = lin(0.7, 1.45, left, right)
  const sy = logScale(0.01, 1000, bottom, top)
  const curve = (f) => {
    let d = ''
    for (let i = 0; i <= 80; i += 1) {
      const inv = 0.7 + (0.75 * i) / 80
      const y = Math.min(1000, f(1000 / inv))
      d += `${i ? 'L' : 'M'}${sx(inv).toFixed(1)} ${sy(y).toFixed(1)}`
    }
    return d
  }
  const G = cvdRate(T)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Temperature" value={T} min={700} max={1300} step={50} onChange={setT}
          aria="Substrate temperature in kelvin" show={(v) => `${v} K`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img" aria-label={`At ${T} kelvin the rate is ${sig3(G)} nanometres per minute: ${cvdRegime(T).toLowerCase()}.`}>
        <CsLogAxes sx={(v) => v} sy={sy} x0={2} x1={3} y0={0.01} y1={1000} left={left} right={right} top={top} bottom={bottom}
          yLabel="rate (nm/min)" />
        {[0.8, 1.0, 1.2, 1.4].map((t) => (
          <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{num(t, 1)}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">1000/T, T in K</text>
        <line x1={left} y1={sy(CVD.Gmax)} x2={right} y2={sy(CVD.Gmax)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={right - 2} y={sy(CVD.Gmax) - 3} fontSize="7" textAnchor="end" fill="var(--text-muted)">transport limit</text>
        <path d={curve(cvdReactionRate)} fill="none" stroke="var(--text-secondary)" strokeDasharray="2 2" strokeWidth="1" />
        <path d={curve(cvdRate)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <circle cx={sx(1000 / T)} cy={sy(G)} r="3.2" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Rate: <b>{sig3(G)} nm/min</b></span>
        <span>Regime: <b>{cvdRegime(T)}</b></span>
        <span>Change per kelvin: <b>{sig3(cvdSensitivity(T) * 100)}%</b></span>
      </p>
    </div>
  )
}
