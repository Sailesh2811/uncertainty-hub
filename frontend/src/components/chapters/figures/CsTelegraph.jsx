import { useState } from 'react'
import { telegraphTrace, telegraphPsd, telegraphCorner, fractionUp } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { logScale, svgStyle } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'

/**
 * Fig. - random telegraph noise from one two-state trap.
 *
 * Top: the first 0.2 s of a seeded trace (seed 1, samples 0.1 ms apart)
 * that jumps up at rate γu and down at rate γd. Bottom: its spectrum,
 * 4p(1 − p)γ/(γ² + (2πf)²), flat below the corner fc = γ/2π (dot) and
 * falling as 1/f² above it, with γ = γu + γd.
 */

const W = 280
const DT = 1e-4
const SHOW = 2000
const F0 = 0.1
const F1 = 1e5

export default function CsTelegraph() {
  const [up, setUp] = useState(100)
  const [down, setDown] = useState(300)
  const t = { up, down }
  const trace = telegraphTrace({ up, down }, SHOW, DT, 1)
  const fc = telegraphCorner(t)
  const top = telegraphPsd(0, t)
  const y0 = 10 ** Math.floor(Math.log10(telegraphPsd(F1, t)))
  const y1 = 10 ** Math.ceil(Math.log10(top))
  const box = { left: 34, right: W - 10, top: 10, bottom: 122 }
  const sx = logScale(F0, F1, box.left, box.right)
  const sy = logScale(y0, y1, box.bottom, box.top)
  let d = ''
  for (let i = 0; i <= 80; i += 1) {
    const f = 10 ** (Math.log10(F0) + ((Math.log10(F1) - Math.log10(F0)) * i) / 80)
    d += `${i ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(telegraphPsd(f, t)).toFixed(1)}`
  }
  const tx = (i) => 34 + ((W - 44) * i) / (SHOW - 1)
  let tr = ''
  trace.forEach((v, i) => { tr += `${i ? 'L' : 'M'}${tx(i).toFixed(1)} ${(38 - 26 * v).toFixed(1)}` })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Up rate γu (per s)" value={up} min={10} max={1000} step={10} onChange={setUp} aria="Rate of jumping up, per second" />
        <OsSlider label="Down rate γd (per s)" value={down} min={10} max={1000} step={10} onChange={setDown} aria="Rate of jumping down, per second" />
      </div>

      <svg viewBox={`0 0 ${W} 48`} style={svgStyle(22)} role="img"
        aria-label={`A telegraph trace over 0.2 seconds, up ${(100 * fractionUp(t)).toFixed(0)} percent of the time on average.`}>
        <path d={tr} fill="none" stroke="var(--ch-accent)" strokeWidth="1" />
        <text x={4} y={16} fontSize="8" fill="var(--text-muted)">up</text>
        <text x={4} y={40} fontSize="8" fill="var(--text-muted)">down</text>
        <text x={W - 10} y={47} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">0.2 s</text>
      </svg>

      <svg viewBox={`0 0 ${W} 150`} style={svgStyle(22)} role="img"
        aria-label={`Spectrum of the telegraph signal: flat below ${fc.toFixed(1)} hertz, falling as one over f squared above.`}>
        <CsLogAxes sx={sx} sy={sy} x0={F0} x1={F1} y0={y0} y1={y1} {...box} xLabel="frequency f (Hz)" yLabel="S(f)" every={2} />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(fc)} cy={sy(top / 2)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Corner γ/2π: <b>{fc.toFixed(1)} Hz</b></span>
        <span>Fraction of time up: <b>{fractionUp(t).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Up rate ${up}, down rate ${down}: corner ${fc.toFixed(1)} hertz, up ${fractionUp(t).toFixed(3)} of the time.`} />
    </div>
  )
}
