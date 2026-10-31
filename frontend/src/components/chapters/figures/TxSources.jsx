import { useState } from 'react'
import { ledWidth, ledBandwidth, ledPower, LED_DEFAULT } from '../../../lib/comm/transmitters.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - An LED's spectrum beside a laser's.
 *
 * Power per unit wavelength against the offset from the centre wavelength.
 * The LED line is a Gaussian of full width 1.8 kT in energy, about 27 nm at
 * 850 nm and 300 K; the laser line is far narrower than a picometre, so it is
 * drawn as a spike. Both have the same area (the same total power).
 */

const W = 280
const H = 160
const SPAN = 60

export default function TxSources() {
  const [T, setT] = useState(300)
  const fwhm = ledWidth(T) * 1e9
  const sigma = fwhm / 2.3548
  const peak = 1
  const g = (x) => peak * Math.exp(-(x * x) / (2 * sigma * sigma))
  const s = scales({ W, H, padL: 26, padR: 8, padT: 10, padB: 26, x0: -SPAN, x1: SPAN, y0: 0, y1: 1.15 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="LED temperature" options={[{ value: 300, label: '300 K' }, { value: 350, label: '350 K' }]} value={T} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`LED spectrum ${num(fwhm, 1)} nanometres wide at ${T} kelvin, beside a laser line narrower than a picometre.`}>
        <Axes s={s} xTicks={[-60, -30, 0, 30, 60]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[0, 1]} xLabel="offset (nm)" yLabel="power per nm (LED peak = 1)" />
        <path d={path(g, -SPAN, SPAN, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={s.sx(-fwhm / 2)} y1={s.sy(0.5)} x2={s.sx(fwhm / 2)} y2={s.sy(0.5)} stroke="var(--text-secondary)" strokeDasharray="3 2" />
        <line x1={s.sx(0)} y1={s.bottom} x2={s.sx(0)} y2={s.top} stroke="var(--text-primary)" strokeWidth="2" />
        <text x={s.sx(0) + 4} y={s.top + 10} fontSize="8" fill="var(--text-primary)">laser</text>
        <text x={s.sx(fwhm / 2) + 3} y={s.sy(0.5) + 3} fontSize="8" fill="var(--text-secondary)">LED, {num(fwhm, 1)} nm</text>
      </svg>
      <p className="fig-dm-readout">
        <span>LED width at {LED_DEFAULT.lambda * 1e9} nm: <b>{num(fwhm, 1)} nm</b></span>
        <span>LED bandwidth: <b>{num(ledBandwidth() / 1e6, 0)} MHz</b></span>
        <span>LED at 50 mA: <b>{num(ledPower(0.05) * 1e3, 2)} mW</b></span>
      </p>
    </div>
  )
}
