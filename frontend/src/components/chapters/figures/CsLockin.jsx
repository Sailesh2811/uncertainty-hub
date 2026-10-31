import { useState } from 'react'
import { flickerPlusWhite, lockinGain, si } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { logScale, svgStyle } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'

/**
 * Fig. - a lock-in moves the signal above the 1/f corner.
 *
 * The noise density S(f) = Sw(1 + fc/f) with the corner fc at 1 kHz, as a
 * multiple of the white floor Sw. A slow signal sits near 1 Hz (grey dot),
 * where 1/f noise is a thousand times the floor. Modulating it at fm
 * (cyan dot) and demodulating with a lock-in measures it where the noise is
 * lower. The readout gives the rms noise ratio √(S(1 Hz)/S(fm)).
 */

const W = 280
const H = 160
const FC = 1e3
const F0 = 0.1
const F1 = 1e6
const Y0 = 0.1
const Y1 = 1e4
const box = { left: 34, right: W - 10, top: 10, bottom: H - 28 }
const sx = logScale(F0, F1, box.left, box.right)
const sy = logScale(Y0, Y1, box.bottom, box.top)

export default function CsLockin() {
  const [logFm, setLogFm] = useState(4)
  const fm = 10 ** logFm
  const gain = lockinGain(1, fm, FC)
  let d = ''
  for (let i = 0; i <= 80; i += 1) {
    const f = 10 ** (Math.log10(F0) + ((Math.log10(F1) - Math.log10(F0)) * i) / 80)
    d += `${i ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(Math.min(Y1, flickerPlusWhite(f, 1, FC))).toFixed(1)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Modulation fm" value={logFm} min={0} max={5} step={0.5} onChange={setLogFm} aria="Modulation frequency, as a power of ten in hertz"
          show={(v) => si(10 ** v, 'Hz')} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Noise density with a 1 kilohertz corner. Modulating at ${si(fm, 'Hz')} lowers the rms noise by a factor ${gain.toFixed(1)}.`}>
        <CsLogAxes sx={sx} sy={sy} x0={F0} x1={F1} y0={Y0} y1={Y1} {...box} xLabel="frequency f (Hz)" yLabel="S(f) / Sw" />
        <line x1={sx(FC)} y1={box.top} x2={sx(FC)} y2={box.bottom} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(FC) + 3} y={box.top + 9} fontSize="8" fill="var(--text-muted)">corner 1 kHz</text>
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(1)} cy={sy(flickerPlusWhite(1, 1, FC))} r="4" fill="var(--text-secondary)" />
        <circle cx={sx(fm)} cy={sy(flickerPlusWhite(fm, 1, FC))} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>S at 1 Hz: <b>{flickerPlusWhite(1, 1, FC).toFixed(0)} Sw</b></span>
        <span>S at fm: <b>{flickerPlusWhite(fm, 1, FC).toFixed(2)} Sw</b></span>
        <span>Noise lower by: <b>{gain.toFixed(1)}×</b></span>
      </p>
      <SettledReadout text={`Modulating at ${si(fm, 'Hz')} lowers the noise by a factor of ${gain.toFixed(1)}.`} />
    </div>
  )
}
